/**
 * SM-2 (SuperMemo-2) spaced repetition algorithm — sof funksiya (pure function).
 *
 * Bu modul hech narsaga bog'liq emas: Prisma, React, Date.now() yo'q. Shu sababli uni
 * oson testlash va server (review API) hamda boshqa joylarda bir xil ishlatish mumkin.
 *
 * Qanday ishlaydi:
 *  1. Foydalanuvchi so'zga baho beradi (quality 0..5). Bizda 3 ta tugma bor:
 *       Bilmadim -> 1,  Qiyin -> 3,  Bildim -> 5.
 *  2. quality < 3 bo'lsa: so'z "unutilgan" hisoblanadi. repetitions 0 ga qaytadi,
 *     interval 1 kun bo'ladi, lapses (unutishlar soni) 1 ga oshadi.
 *     EaseFactor O'ZGARMAYDI (original SM-2 shunday).
 *  3. quality >= 3 bo'lsa: interval o'sadi:
 *       1-takror -> 1 kun, 2-takror -> 6 kun, keyin -> oldingi interval * EF.
 *     Interval OLDINGI easeFactor bilan hisoblanadi, so'ng easeFactor yangilanadi.
 *  4. easeFactor formulasi:  EF' = EF + (0.1 - (5-q) * (0.08 + (5-q) * 0.02)),  min 1.3.
 *       q=5 -> +0.10,  q=4 -> 0.00,  q=3 -> -0.14.
 *     "Bildim" ni 5 deb olganimiz sababli EF faqat "Qiyin" bosilganda kamayadi va
 *     keyingi "Bildim"lar bilan tiklanadi ("ease hell" muammosi oldini oladi).
 *  5. Leech: 6 va undan ko'p marta unutilgan so'z, toki ketma-ket 4 marta to'g'ri
 *     javob berilmaguncha "qiyin so'z" (leech) hisoblanadi.
 */

export type ReviewGrade = "AGAIN" | "HARD" | "GOOD";

/** Tugma -> SM-2 quality (0..5). */
export const GRADE_QUALITY: Readonly<Record<ReviewGrade, number>> = {
  AGAIN: 1,
  HARD: 3,
  GOOD: 5,
};

export const MIN_EASE_FACTOR = 1.3;
export const INITIAL_EASE_FACTOR = 2.5;
/** Juda uzoq interval imtihon tayyorgarligi uchun ma'nosiz: yuqori chegara. */
export const MAX_INTERVAL_DAYS = 180;
/** Necha marta unutilgandan keyin so'z leech bo'ladi. */
export const LEECH_LAPSE_THRESHOLD = 6;
/** Leech holatdan chiqish uchun ketma-ket to'g'ri javoblar soni. */
export const LEECH_RECOVERY_REPETITIONS = 4;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface Sm2State {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  lapses: number;
}

export interface Sm2Result extends Sm2State {
  quality: number;
  isCorrect: boolean;
  isLeech: boolean;
  previousInterval: number;
  nextReviewAt: Date;
}

/** Hali hech qachon ko'rilmagan so'z uchun boshlang'ich holat. */
export function createInitialSm2State(): Sm2State {
  return {
    repetitions: 0,
    intervalDays: 0,
    easeFactor: INITIAL_EASE_FACTOR,
    lapses: 0,
  };
}

function roundEase(value: number): number {
  return Math.round(value * 100) / 100;
}

/** easeFactor ning yangi qiymati (faqat quality >= 3 uchun chaqiriladi). */
export function nextEaseFactor(easeFactor: number, quality: number): number {
  const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  return Math.max(MIN_EASE_FACTOR, roundEase(easeFactor + delta));
}

export function isLeechState(lapses: number, repetitions: number): boolean {
  return lapses >= LEECH_LAPSE_THRESHOLD && repetitions < LEECH_RECOVERY_REPETITIONS;
}

/**
 * Bitta javobdan keyin so'zning yangi SM-2 holatini hisoblaydi.
 * `now` tashqaridan beriladi — shu tufayli funksiya deterministik.
 */
export function applySm2(state: Sm2State, grade: ReviewGrade, now: Date): Sm2Result {
  const quality = GRADE_QUALITY[grade];
  const previousInterval = state.intervalDays;

  if (quality < 3) {
    const lapses = state.lapses + 1;
    return {
      quality,
      isCorrect: false,
      repetitions: 0,
      intervalDays: 1,
      easeFactor: state.easeFactor,
      lapses,
      isLeech: isLeechState(lapses, 0),
      previousInterval,
      nextReviewAt: new Date(now.getTime() + DAY_MS),
    };
  }

  const repetitions = state.repetitions + 1;
  let intervalDays: number;
  if (repetitions === 1) {
    intervalDays = 1;
  } else if (repetitions === 2) {
    intervalDays = 6;
  } else {
    const base = Math.max(1, state.intervalDays);
    intervalDays = Math.max(base + 1, Math.round(base * state.easeFactor));
  }
  intervalDays = Math.min(MAX_INTERVAL_DAYS, intervalDays);

  return {
    quality,
    isCorrect: true,
    repetitions,
    intervalDays,
    easeFactor: nextEaseFactor(state.easeFactor, quality),
    lapses: state.lapses,
    isLeech: isLeechState(state.lapses, repetitions),
    previousInterval,
    nextReviewAt: new Date(now.getTime() + intervalDays * DAY_MS),
  };
}
