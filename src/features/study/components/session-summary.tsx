"use client";

import { CheckCircle2, Flame, Loader2, PartyPopper, TriangleAlert } from "lucide-react";
import { sessionAccuracyPercent, type SessionStats } from "@/features/study/session-queue";
import type { StreakSnapshot } from "@/features/study/types";
import type { Dictionary } from "@/shared/i18n/types";
import { IosButton } from "@/shared/ui/ios-button";
import { IosCard } from "@/shared/ui/ios-card";

export type SyncState = "idle" | "syncing" | "synced" | "failed";

interface SessionSummaryProps {
  dict: Dictionary;
  stats: SessionStats;
  streak: StreakSnapshot | null;
  syncState: SyncState;
  onRetrySync: () => void;
  onPracticeAgain: () => void;
  onBack: () => void;
}

function StatTile({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <IosCard className="space-y-1 p-3.5 text-center">
      <p className="text-2xl font-bold" style={{ color }}>
        {value}
      </p>
      <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
        {label}
      </p>
    </IosCard>
  );
}

/** Sessiya oxiridagi xulosa: natijalar, streak va qiyin bo'lgan so'zlar. */
export function SessionSummary({
  dict,
  stats,
  streak,
  syncState,
  onRetrySync,
  onPracticeAgain,
  onBack,
}: SessionSummaryProps) {
  const t = dict.study;
  const accuracy = sessionAccuracyPercent(stats);

  return (
    <div className="space-y-4">
      <IosCard className="flex flex-col items-center px-6 py-7 text-center">
        <div
          className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{ backgroundColor: "var(--bg-primary)", color: "var(--accent)" }}
        >
          <PartyPopper className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-bold">{t.summaryTitle}</h2>
        <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
          {t.summarySubtitle}
        </p>
        <p className="mt-4 text-5xl font-extrabold" style={{ color: "var(--accent)" }}>
          {accuracy}%
        </p>
        <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
          {t.accuracyLabel}
        </p>
      </IosCard>

      <div className="grid grid-cols-3 gap-3">
        <StatTile label={t.gradeGood} value={stats.good} color="var(--success)" />
        <StatTile label={t.gradeHard} value={stats.hard} color="var(--warning)" />
        <StatTile label={t.gradeAgain} value={stats.again} color="var(--danger)" />
      </div>

      {streak ? (
        <IosCard className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-500">
            <Flame className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-base font-bold">
              {streak.current} {dict.home.daysUnit}
            </p>
            <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
              {streak.earnedFreeze
                ? t.freezeEarned
                : streak.usedFreeze
                  ? t.freezeUsed
                  : dict.home.streakLabel}
            </p>
          </div>
        </IosCard>
      ) : null}

      {stats.struggled.length > 0 ? (
        <IosCard className="space-y-2.5">
          <h3 className="text-sm font-semibold">{t.strugglingTitle}</h3>
          <ul className="flex flex-wrap gap-2">
            {stats.struggled.slice(0, 12).map((word) => (
              <li
                key={word}
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={{ backgroundColor: "var(--bg-primary)", color: "var(--danger)" }}
              >
                {word}
              </li>
            ))}
          </ul>
        </IosCard>
      ) : null}

      <div aria-live="polite" className="flex items-center justify-center gap-2 text-xs">
        {syncState === "syncing" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span style={{ color: "var(--text-secondary)" }}>{t.syncing}</span>
          </>
        ) : null}
        {syncState === "synced" ? (
          <>
            <CheckCircle2
              className="h-4 w-4"
              style={{ color: "var(--success)" }}
              aria-hidden="true"
            />
            <span style={{ color: "var(--success)" }}>{t.syncDone}</span>
          </>
        ) : null}
        {syncState === "failed" ? (
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="flex items-center gap-2">
              <TriangleAlert
                className="h-4 w-4"
                style={{ color: "var(--warning)" }}
                aria-hidden="true"
              />
              <span style={{ color: "var(--warning)" }}>{t.syncFailed}</span>
            </div>
            <IosButton variant="secondary" onClick={onRetrySync}>
              {t.syncRetry}
            </IosButton>
          </div>
        ) : null}
      </div>

      <div className="space-y-2">
        <IosButton fullWidth onClick={onPracticeAgain}>
          {t.practiceAgain}
        </IosButton>
        <IosButton fullWidth variant="secondary" onClick={onBack}>
          {t.backToDecks}
        </IosButton>
      </div>
    </div>
  );
}
