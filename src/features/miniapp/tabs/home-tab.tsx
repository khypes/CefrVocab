"use client";

import { ArrowRight, Flame, Layers } from "lucide-react";
import type { Dictionary } from "@/shared/i18n/types";
import { IosButton } from "@/shared/ui/ios-button";
import { IosCard } from "@/shared/ui/ios-card";
import { ProgressRing } from "@/shared/ui/progress-ring";
import { EmptyState } from "@/shared/ui/state-views";
import { haptics } from "@/shared/lib/telegram-bridge";

interface HomeTabProps {
  dict: Dictionary;
  firstName: string;
  dailyGoalNew: number;
  streakCurrent: number;
  onStartStudy: () => void;
}

export function HomeTab({
  dict,
  firstName,
  dailyGoalNew,
  streakCurrent,
  onStartStudy,
}: HomeTabProps) {
  return (
    <div className="space-y-4">
      <IosCard className="flex items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
            {dict.home.greeting}, {firstName}
          </p>
          <h2 className="text-lg font-bold tracking-tight">{dict.home.dailyGoal}</h2>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/12 px-2.5 py-1 text-xs font-semibold text-orange-500">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {streakCurrent} {dict.home.daysUnit} • {dict.home.streakLabel}
            </span>
          </div>
        </div>
        <ProgressRing value={0} max={dailyGoalNew} label={dict.home.dailyGoal} />
      </IosCard>

      <IosCard className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">{dict.home.recommendedTitle}</h3>
          <span className="rounded-full bg-[var(--accent)]/12 px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
            CEFR B2
          </span>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          Bugun {dailyGoalNew} ta yangi so&apos;z va takrorlash navbatidagi kartalar sizni kutmoqda.
        </p>
        <IosButton
          fullWidth
          onClick={() => {
            haptics.impact("medium");
            onStartStudy();
          }}
        >
          {dict.home.startStudyCta}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </IosButton>
      </IosCard>

      <EmptyState
        icon={<Layers className="h-6 w-6" aria-hidden="true" />}
        title={dict.home.emptyDecksTitle}
        description={dict.home.emptyDecksDesc}
      />
    </div>
  );
}
