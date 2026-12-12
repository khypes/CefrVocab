/**
 * Mashq sessiyasi navbati — sof reducer (React'siz), shuning uchun alohida testlanadi.
 *
 * Qoidalar (Anki'dagi "learning step" ga o'xshash):
 *  - Har bir karta uchun FAQAT BIRINCHI javob serverga yuboriladi va SM-2 ni yangilaydi.
 *  - "Bilmadim" bosilsa karta navbatning bir necha o'rin keyniga qaytariladi va shu
 *    sessiya ichida yana ko'rsatiladi (relearn). Relearn javoblari serverga yuborilmaydi,
 *    aks holda bitta sessiyada SM-2 ikki marta hisoblanib, interval buzilardi.
 *  - "Qiyin" va "Bildim" kartani yakunlaydi.
 */

import type { ReviewGrade } from "@/features/srs/sm2";

/** Bilmadim bosilgan karta navbatda nechanchi o'ringa qaytariladi. */
export const RELEARN_GAP = 3;

export interface QueueableCard {
  wordId: string;
  word: string;
}

export interface QueueItem<T extends QueueableCard> {
  card: T;
  /** Shu karta uchun birinchi urinishmi (faqat shunda server'ga yuboriladi). */
  firstAttempt: boolean;
  /** Key uchun: karta navbatga necha marta qaytgan. */
  turn: number;
}

export interface SessionStats {
  total: number;
  completed: number;
  good: number;
  hard: number;
  again: number;
  /** Birinchi urinishda "Bilmadim" bosilgan so'zlar. */
  struggled: string[];
}

export interface SessionState<T extends QueueableCard> {
  queue: QueueItem<T>[];
  stats: SessionStats;
}

export interface AnswerOutcome<T extends QueueableCard> {
  state: SessionState<T>;
  /** Javob serverga yuborilishi kerakmi. */
  submit: boolean;
  answered: T | null;
}

export function createSession<T extends QueueableCard>(cards: readonly T[]): SessionState<T> {
  return {
    queue: cards.map((card) => ({ card, firstAttempt: true, turn: 0 })),
    stats: {
      total: cards.length,
      completed: 0,
      good: 0,
      hard: 0,
      again: 0,
      struggled: [],
    },
  };
}

export function isSessionDone<T extends QueueableCard>(state: SessionState<T>): boolean {
  return state.queue.length === 0;
}

export function currentItem<T extends QueueableCard>(state: SessionState<T>): QueueItem<T> | null {
  return state.queue[0] ?? null;
}

export function answerCurrent<T extends QueueableCard>(
  state: SessionState<T>,
  grade: ReviewGrade,
): AnswerOutcome<T> {
  const head = state.queue[0];
  if (!head) {
    return { state, submit: false, answered: null };
  }

  const rest = state.queue.slice(1);
  const stats: SessionStats = { ...state.stats, struggled: [...state.stats.struggled] };

  if (head.firstAttempt) {
    if (grade === "GOOD") stats.good += 1;
    else if (grade === "HARD") stats.hard += 1;
    else {
      stats.again += 1;
      stats.struggled.push(head.card.word);
    }
  }

  if (grade === "AGAIN") {
    const insertAt = Math.min(RELEARN_GAP, rest.length);
    const requeued: QueueItem<T> = {
      card: head.card,
      firstAttempt: false,
      turn: head.turn + 1,
    };
    const queue = [...rest.slice(0, insertAt), requeued, ...rest.slice(insertAt)];
    return { state: { queue, stats }, submit: head.firstAttempt, answered: head.card };
  }

  stats.completed += 1;
  return { state: { queue: rest, stats }, submit: head.firstAttempt, answered: head.card };
}

/** Birinchi urinishda "Bilmadim" bosilmagan kartalar ulushi (0..100). */
export function sessionAccuracyPercent(stats: SessionStats): number {
  if (stats.total === 0) return 0;
  return Math.round(((stats.good + stats.hard) / stats.total) * 100);
}
