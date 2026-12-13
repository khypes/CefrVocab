"use client";

import { useCallback, useEffect, useState } from "react";
import { BookOpen, Headphones, Image as ImageIcon, Languages } from "lucide-react";
import { apiFetch } from "@/features/auth/client-auth";
import { StudySession } from "@/features/study/components/study-session";
import type { DecksPayload, DeckSummary } from "@/features/study/types";
import type { Dictionary } from "@/shared/i18n/types";
import { IosButton } from "@/shared/ui/ios-button";
import { IosCard } from "@/shared/ui/ios-card";
import { CardSkeleton } from "@/shared/ui/skeleton";
import { EmptyState, ErrorState } from "@/shared/ui/state-views";

type View = { mode: "decks" } | { mode: "session"; deckId?: string; title: string };

interface StudyTabProps {
  dict: Dictionary;
  /**
   * Telegram "Orqaga" tugmasi bosilganda chaqiriladigan funksiyani ro'yxatdan o'tkazadi.
   * Funksiya `true` qaytarsa, tugmani tab o'zi qayta ishlagan (masalan, sessiyadan chiqqan).
   */
  registerBackHandler: (handler: (() => boolean) | null) => void;
  /** Sessiya yakunlanib, natijalar saqlangach chaqiriladi (profil/streak yangilanadi). */
  onSessionFinished?: () => void;
}

/** UTC dan necha daqiqa oldinda (Toshkent = 300). */
function getUtcOffsetMin(): number {
  return -new Date().getTimezoneOffset();
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl px-2 py-2.5" style={{ backgroundColor: "var(--bg-primary)" }}>
      <p className="text-base font-bold">{value}</p>
      <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
        {label}
      </p>
    </div>
  );
}

