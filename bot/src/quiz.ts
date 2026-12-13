import type { Prisma, User } from "@prisma/client";
import { levelStudyOrder } from "../../src/features/placement/placement.js";
import {
  blankOut,
  buildQuestion,
  pickKind,
  type BuiltQuestion,
} from "../../src/features/quiz/questions.js";
import { localDayNumber, startOfLocalDay } from "../../src/features/srs/streak.js";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { WORD_SELECT, levelPool } from "./words.js";

export type QuizWord = Prisma.WordGetPayload<{ select: typeof WORD_SELECT }>;

export type NextQuestion =
  | { done: false; questionId: string; question: BuiltQuestion; word: QuizWord; isNew: boolean }
  | { done: true; reason: "goal" | "empty" };

/** Yangi so'zni foydalanuvchi darajasidan boshlab (keyin yuqoriroq, so'ng pastroq) tanlaydi. */
async function pickFreshWord(user: User): Promise<QuizWord | null> {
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

  for (const deck of decks) {
    const word = await prisma.word.findFirst({
      where: { deckId: deck.id, userWords: { none: { userId: user.id } } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: WORD_SELECT,
    });
    if (word) return word;
  }
  return null;
}

/**
 * Keyingi savol: avval takrorlash vaqti kelgan so'zlar (leech'lar birinchi), keyin kunlik
 * maqsad doirasida yangi so'zlar. Savol bazaga yoziladi, shuning uchun bot qayta ishga
 * tushsa ham tugma bosilganda javob to'g'ri tekshiriladi.
 */
export async function nextQuizQuestion(user: User, now = new Date()): Promise<NextQuestion> {
  let word: QuizWord | null = null;
  let repetitions = 0;
  let isNew = false;

  const due = await prisma.userWord.findFirst({
    where: { userId: user.id, nextReviewAt: { lte: now }, word: { deck: { isPublished: true } } },
    orderBy: [{ isLeech: "desc" }, { nextReviewAt: "asc" }],
    select: { repetitions: true, word: { select: WORD_SELECT } },
  });

  if (due) {
    word = due.word;
    repetitions = due.repetitions;
  } else {
    const dayStart = startOfLocalDay(localDayNumber(now, config.utcOffsetMin), config.utcOffsetMin);
    const introducedToday = await prisma.userWord.count({
      where: { userId: user.id, createdAt: { gte: dayStart } },
    });
    if (introducedToday >= user.dailyGoalNew) return { done: true, reason: "goal" };

    word = await pickFreshWord(user);
    if (!word) return { done: true, reason: "empty" };
    isNew = true;
  }

  const level = word.deck.level;
  const clozePossible = blankOut(word.exampleSentence, word.word) !== null;
  const kind = pickKind(repetitions, clozePossible);

  let question = buildQuestion(word, await levelPool(level), kind);
  if (!question) question = buildQuestion(word, await levelPool(null), kind);
  if (!question) return { done: true, reason: "empty" };

  const row = await prisma.botQuestion.create({
    data: {
      userId: user.id,
      wordId: word.id,
      mode: "quiz",
      kind: question.kind,
      options: question.options,
      correctIndex: question.correctIndex,
      level,
    },
    select: { id: true },
  });

  return { done: false, questionId: row.id, question, word, isNew };
}
