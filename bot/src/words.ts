import type { CefrLevel } from "@prisma/client";
import { prisma } from "./db.js";
import type { WordLite } from "../../src/features/quiz/questions.js";

export const WORD_SELECT = {
  id: true,
  word: true,
  translationUz: true,
  exampleSentence: true,
  exampleTranslationUz: true,
  transcription: true,
  definitionEn: true,
  partOfSpeech: true,
  deck: { select: { level: true } },
} as const;

const POOL_TTL_MS = 10 * 60 * 1000;
const POOL_SIZE = 300;
const poolCache = new Map<string, { at: number; words: WordLite[] }>();

/** Noto'g'ri variantlar uchun so'zlar hovuzi: shu darajadagi nashr etilgan so'zlar (keshlanadi). */
export async function levelPool(level: string | null): Promise<WordLite[]> {
  const key = level ?? "*";
  const cached = poolCache.get(key);
  if (cached && Date.now() - cached.at < POOL_TTL_MS) return cached.words;

  const words = await prisma.word.findMany({
    where: { deck: { isPublished: true, ...(level ? { level: level as CefrLevel } : {}) } },
    select: { id: true, word: true, translationUz: true, exampleSentence: true },
    take: POOL_SIZE,
  });
  poolCache.set(key, { at: Date.now(), words });
  return words;
}

export function clearPoolCache(): void {
  poolCache.clear();
}
