"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { apiFetch } from "@/features/auth/client-auth";
import { createReviewSync, newClientEventId, type SendResult } from "@/features/study/review-sync";
import {
  answerCurrent,
  createSession,
  currentItem,
  isSessionDone,
  type SessionState,
} from "@/features/study/session-queue";
import type {
  ReviewGrade,
  ReviewRequest,
  ReviewResultPayload,
  SessionPayload,
  StreakSnapshot,
  StudyCard,
} from "@/features/study/types";
import type { Dictionary } from "@/shared/i18n/types";
import { EmptyState, ErrorState } from "@/shared/ui/state-views";
import { CardSkeleton, IosSkeleton } from "@/shared/ui/skeleton";
import { IosButton } from "@/shared/ui/ios-button";
import { Flashcard } from "./flashcard";
import { SessionSummary, type SyncState } from "./session-summary";

const SESSION_SIZE = 20;
const PREFETCH_AHEAD = 5;
const SYNC_ATTEMPTS = 3;

/** Qayta urinsa foydasi bor xatolar. Qolgan (4xx) xatolar javobni tashlab yuboradi. */
const RETRYABLE_CODES = new Set([
  "NETWORK_ERROR",
  "INTERNAL_ERROR",
  "RATE_LIMITED",
  "UNAUTHORIZED",
]);

