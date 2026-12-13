import { ExerciseType, Prisma, type User } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { AppError, notFoundError } from "@/shared/lib/errors";
import { applySm2, createInitialSm2State, type ReviewGrade } from "@/features/srs/sm2";
import { levelStudyOrder } from "@/features/placement/placement";
import {
  applyStudyDay,
  dayNumberToStoredDate,
  localDayNumber,
  startOfLocalDay,
  storedDateToDayNumber,
} from "@/features/srs/streak";
import type {
  DecksPayload,
  DeckSummary,
  ReviewResultPayload,
  SessionPayload,
  StudyCard,
} from "./types";

type Db = Prisma.TransactionClient | typeof prisma;

const WORD_SELECT = {
  id: true,
  word: true,
  transcription: true,
  partOfSpeech: true,
  definitionEn: true,
  translationUz: true,
  exampleSentence: true,
  exampleTranslationUz: true,
  imageUrl: true,
} satisfies Prisma.WordSelect;

type SelectedWord = Prisma.WordGetPayload<{ select: typeof WORD_SELECT }>;

function toCard(word: SelectedWord, kind: StudyCard["kind"], isLeech: boolean): StudyCard {
  return {
    wordId: word.id,
    word: word.word,
    transcription: word.transcription,
    partOfSpeech: word.partOfSpeech,
    definitionEn: word.definitionEn,
    translationUz: word.translationUz,
    exampleSentence: word.exampleSentence,
    exampleTranslationUz: word.exampleTranslationUz,
    imageUrl: word.imageUrl,
    kind,
    isLeech,
  };
}

/**
 * Bugun nechta yangi so'z o'rganish mumkinligi = kunlik maqsad - bugun boshlangan so'zlar.
 * UserWord qatori so'z birinchi marta ko'rilganda yaratiladi, shuning uchun createdAt
 * "so'z bugun o'rganila boshlandi" degani.
 */
async function getDailyNewRemaining(
  db: Db,
  user: Pick<User, "id" | "dailyGoalNew">,
  now: Date,
  utcOffsetMin: number,
): Promise<number> {
  const since = startOfLocalDay(localDayNumber(now, utcOffsetMin), utcOffsetMin);
  const introducedToday = await db.userWord.count({
    where: { userId: user.id, createdAt: { gte: since } },
  });
  return Math.max(0, user.dailyGoalNew - introducedToday);
}

interface DeckStatRow {
  deckId: string;
  learned: number;
  due: number;
}

/** O'quvchi uchun nashr etilgan deck'lar va ularning shaxsiy progressi. */
export async function listDecks(
  user: User,
  utcOffsetMin: number,
  now: Date = new Date(),
): Promise<DecksPayload> {
  const [decks, stats, dailyNewRemaining] = await Promise.all([
    prisma.deck.findMany({
      where: { isPublished: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        level: true,
        topic: true,
        coverImageUrl: true,
        _count: { select: { words: true } },
      },
    }),
    prisma.$queryRaw<DeckStatRow[]>`
      SELECT w."deckId" AS "deckId",
             COUNT(*)::int AS "learned",
             COUNT(*) FILTER (WHERE uw."nextReviewAt" <= ${now})::int AS "due"
      FROM "UserWord" uw
      JOIN "Word" w ON w."id" = uw."wordId"
      WHERE uw."userId" = ${user.id}
      GROUP BY w."deckId"
    `,
    getDailyNewRemaining(prisma, user, now, utcOffsetMin),
  ]);

  const statByDeck = new Map(stats.map((row) => [row.deckId, row]));
  const levelOrder = levelStudyOrder(user.placementLevel);
  const levelRank = (level: string) => {
    const index = levelOrder.indexOf(level);
    return index === -1 ? levelOrder.length : index;
  };

  // O'z darajasidagi to'plamlar birinchi, keyin yuqoriroqlar, oxirida pastroqlar.
  const orderedDecks = [...decks].sort((a, b) => levelRank(a.level) - levelRank(b.level));

  const summaries: DeckSummary[] = orderedDecks.map((deck) => {
    const stat = statByDeck.get(deck.id);
    const learnedWords = stat?.learned ?? 0;
    const totalWords = deck._count.words;
    return {
      id: deck.id,
      slug: deck.slug,
      title: deck.title,
      description: deck.description,
      level: deck.level,
      topic: deck.topic,
      coverImageUrl: deck.coverImageUrl,
      totalWords,
      learnedWords,
      recommended: user.placementLevel !== null && deck.level === user.placementLevel,
      dueCount: stat?.due ?? 0,
      newToday: Math.min(Math.max(0, totalWords - learnedWords), dailyNewRemaining),
    };
  });

  return { decks: summaries, dailyGoalNew: user.dailyGoalNew, dailyNewRemaining };
}

