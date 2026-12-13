import type { User } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { AppError } from "@/shared/lib/errors";
import {
  MIN_ANSWERS_FOR_RESULT,
  OPTIONS_PER_QUESTION,
  PLACEMENT_LEVELS,
  QUESTIONS_PER_LEVEL,
  computePlacement,
  emptyTally,
  isPlacementLevel,
  shuffle,
  type PlacementResult,
} from "./placement";

export interface PlacementQuestion {
  wordId: string;
  word: string;
  transcription: string | null;
  options: { id: string; text: string }[];
}

export interface PlacementAnswer {
  wordId: string;
  /** Tanlangan variantning identifikatori; `null` = "Bilmayman". */
  choiceId: string | null;
}

/**
 * Har bir daraja (A1..B2) uchun QUESTIONS_PER_LEVEL ta savol: inglizcha so'z va 4 ta
 * o'zbekcha tarjima varianti (noto'g'ri variantlar shu darajadagi boshqa so'zlardan).
 * Savollar osondan qiyinga tartiblangan.
 */
export async function buildPlacementTest(): Promise<PlacementQuestion[]> {
  const questions: PlacementQuestion[] = [];

  for (const level of PLACEMENT_LEVELS) {
    const words = await prisma.word.findMany({
      where: { deck: { isPublished: true, level } },
      select: { id: true, word: true, transcription: true, translationUz: true },
    });
    if (words.length < OPTIONS_PER_QUESTION) continue;

    const targets = shuffle(words).slice(0, QUESTIONS_PER_LEVEL);
    for (const target of targets) {
      const distractors = shuffle(
        words.filter((w) => w.id !== target.id && w.translationUz !== target.translationUz),
      ).slice(0, OPTIONS_PER_QUESTION - 1);
      if (distractors.length < OPTIONS_PER_QUESTION - 1) continue;

      questions.push({
        wordId: target.id,
        word: target.word,
        transcription: target.transcription,
        options: shuffle([target, ...distractors]).map((w) => ({
          id: w.id,
          text: w.translationUz,
        })),
      });
    }
  }

  return questions;
}

/** Javoblarni tekshiradi, natijani hisoblaydi va foydalanuvchiga saqlaydi. */
export async function submitPlacement(
  user: User,
  answers: PlacementAnswer[],
): Promise<PlacementResult> {
  const unique = new Map<string, PlacementAnswer>();
  for (const answer of answers) unique.set(answer.wordId, answer);

  if (unique.size < MIN_ANSWERS_FOR_RESULT) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      statusCode: 400,
      userMessage: "Natijani hisoblash uchun testni to'liq yakunlang",
    });
  }

  const words = await prisma.word.findMany({
    where: { id: { in: [...unique.keys()] }, deck: { isPublished: true } },
    select: { id: true, deck: { select: { level: true } } },
  });

  const tally = emptyTally();
  for (const word of words) {
    const level = word.deck.level;
    if (!isPlacementLevel(level)) continue;
    tally[level].total += 1;
    if (unique.get(word.id)?.choiceId === word.id) tally[level].correct += 1;
  }

  const result = computePlacement(tally);
  await prisma.user.update({
    where: { id: user.id },
    data: { placementLevel: result.level, placementScore: result.score },
  });
  return result;
}