async function sendReview(request: ReviewRequest): Promise<SendResult> {
  const res = await apiFetch<ReviewResultPayload>("/api/app/study/review", {
    method: "POST",
    body: JSON.stringify(request),
  });
  if (res.ok) return { kind: "ok", data: res.data };
  return RETRYABLE_CODES.has(res.error.code) ? { kind: "retry" } : { kind: "drop" };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** UTC dan necha daqiqa oldinda (Toshkent = 300). */
function getUtcOffsetMin(): number {
  return -new Date().getTimezoneOffset();
}

interface RunState {
  tick: number;
  error: string | null;
  session: SessionState<StudyCard> | null;
}

interface StudySessionProps {
  dict: Dictionary;
  deckId?: string;
  deckTitle: string;
  onExit: () => void;
  /** Sessiya yakunlanib, natijalar serverga saqlangach chaqiriladi. */
  onFinished?: () => void;
}

export function StudySession({ dict, deckId, deckTitle, onExit, onFinished }: StudySessionProps) {
  const t = dict.study;

  const [tick, setTick] = useState(0);
  const [run, setRun] = useState<RunState | null>(null);
  const [streak, setStreak] = useState<StreakSnapshot | null>(null);
  const [syncState, setSyncState] = useState<SyncState>("idle");

  const [sync] = useState(() =>
    createReviewSync(sendReview, {
      onResult: (result) => setStreak(result.streak),
    }),
  );

  const shownAtRef = useRef(0);
  const prefetchedRef = useRef<Set<string>>(new Set());

  // Sessiyani yuklash. Qayta urinish/yana mashq `tick` ni oshiradi.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      const query = new URLSearchParams({
        limit: String(SESSION_SIZE),
        utcOffsetMin: String(getUtcOffsetMin()),
      });
      if (deckId) query.set("deckId", deckId);

      const res = await apiFetch<SessionPayload>(`/api/app/study/session?${query.toString()}`);
      if (cancelled) return;

      if (res.ok) {
        setStreak(null);
        setSyncState("idle");
        setRun({ tick, error: null, session: createSession(res.data.cards) });
      } else {
        setRun({ tick, error: res.error.message, session: null });
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [deckId, tick]);

  // Sahifadan chiqib ketilsa ham, yuborilmay qolgan javoblarni yuborishga urinamiz.
  useEffect(() => {
    return () => {
      void sync.flush();
    };
  }, [sync]);

  // Joriy `tick` uchun natija kelmaguncha `ready` = null (yuklanmoqda).
  const ready = run !== null && run.tick === tick ? run : null;
  const session = ready?.session ?? null;
  const item = session ? currentItem(session) : null;
  const itemKey = item ? `${item.card.wordId}-${item.turn}` : null;
  const finished = session !== null && session.stats.total > 0 && isSessionDone(session);

  // Har yangi karta ko'rsatilganda javob vaqtini o'lchashni boshlaymiz.
  useEffect(() => {
    shownAtRef.current = Date.now();
  }, [itemKey]);

  // Keyingi kartalar rasmlarini oldindan yuklab qo'yamiz: kartalar orasida kutish bo'lmasin.
  useEffect(() => {
    if (!session) return;
    for (const upcoming of session.queue.slice(0, PREFETCH_AHEAD + 1)) {
      const url = upcoming.card.imageUrl;
      if (url && !prefetchedRef.current.has(url)) {
        prefetchedRef.current.add(url);
        const image = new window.Image();
        image.src = url;
      }
    }
  }, [session]);

  const runFinalSync = useCallback(async () => {
    setSyncState("syncing");
    for (let attempt = 1; attempt <= SYNC_ATTEMPTS; attempt += 1) {
      if (await sync.flush()) {
        setSyncState("synced");
        onFinished?.();
        return;
      }
      if (attempt < SYNC_ATTEMPTS) await delay(600 * attempt);
    }
    setSyncState("failed");
  }, [sync, onFinished]);

  const handleGrade = useCallback(
    (grade: ReviewGrade) => {
      if (!run || !run.session) return;
      const outcome = answerCurrent(run.session, grade);
      if (!outcome.answered) return;

      if (outcome.submit) {
        void sync.enqueue({
          wordId: outcome.answered.wordId,
          grade,
          clientEventId: newClientEventId(),
          responseTimeMs: Math.max(0, Math.min(600_000, Date.now() - shownAtRef.current)),
          utcOffsetMin: getUtcOffsetMin(),
        });
      }

      setRun({ ...run, session: outcome.state });
      if (isSessionDone(outcome.state)) {
        void runFinalSync();
      }
    },
    [run, sync, runFinalSync],
  );

  const restart = useCallback(() => setTick((value) => value + 1), []);

  if (!ready) {
    return (
      <div className="space-y-4" aria-label={t.title}>
        <IosSkeleton className="h-10 w-full" />
        <CardSkeleton />
      </div>
    );
  }

  if (ready.error) {
    return (
      <ErrorState
        title={dict.common.errorTitle}
        message={ready.error}
        retryLabel={dict.common.retry}
        onRetry={restart}
      />
    );
  }

  if (session && session.stats.total === 0) {
    return (
      <EmptyState
        title={t.emptySessionTitle}
        description={t.emptySessionDesc}
        action={
          <IosButton fullWidth variant="secondary" onClick={onExit}>
            {t.backToDecks}
          </IosButton>
        }
      />
    );
  }

  if (session && finished) {
    return (
      <SessionSummary
        dict={dict}
        stats={session.stats}
        streak={streak}
        syncState={syncState}
        onRetrySync={() => void runFinalSync()}
        onPracticeAgain={restart}
        onBack={onExit}
      />
    );
  }

  if (!session || !item) return null;

  const { completed, total } = session.stats;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <div className="space-y-4">
      <header className="flex items-center gap-3">
        <button
          type="button"
          aria-label={t.exit}
          onClick={onExit}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl border"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-semibold">{deckTitle}</span>
            <span style={{ color: "var(--text-secondary)" }}>
              {completed}/{total}
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={completed}
            aria-label={deckTitle}
            className="h-1.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: "var(--bg-grouped)" }}
          >
            <div
              className="h-full rounded-full transition-[width] duration-300 ease-out"
              style={{ width: `${progress}%`, backgroundColor: "var(--accent)" }}
            />
          </div>
        </div>
      </header>

      <Flashcard
        key={itemKey}
        card={item.card}
        isRelearn={!item.firstAttempt}
        labels={t}
        onGrade={handleGrade}
      />
    </div>
  );
}
