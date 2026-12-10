"use client";

import { BarChart3, Flame, Target } from "lucide-react";
import type { Dictionary } from "@/shared/i18n/types";
import { IosCard } from "@/shared/ui/ios-card";
import { EmptyState } from "@/shared/ui/state-views";

interface StatsTabProps {
  dict: Dictionary;
  streakCurrent: number;
  streakLongest: number;
  dailyGoalNew: number;
}

export function StatsTab({ dict, streakCurrent, streakLongest, dailyGoalNew }: StatsTabProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <IosCard className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-secondary)" }}>
            <Flame className="h-4 w-4 text-orange-500" aria-hidden="true" />
            <span>{dict.stats.streakCard}</span>
          </div>
          <p className="text-2xl font-bold">
            {streakCurrent} <span className="text-xs font-medium">{dict.home.daysUnit}</span>
          </p>
          <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
            Rekord: {streakLongest} {dict.home.daysUnit}
          </p>
        </IosCard>

        <IosCard className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-secondary)" }}>
            <Target className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>{dict.stats.accuracyCard}</span>
          </div>
          <p className="text-2xl font-bold">
            {dailyGoalNew} <span className="text-xs font-medium">{dict.home.wordsUnit}</span>
          </p>
          <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
            Har kuni yangi so&apos;z
          </p>
        </IosCard>
      </div>

      <EmptyState
        icon={<BarChart3 className="h-6 w-6" aria-hidden="true" />}
        title={dict.stats.emptyTitle}
        description={dict.stats.emptyDesc}
      />
    </div>
  );
}
