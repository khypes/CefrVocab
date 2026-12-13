"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, GraduationCap } from "lucide-react";
import { apiFetch } from "@/features/auth/client-auth";
import type { PlacementQuestion } from "@/features/placement/placement-service";
import type { PlacementLevel, PlacementResult } from "@/features/placement/placement";
import type { Dictionary } from "@/shared/i18n/types";
import { haptics } from "@/shared/lib/telegram-bridge";
import { IosButton } from "@/shared/ui/ios-button";
import { IosCard } from "@/shared/ui/ios-card";
import { CardSkeleton } from "@/shared/ui/skeleton";
import { ErrorState } from "@/shared/ui/state-views";

interface PlacementTestProps {
  dict: Dictionary;
  /** Natija saqlangach chaqiriladi (profil yangilanadi). */
  onCompleted: () => void;
}

type Phase =
  | { name: "loading" }
  | { name: "error"; message: string }
  | { name: "intro"; questions: PlacementQuestion[] }
  | { name: "question"; questions: PlacementQuestion[]; index: number }
  | { name: "submitting" }
  | { name: "result"; result: PlacementResult };

/** Darajani aniqlash testi: kirish ekrani, savollar va natija. */
export function PlacementTest({ dict, onCompleted }: PlacementTestProps) {
  const t = dict.placement;
  const [phase, setPhase] = useState<Phase>({ name: "loading" });
  const [answers, setAnswers] = useState<{ wordId: string; choiceId: string | null }[]>([]);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const res = await apiFetch<{ questions: PlacementQuestion[] }>("/api/app/placement");
      if (cancelled) return;
      if (!res.ok) {
        setPhase({ name: "error", message: res.error.message });
      } else if (res.data.questions.length < 8) {
        setPhase({ name: "error", message: t.notEnoughWords });
      } else {
        setPhase({ name: "intro", questions: res.data.questions });
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [tick, t.notEnoughWords]);

  const retry = useCallback(() => {
    setPhase({ name: "loading" });
    setAnswers([]);
    setTick((value) => value + 1);
  }, []);

  const submit = useCallback(
    async (finalAnswers: { wordId: string; choiceId: string | null }[]) => {
      setPhase({ name: "submitting" });
      const res = await apiFetch<PlacementResult>("/api/app/placement", {
        method: "POST",
        body: JSON.stringify({ answers: finalAnswers }),
      });
      if (!res.ok) {
        setPhase({ name: "error", message: res.error.message });
        haptics.notification("error");
        return;
      }
      haptics.notification("success");
      setPhase({ name: "result", result: res.data });
    },
    [],
  );

  function answer(questions: PlacementQuestion[], index: number, choiceId: string | null) {
    haptics.selection();
    const next = [...answers, { wordId: questions[index].wordId, choiceId }];
    setAnswers(next);
    if (index + 1 >= questions.length) {
      void submit(next);
    } else {
      setPhase({ name: "question", questions, index: index + 1 });
    }
  }

  if (phase.name === "loading" || phase.name === "submitting") {
    return (
      <div
        className="space-y-4"
        aria-label={phase.name === "submitting" ? t.submitting : undefined}
      >
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (phase.name === "error") {
    return (
      <ErrorState
        title={dict.common.errorTitle}
        message={phase.message || t.loadError}
        retryLabel={dict.common.retry}
        onRetry={retry}
      />
    );
  }

  if (phase.name === "intro") {
    return (
      <IosCard className="space-y-4 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent)]/12 text-[var(--accent)]">
          <GraduationCap className="h-7 w-7" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold">{t.introTitle}</h2>
          <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {t.introDesc}
          </p>
        </div>
        <IosButton
          fullWidth
          onClick={() => setPhase({ name: "question", questions: phase.questions, index: 0 })}
        >
          {t.startCta}
        </IosButton>
      </IosCard>
    );
  }

  if (phase.name === "question") {
    const { questions, index } = phase;
    const question = questions[index];
    const percent = Math.round((index / questions.length) * 100);

    return (
      <div className="space-y-4">
        <div className="space-y-1.5">
          <div
            className="flex items-center justify-between text-xs font-semibold"
            style={{ color: "var(--text-secondary)" }}
          >
            <span>
              {t.questionOf} {index + 1}/{questions.length}
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-1.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: "var(--bg-grouped)" }}
          >
            <div
              className="h-full rounded-full transition-[width] duration-300 ease-out"
              style={{ width: `${percent}%`, backgroundColor: "var(--accent)" }}
            />
          </div>
        </div>

        <IosCard className="space-y-1 py-6 text-center">
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            {t.prompt}
          </p>
          <h2 className="text-3xl font-extrabold tracking-tight">{question.word}</h2>
          {question.transcription ? (
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {question.transcription}
            </p>
          ) : null}
        </IosCard>

        <div className="space-y-2.5">
          {question.options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => answer(questions, index, option.id)}
              className="liquid-glass liquid-glass-interactive w-full rounded-3xl px-4 py-3.5 text-left text-[15px] font-semibold"
            >
              {option.text}
            </button>
          ))}
          <IosButton variant="ghost" fullWidth onClick={() => answer(questions, index, null)}>
            {t.dontKnow}
          </IosButton>
        </div>
      </div>
    );
  }

  const { result } = phase;
  const level: PlacementLevel = result.level;

  return (
    <IosCard className="space-y-4 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
        <Check className="h-7 w-7" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          {t.resultTitle}
        </p>
        <p className="text-5xl font-extrabold tracking-tight" style={{ color: "var(--accent)" }}>
          {level}
        </p>
        <p className="text-sm font-semibold">{t.levelNames[level]}</p>
      </div>
      <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
        {t.resultScore}: {result.score}/{result.total}
      </p>
      <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        {t.resultHint}
      </p>
      <IosButton fullWidth onClick={onCompleted}>
        {t.continueCta}
      </IosButton>
    </IosCard>
  );
}
