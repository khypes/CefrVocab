import { ExerciseType } from "@prisma/client";
import {
  applyStudyDay,
  dayNumberToStoredDate,
  localDayNumber,
  storedDateToDayNumber,
} from "../../src/features/srs/streak.js";
import { applySm2, createInitialSm2State, type ReviewGrade } from "../../src/features/srs/sm2.js";
import { config } from "./config.js";
import { prisma } from "./db.js";

export interface AnswerOutcome {
  /** Keyingi takrorlashgacha kunlar. */
  intervalDays: number;
  streakCurrent: number;
  streakChanged: boolean;
  usedFreeze: boolean;
  earnedFreeze: boolean;
}

/**
 * Bitta javobni SM-2 ga yozadi: UserWord, ReviewLog va streak bitta tranzaksiyada
 * (veb-ilovadagi recordReview bilan bir xil qoidalar). `eventId` takroriy yozuvdan himoya qiladi.
 */
export async function recordAnswer(params: {
  userId: string;
  wordId: string;
  correct: boolean;
  eventId: string;
  now?: Date;
}): Promise<AnswerOutcome | null> {
  const now = params.now ?? new Date();
  const grade: ReviewGrade = params.correct ? "GOOD" : "AGAIN";

  return prisma.$transaction(async (tx) => {
    const duplicate = await tx.reviewLog.findUnique({
      where: { clientEventId: params.eventId },
      select: { id: true },
    });
    if (duplicate) return null;

    const key = { userId_wordId: { userId: params.userId, wordId: params.wordId } };
    const current = await tx.userWord.findUnique({ where: key });
    const base = current
      ? {
          repetitions: current.repetitions,
          intervalDays: current.intervalDays,
          easeFactor: current.easeFactor,
          lapses: current.lapses,
        }
      : createInitialSm2State();

    const result = applySm2(base, grade, now);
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
        userId: params.userId,
        wordId: params.wordId,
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
        userId: params.userId,
        wordId: params.wordId,
        userWordId: userWord.id,
        exerciseType: ExerciseType.TRANSLATION,
        quality: result.quality,
        isCorrect: result.isCorrect,
        previousInterval: result.previousInterval,
        newInterval: result.intervalDays,
        clientEventId: params.eventId,
        reviewedAt: now,
      },
    });

    const row = await tx.user.findUniqueOrThrow({
      where: { id: params.userId },
      select: {
        streakCurrent: true,
        streakLongest: true,
        streakFreezes: true,
        lastStudyDate: true,
      },
    });
    const today = localDayNumber(now, config.utcOffsetMin);
    const streak = applyStudyDay(
      {
        current: row.streakCurrent,
        longest: row.streakLongest,
        freezes: row.streakFreezes,
        lastStudyDay: storedDateToDayNumber(row.lastStudyDate),
      },
      today,
    );

    if (streak.changed) {
      await tx.user.update({
        where: { id: params.userId },
        data: {
          streakCurrent: streak.current,
          streakLongest: streak.longest,
          streakFreezes: streak.freezes,
          lastStudyDate: dayNumberToStoredDate(today),
        },
      });
    }

    return {
      intervalDays: result.intervalDays,
      streakCurrent: streak.current,
      streakChanged: streak.changed,
      usedFreeze: streak.usedFreeze,
      earnedFreeze: streak.earnedFreeze,
    };
  });
}