function DeckCard({
  dict,
  deck,
  onStart,
}: {
  dict: Dictionary;
  deck: DeckSummary;
  onStart: () => void;
}) {
  const t = dict.study;
  const work = deck.dueCount + deck.newToday;
  const learnedPercent =
    deck.totalWords === 0 ? 0 : Math.round((deck.learnedWords / deck.totalWords) * 100);

  return (
    <IosCard className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold">{deck.title}</h3>
          <p className="truncate text-[11px]" style={{ color: "var(--text-secondary)" }}>
            {deck.topic}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span
            className="rounded-full px-2.5 py-1 text-[11px] font-bold"
            style={{ backgroundColor: "var(--bg-primary)", color: "var(--accent)" }}
          >
            {deck.level}
          </span>
          {deck.recommended ? (
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
              style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}
            >
              {t.recommendedBadge}
            </span>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label={t.dueLabel} value={String(deck.dueCount)} />
        <Stat label={t.newLabel} value={String(deck.newToday)} />
        <Stat label={t.learnedLabel} value={`${deck.learnedWords}/${deck.totalWords}`} />
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={learnedPercent}
        aria-label={`${deck.title}: ${t.learnedLabel}`}
        className="h-1.5 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: "var(--bg-grouped)" }}
      >
        <div
          className="h-full rounded-full transition-[width] duration-500 ease-out"
          style={{ width: `${learnedPercent}%`, backgroundColor: "var(--success)" }}
        />
      </div>

      <IosButton fullWidth disabled={work === 0} onClick={onStart}>
        {work === 0 ? t.doneToday : `${t.startCta} · ${work}`}
      </IosButton>
    </IosCard>
  );
}

interface DeckListProps {
  dict: Dictionary;
  onStart: (deckId: string | undefined, title: string) => void;
}

/** Deck ro'yxati. Har safar ko'rsatilganda (jumladan sessiyadan qaytganda) yangilanadi. */
function DeckList({ dict, onStart }: DeckListProps) {
  const t = dict.study;
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<{
    tick: number;
    data: DecksPayload | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const res = await apiFetch<DecksPayload>(`/api/app/decks?utcOffsetMin=${getUtcOffsetMin()}`);
      if (cancelled) return;
      setResult(
        res.ok
          ? { tick, data: res.data, error: null }
          : { tick, data: null, error: res.error.message },
      );
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [tick]);

  const retry = useCallback(() => setTick((value) => value + 1), []);
  const ready = result !== null && result.tick === tick ? result : null;

  if (!ready) {
    return (
      <div className="space-y-4" aria-label={dict.common.loading}>
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (ready.error || !ready.data) {
    return (
      <ErrorState
        title={dict.common.errorTitle}
        message={ready.error ?? dict.common.errorTitle}
        retryLabel={dict.common.retry}
        onRetry={retry}
      />
    );
  }

  const { decks, dailyNewRemaining } = ready.data;

  if (decks.length === 0) {
    return (
      <EmptyState
        icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
        title={dict.home.emptyDecksTitle}
        description={dict.home.emptyDecksDesc}
      />
    );
  }

  const totalDue = decks.reduce((sum, deck) => sum + deck.dueCount, 0);
  const totalNew = Math.min(
    decks.reduce((sum, deck) => sum + deck.newToday, 0),
    dailyNewRemaining,
  );
  const totalWork = totalDue + totalNew;

  const upcomingModes = [
    { id: "translation", title: "Tarjima testi", icon: Languages },
    { id: "image", title: "Rasmga mos so'z", icon: ImageIcon },
    { id: "listening", title: "Eshitib yozish", icon: Headphones },
  ];

  return (
    <div className="space-y-4">
      <IosCard className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">{t.todayPlanTitle}</h2>
            <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
              {totalWork === 0
                ? t.emptyDesc
                : `${totalDue} ${t.dueLabel.toLowerCase()} · ${totalNew} ${t.newLabel.toLowerCase()}`}
            </p>
          </div>
        </div>
        <IosButton
          fullWidth
          disabled={totalWork === 0}
          onClick={() => onStart(undefined, t.todayPlanTitle)}
        >
          {totalWork === 0 ? t.emptyTitle : t.startTodayCta}
        </IosButton>
      </IosCard>

      <section className="space-y-2.5">
        <h2
          className="px-1 text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--text-secondary)" }}
        >
          {t.decksTitle}
        </h2>
        {decks.map((deck) => (
          <DeckCard
            key={deck.id}
            dict={dict}
            deck={deck}
            onStart={() => onStart(deck.id, deck.title)}
          />
        ))}
      </section>

      <section className="space-y-2.5">
        <h2
          className="px-1 text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--text-secondary)" }}
        >
          {t.modesPreviewTitle}
        </h2>
        <div className="grid grid-cols-3 gap-3">
          {upcomingModes.map((mode) => {
            const Icon = mode.icon;
            return (
              <IosCard key={mode.id} className="space-y-1.5 p-3 opacity-70">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-xl"
                  style={{ backgroundColor: "var(--bg-primary)", color: "var(--accent)" }}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <p className="text-xs font-semibold leading-tight">{mode.title}</p>
                <p className="text-[10px]" style={{ color: "var(--text-secondary)" }}>
                  {t.comingSoon}
                </p>
              </IosCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export function StudyTab({ dict, registerBackHandler, onSessionFinished }: StudyTabProps) {
  const [view, setView] = useState<View>({ mode: "decks" });
  const inSession = view.mode === "session";

  const exitSession = useCallback(() => setView({ mode: "decks" }), []);

  // Sessiya ichida Telegram "Orqaga" tugmasi bosh sahifaga emas, to'plamlar ro'yxatiga qaytaradi.
  useEffect(() => {
    registerBackHandler(() => {
      if (inSession) {
        exitSession();
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [registerBackHandler, inSession, exitSession]);

  if (view.mode === "session") {
    return (
      <StudySession
        dict={dict}
        deckId={view.deckId}
        deckTitle={view.title}
        onExit={exitSession}
        onFinished={onSessionFinished}
      />
    );
  }

  return (
    <DeckList
      dict={dict}
      onStart={(deckId, title) => setView({ mode: "session", deckId, title })}
    />
  );
}
