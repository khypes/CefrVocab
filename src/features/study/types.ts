import type { ReviewGrade } from "@/features/srs/sm2";

export type { ReviewGrade };

/** Mijoz va server o'rtasidagi umumiy shartnomalar. Prisma'ga bog'liq emas. */

export type StudyCardKind = "due" | "new";

export interface StudyCard {
  wordId: string;
  word: string;
  transcription: string | null;
  partOfSpeech: string;
  definitionEn: string;
  translationUz: string;
  exampleSentence: string;
  exampleTranslationUz: string;
  imageUrl: string | null;
  kind: StudyCardKind;
  isLeech: boolean;
}

export interface DeckSummary {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  level: "A1" | "A2" | "B1" | "B2" | "C1";
  topic: string;
  coverImageUrl: string | null;
  totalWords: number;
  learnedWords: number;
  /** Foydalanuvchining aniqlangan darajasiga mos to'plam. */
  recommended: boolean;
  /** Hozir takrorlash vaqti kelgan so'zlar. */
  dueCount: number;
  /** Bugun yana o'rganish mumkin bo'lgan yangi so'zlar (kunlik maqsad hisobga olingan). */
  newToday: number;
}

export interface DecksPayload {
  decks: DeckSummary[];
  dailyGoalNew: number;
  dailyNewRemaining: number;
}

export interface SessionPayload {
  cards: StudyCard[];
  dueCount: number;
  newCount: number;
  dailyNewRemaining: number;
}

export interface ReviewRequest {
  wordId: string;
  grade: ReviewGrade;
  clientEventId: string;
  responseTimeMs?: number;
  utcOffsetMin: number;
}

export interface StreakSnapshot {
  current: number;
  longest: number;
  freezes: number;
  usedFreeze: boolean;
  earnedFreeze: boolean;
}

export interface ReviewResultPayload {
  /** Shu clientEventId avval qabul qilingan (takroriy yuborish). */
  duplicate: boolean;
  isCorrect: boolean;
  intervalDays: number;
  nextReviewAt: string;
  isLeech: boolean;
  streak: StreakSnapshot;
}
