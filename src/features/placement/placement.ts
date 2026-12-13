/** Daraja aniqlash testining sof mantiqi (DB'siz, testlanadi). */

export const PLACEMENT_LEVELS = ["A1", "A2", "B1", "B2"] as const;
export type PlacementLevel = (typeof PLACEMENT_LEVELS)[number];

export const QUESTIONS_PER_LEVEL = 5;
export const OPTIONS_PER_QUESTION = 4;
/** Daraja "o'tilgan" hisoblanishi uchun to'g'ri javoblar ulushi. */
export const PASS_RATIO = 0.6;
export const MIN_ANSWERS_FOR_RESULT = 8;

export interface LevelTally {
  correct: number;
  total: number;
}

export type TallyByLevel = Record<PlacementLevel, LevelTally>;

export interface PlacementResult {
  level: PlacementLevel;
  score: number;
  total: number;
  byLevel: TallyByLevel;
}

export function emptyTally(): TallyByLevel {
  return {
    A1: { correct: 0, total: 0 },
    A2: { correct: 0, total: 0 },
    B1: { correct: 0, total: 0 },
    B2: { correct: 0, total: 0 },
  };
}

export function isPlacementLevel(value: string): value is PlacementLevel {
  return (PLACEMENT_LEVELS as readonly string[]).includes(value);
}

/**
 * Foydalanuvchining darajasi = ketma-ket "o'tilgan" eng yuqori daraja (kamida A1).
 * A1 dan boshlab har bir daraja uchun to'g'ri javoblar ulushi PASS_RATIO dan kam bo'lsa,
 * hisob shu yerda to'xtaydi. Savoli bo'lmagan daraja o'tilmagan deb hisoblanadi.
 */
export function computePlacement(byLevel: TallyByLevel): PlacementResult {
  let level: PlacementLevel = PLACEMENT_LEVELS[0];
  for (const candidate of PLACEMENT_LEVELS) {
    const tally = byLevel[candidate];
    if (tally.total > 0 && tally.correct / tally.total >= PASS_RATIO) {
      level = candidate;
    } else {
      break;
    }
  }
  const score = PLACEMENT_LEVELS.reduce((sum, l) => sum + byLevel[l].correct, 0);
  const total = PLACEMENT_LEVELS.reduce((sum, l) => sum + byLevel[l].total, 0);
  return { level, score, total, byLevel };
}

/** Yangi so'zlar uchun daraja tartibi: o'z darajasi, undan yuqorilar, keyin pastlar (yaqinroqdan). */
export function levelStudyOrder(placement: string | null | undefined): string[] {
  const all = ["A1", "A2", "B1", "B2", "C1"];
  if (!placement || !all.includes(placement)) return all;
  const index = all.indexOf(placement);
  return [...all.slice(index), ...all.slice(0, index).reverse()];
}

/** Fisher-Yates; `random` testlar uchun almashtiriladi. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