/**
 * Yangi so'zlar tanlovi. Aniq deck so'ralmagan bo'lsa, foydalanuvchining darajasidagi
 * to'plamlardan boshlanadi, so'ng yuqoriroq, oxirida pastroq darajalar.
 */
async function pickFreshWords(
  user: User,
  wordFilter: Prisma.WordWhereInput,
  take: number,
  deckId: string | undefined,
): Promise<SelectedWord[]> {
  const notSeen = { userWords: { none: { userId: user.id } } };

  if (deckId || !user.placementLevel) {
    return prisma.word.findMany({
      where: { ...wordFilter, ...notSeen },
      orderBy: [{ deck: { sortOrder: "asc" } }, { createdAt: "asc" }, { id: "asc" }],
      take,
      select: WORD_SELECT,
    });
  }

  const decks = await prisma.deck.findMany({
    where: { isPublished: true },
    select: { id: true, level: true, sortOrder: true },
  });
  const order = levelStudyOrder(user.placementLevel);
  const rank = (level: string) => {
    const index = order.indexOf(level);
    return index === -1 ? order.length : index;
  };
  decks.sort((a, b) => rank(a.level) - rank(b.level) || a.sortOrder - b.sortOrder);

  const picked: SelectedWord[] = [];
  for (const deck of decks) {
    if (picked.length >= take) break;
    const words = await prisma.word.findMany({
      where: { deckId: deck.id, ...notSeen },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: take - picked.length,
      select: WORD_SELECT,
    });
    picked.push(...words);
  }
  return picked;
}

/**
 * Mashq sessiyasi: avval takrorlash vaqti kelganlar (leech'lar birinchi), keyin kunlik
 * maqsad doirasida yangi so'zlar.
 */
export async function buildSession(
  user: User,
  params: { deckId?: string; limit: number; utcOffsetMin: number },
  now: Date = new Date(),
): Promise<SessionPayload> {
  const wordFilter: Prisma.WordWhereInput = {
    deck: { isPublished: true, ...(params.deckId ? { id: params.deckId } : {}) },
  };

  const dueRows = await prisma.userWord.findMany({
    where: { userId: user.id, nextReviewAt: { lte: now }, word: wordFilter },
    orderBy: [{ isLeech: "desc" }, { nextReviewAt: "asc" }],
    take: params.limit,
    select: { isLeech: true, word: { select: WORD_SELECT } },
  });

  const dailyNewRemaining = await getDailyNewRemaining(prisma, user, now, params.utcOffsetMin);
  const newSlots = Math.min(params.limit - dueRows.length, dailyNewRemaining);

  const freshWords =
    newSlots > 0 ? await pickFreshWords(user, wordFilter, newSlots, params.deckId) : [];

  const cards: StudyCard[] = [
    ...dueRows.map((row) => toCard(row.word, "due", row.isLeech)),
    ...freshWords.map((word) => toCard(word, "new", false)),
  ];

  return {
    cards,
    dueCount: dueRows.length,
    newCount: freshWords.length,
    dailyNewRemaining,
  };
}

export interface RecordReviewInput {
  wordId: string;
  grade: ReviewGrade;
  clientEventId: string;
  responseTimeMs?: number;
  utcOffsetMin: number;
}

async function loadStreak(db: Db, userId: string) {
  return db.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      streakCurrent: true,
      streakLongest: true,
      streakFreezes: true,
      lastStudyDate: true,
    },
  });
}

/** Avval qabul qilingan javobni (idempotent takrorlash) hozirgi holat bilan qaytaradi. */
async function buildDuplicateResult(
  db: Db,
  user: User,
  existing: { userId: string; wordId: string; isCorrect: boolean; newInterval: number },
): Promise<ReviewResultPayload> {
  if (existing.userId !== user.id) {
    throw new AppError({
      code: "CONFLICT",
      statusCode: 409,
      userMessage: "Bu hodisa identifikatori band",
    });
  }

  const [userWord, streak] = await Promise.all([
    db.userWord.findUnique({
      where: { userId_wordId: { userId: user.id, wordId: existing.wordId } },
      select: { nextReviewAt: true, isLeech: true },
    }),
    loadStreak(db, user.id),
  ]);

  return {
    duplicate: true,
    isCorrect: existing.isCorrect,
    intervalDays: existing.newInterval,
    nextReviewAt: (userWord?.nextReviewAt ?? new Date()).toISOString(),
    isLeech: userWord?.isLeech ?? false,
    streak: {
      current: streak.streakCurrent,
      longest: streak.streakLongest,
      freezes: streak.streakFreezes,
      usedFreeze: false,
      earnedFreeze: false,
    },
  };
}

