/**
 * Javoblarni serverga ketma-ket va ishonchli yuboruvchi navbat (React'siz, testlanadi).
 *
 * - Yuborish ketma-ket: bir vaqtning o'zida faqat bitta so'rov (race condition yo'q).
 * - Vaqtinchalik xato (tarmoq, 5xx) bo'lsa javob navbatda qoladi va keyingi urinishda qayta
 *   yuboriladi. `clientEventId` tufayli server uni ikki marta hisoblamaydi.
 * - Doimiy xato (4xx: noto'g'ri so'z, bloklangan va h.k.) bo'lsa javob tashlab yuboriladi,
 *   aks holda u navbatni abadiy to'sib qo'yardi.
 *
 * To'liq offline rejim (qurilmada saqlash) keyingi bosqichda qo'shiladi; hozirgi navbat
 * sessiya davomida xotirada turadi.
 */

import type { ReviewRequest, ReviewResultPayload } from "./types";

export type SendResult =
  | { kind: "ok"; data: ReviewResultPayload }
  | { kind: "retry" }
  | { kind: "drop" };

export interface ReviewSyncHooks {
  onResult?: (result: ReviewResultPayload, request: ReviewRequest) => void;
  onDropped?: (request: ReviewRequest) => void;
}

export interface ReviewSync {
  enqueue: (request: ReviewRequest) => Promise<void>;
  /** Navbatni bo'shatishga urinadi. Hammasi yuborilsa true. */
  flush: () => Promise<boolean>;
  pendingCount: () => number;
}

export function createReviewSync(
  send: (request: ReviewRequest) => Promise<SendResult>,
  hooks: ReviewSyncHooks = {},
): ReviewSync {
  const pending: ReviewRequest[] = [];
  let draining: Promise<void> | null = null;

  function drain(): Promise<void> {
    if (draining) return draining;

    draining = (async () => {
      while (pending.length > 0) {
        const head = pending[0] as ReviewRequest;
        const outcome = await send(head);

        if (outcome.kind === "ok") {
          pending.shift();
          hooks.onResult?.(outcome.data, head);
        } else if (outcome.kind === "drop") {
          pending.shift();
          hooks.onDropped?.(head);
        } else {
          return; // Vaqtinchalik xato: navbat saqlanadi, keyingi urinishgacha kutamiz.
        }
      }
    })().finally(() => {
      draining = null;
    });

    return draining;
  }

  return {
    enqueue(request) {
      pending.push(request);
      return drain();
    },
    async flush() {
      await drain();
      return pending.length === 0;
    },
    pendingCount: () => pending.length,
  };
}

/** `crypto.randomUUID` bo'lmagan (http) muhitlar uchun zaxira bilan identifikator. */
export function newClientEventId(): string {
  const cryptoApi = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") {
    return cryptoApi.randomUUID();
  }
  const random = () => Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${random()}${random()}`;
}
