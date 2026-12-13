import type { BotQuestion, User } from "@prisma/client";
import { randomUUID } from "node:crypto";
import {
  MIN_ANSWERS_FOR_RESULT,
  PLACEMENT_LEVELS,
  QUESTIONS_PER_LEVEL,
  computePlacement,
  emptyTally,
  isPlacementLevel,
  shuffle,
  type PlacementResult,
} from "../../src/features/placement/placement.js";
import { buildQuestion } from "../../src/features/quiz/questions.js";
import { prisma } from "./db.js";
import { levelPool } from "./words.js";

/** Yangi daraja aniqlash testini yaratadi (A1..B2 dan 5 tadan savol). `null` = so'z yetarli emas. */
export async function startPlacementRun(user: User): Promise<string | null> {
  const runId = randomUUID();
  const rows: {
    userId: string;
    wordId: string;
    mode: string;
    kind: string;
    options: { wordId: string; text: string }[];
    correctIndex: number;
    level: string;
    runId: string;
    position: number;
  }[] = [];

  for (const level of PLACEMENT_LEVELS) {
    const pool = await levelPool(level);
    for (const target of shuffle(pool).slice(0, QUESTIONS_PER_LEVEL)) {
      const question = buildQuestion(target, pool, "en_uz");
      if (!question) continue;
      rows.push({
        userId: user.id,
        wordId: target.id,
        mode: "placement",
        kind: question.kind,
        options: question.options,
        correctIndex: question.correctIndex,
        level,
        runId,
        position: rows.length,
      });
    }
  }

  if (rows.length < MIN_ANSWERS_FOR_RESULT) return null;
  await prisma.botQuestion.createMany({ data: rows });
  return runId;
}

export interface PlacementProgress {
  question: BotQuestion | null;
  answered: number;
  total: number;
}

export async function placementProgress(runId: string): Promise<PlacementProgress> {
  const [total, answered, question] = await Promise.all([
    prisma.botQuestion.count({ where: { runId } }),
    prisma.botQuestion.count({ where: { runId, answeredAt: { not: null } } }),
    prisma.botQuestion.findFirst({
      where: { runId, answeredAt: null },
      orderBy: { position: "asc" },
    }),
  ]);
  return { question, answered, total };
}

/** Test yakunlanganda darajani hisoblab, foydalanuvchiga saqlaydi. */
export async function finishPlacement(userId: string, runId: string): Promise<PlacementResult> {
  const rows = await prisma.botQuestion.findMany({
    where: { runId, userId, answeredAt: { not: null } },
    select: { level: true, isCorrect: true },
  });

  const tally = emptyTally();
  for (const row of rows) {
    if (!row.level || !isPlacementLevel(row.level)) continue;
    tally[row.level].total += 1;
    if (row.isCorrect) tally[row.level].correct += 1;
  }

  const result = computePlacement(tally);
  await prisma.user.update({
    where: { id: userId },
    data: { placementLevel: result.level, placementScore: result.score },
  });
  return result;
}