const DUPLICATE_SELECT = {
  userId: true,
  wordId: true,
  isCorrect: true,
  newInterval: true,
} satisfies Prisma.ReviewLogSelect;

/**
 * Bitta javobni qayd etadi: SM-2 ni hisoblaydi, UserWord ni yangilaydi, ReviewLog yozadi
 * va streak'ni yangilaydi — hammasi bitta tranzaksiyada. `clientEventId` bo'yicha
 * idempotent: bir xil identifikator qayta kelsa, hech narsa ikki marta hisoblanmaydi.
 */
export async function recordReview(
  user: User,
  input: RecordReviewInput,
  now: Date = new Date(),
): Promise<ReviewResultPayload> {
  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.reviewLog.findUnique({
        where: { clientEventId: input.clientEventId },
        select: DUPLICATE_SELECT,
      });
      if (existing) {
        return buildDuplicateResult(tx, user, existing);
      }

      const word = await tx.word.findFirst({
        where: { id: input.wordId, deck: { isPublished: true } },
        select: { id: true },
      });
      if (!word) {
        throw notFoundError("So'z topilmadi");
      }

      const key = { userId_wordId: { userId: user.id, wordId: word.id } };
      const current = await tx.userWord.findUnique({ where: { ...key } });
      const base = current
        ? {
            repetitions: current.repetitions,
            intervalDays: current.intervalDays,
            easeFactor: current.easeFactor,
            lapses: current.lapses,
          }
        : createInitialSm2State();

      const result = applySm2(base, input.grade, now);
      const scheduling = {
        repetitions: result.repetitions,
        intervalDays: result.intervalDays,
        easeFactor: result.easeFactor,
        lapses: result.lapses,
        isLeech: result.isLeech,
        nextReviewAt: result.nextReviewAt,
        lastReviewedAt: now,
      };

      const userWord = await tx.userWord.upsert({
        where: key,
        create: {
          userId: user.id,
          wordId: word.id,
          ...scheduling,
          totalCorrect: result.isCorrect ? 1 : 0,
          totalIncorrect: result.isCorrect ? 0 : 1,
        },
        update: {
          ...scheduling,
          totalCorrect: { increment: result.isCorrect ? 1 : 0 },
          totalIncorrect: { increment: result.isCorrect ? 0 : 1 },
        },
        select: { id: true },
      });

      await tx.reviewLog.create({
        data: {
          userId: user.id,
          wordId: word.id,
          userWordId: userWord.id,
          exerciseType: ExerciseType.FLASHCARD,
          quality: result.quality,
          isCorrect: result.isCorrect,
          responseTimeMs: input.responseTimeMs ?? null,
          previousInterval: result.previousInterval,
          newInterval: result.intervalDays,
          clientEventId: input.clientEventId,
          reviewedAt: now,
        },
      });

      // Streak: tranzaksiya ichida yangi qiymat o'qiladi (eskirgan `user` obyektiga ishonilmaydi).
      const streakRow = await loadStreak(tx, user.id);
      const today = localDayNumber(now, input.utcOffsetMin);
      const streak = applyStudyDay(
        {
          current: streakRow.streakCurrent,
          longest: streakRow.streakLongest,
          freezes: streakRow.streakFreezes,
          lastStudyDay: storedDateToDayNumber(streakRow.lastStudyDate),
        },
        today,
      );

      if (streak.changed) {
        await tx.user.update({
          where: { id: user.id },
          data: {
            streakCurrent: streak.current,
            streakLongest: streak.longest,
            streakFreezes: streak.freezes,
            lastStudyDate: dayNumberToStoredDate(today),
          },
        });
      }

      return {
        duplicate: false,
        isCorrect: result.isCorrect,
        intervalDays: result.intervalDays,
        nextReviewAt: result.nextReviewAt.toISOString(),
        isLeech: result.isLeech,
        streak: {
          current: streak.current,
          longest: streak.longest,
          freezes: streak.freezes,
          usedFreeze: streak.usedFreeze,
          earnedFreeze: streak.earnedFreeze,
        },
      };
    });
  } catch (error) {
    // Parallel ikki so'rov bir vaqtda bir xil clientEventId bilan kelsa, unique constraint
    // ikkinchisini to'xtatadi. Bu xato emas: birinchi natijani qaytaramiz.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const existing = await prisma.reviewLog.findUnique({
        where: { clientEventId: input.clientEventId },
        select: DUPLICATE_SELECT,
      });
      if (existing) {
        return buildDuplicateResult(prisma, user, existing);
      }
    }
    throw error;
  }
}
