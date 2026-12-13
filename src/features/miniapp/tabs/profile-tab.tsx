"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  Check,
  Monitor,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  UserCheck,
} from "lucide-react";
import type { Dictionary } from "@/shared/i18n/types";
import { DevPersonaSwitcher } from "@/features/auth/dev-switcher";
import { haptics } from "@/shared/lib/telegram-bridge";
import { BottomSheet } from "@/shared/ui/bottom-sheet";
import { IosButton } from "@/shared/ui/ios-button";
import { IosCard } from "@/shared/ui/ios-card";
import { type ThemeMode, useThemeMode } from "@/shared/ui/theme-provider";

export interface ProfileUser {
  id: string;
  telegramId: string;
  username: string | null;
  firstName: string;
  lastName: string | null;
  role: "STUDENT" | "ADMIN" | "SUPER_ADMIN";
  theme: ThemeMode;
  dailyGoalNew: number;
  remindersEnabled: boolean;
  placementLevel: string | null;
}

interface ProfileTabProps {
  dict: Dictionary;
  user: ProfileUser;
  onUpdatePrefs: (
    patch: Partial<Pick<ProfileUser, "theme" | "dailyGoalNew" | "remindersEnabled">>,
  ) => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  onPersonaSwitched: () => void;
  onRetakePlacement: () => void;
}

export function ProfileTab({
  dict,
  user,
  onUpdatePrefs,
  onDeleteAccount,
  onPersonaSwitched,
  onRetakePlacement,
}: ProfileTabProps) {
  const { mode, setMode } = useThemeMode();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [gdprSheetOpen, setGdprSheetOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  const themeOptions: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: "AUTO", label: dict.theme.auto, icon: Monitor },
    { id: "LIGHT", label: dict.theme.light, icon: Sun },
    { id: "DARK", label: dict.theme.dark, icon: Moon },
  ];

  const goalOptions = [5, 10, 15, 20];

  function flashSaved() {
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1600);
  }

  async function handleThemeChange(nextMode: ThemeMode) {
    haptics.selection();
    setMode(nextMode); // Optimistic UI
    await onUpdatePrefs({ theme: nextMode });
    flashSaved();
  }

  async function handleGoalChange(goal: number) {
    haptics.selection();
    await onUpdatePrefs({ dailyGoalNew: goal });
    flashSaved();
  }

  async function handleReminderToggle() {
    haptics.selection();
    await onUpdatePrefs({ remindersEnabled: !user.remindersEnabled });
    flashSaved();
  }

  async function handleConfirmDelete() {
    setDeleting(true);
    await onDeleteAccount();
    setDeleting(false);
    setGdprSheetOpen(false);
  }

  return (
    <div className="space-y-4">
      <DevPersonaSwitcher currentRole={user.role} onSwitched={onPersonaSwitched} />

      <IosCard className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent)]/12 text-[var(--accent)]">
            <UserCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-base font-bold">
              {user.firstName} {user.lastName ?? ""}
            </p>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              ID: {user.telegramId} • {user.role}
            </p>
          </div>
        </div>
        {savedFlag ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-500">
            <Check className="h-3 w-3" aria-hidden="true" />
            {dict.common.saved}
          </span>
        ) : null}
      </IosCard>

      <IosCard className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            {dict.profile.levelLabel}
          </p>
          <p className="text-2xl font-extrabold" style={{ color: "var(--accent)" }}>
            {user.placementLevel ?? dict.profile.levelUnknown}
          </p>
        </div>
        <IosButton variant="secondary" onClick={onRetakePlacement}>
          {dict.profile.retakePlacement}
        </IosButton>
      </IosCard>

      <IosCard className="space-y-4">
        <div className="space-y-2">
          <p className="text-sm font-semibold">{dict.theme.label}</p>
          <div className="grid grid-cols-3 gap-2">
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const isSelected = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void handleThemeChange(opt.id)}
                  className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2 text-[11px] font-semibold transition active:scale-[0.98]"
                  style={{
                    backgroundColor: isSelected ? "var(--accent)" : "var(--bg-primary)",
                    borderColor: isSelected ? "transparent" : "var(--border-subtle)",
                    color: isSelected ? "var(--accent-foreground)" : "var(--text-primary)",
                  }}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
            {dict.theme.hint}
          </p>
        </div>

        <div className="space-y-2 border-t pt-3" style={{ borderColor: "var(--border-subtle)" }}>
          <p className="text-sm font-semibold">{dict.profile.dailyGoalLabel}</p>
          <div className="grid grid-cols-4 gap-2">
            {goalOptions.map((goal) => {
              const active = user.dailyGoalNew === goal;
              return (
                <button
                  key={goal}
                  type="button"
                  onClick={() => void handleGoalChange(goal)}
                  className="min-h-[44px] rounded-2xl border text-xs font-bold transition active:scale-[0.98]"
                  style={{
                    backgroundColor: active ? "var(--accent)" : "var(--bg-primary)",
                    borderColor: active ? "transparent" : "var(--border-subtle)",
                    color: active ? "var(--accent-foreground)" : "var(--text-primary)",
                  }}
                >
                  {goal}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="flex items-center justify-between gap-3 border-t pt-3"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">{dict.profile.remindersLabel}</p>
              <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                {dict.profile.remindersHint}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={user.remindersEnabled}
            aria-label={dict.profile.remindersLabel}
            onClick={() => void handleReminderToggle()}
            className="relative inline-flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors"
            style={{
              backgroundColor: user.remindersEnabled ? "var(--success)" : "var(--bg-grouped)",
            }}
          >
            <span
              className="inline-block h-6 w-6 rounded-full bg-white shadow transition-transform"
              style={{
                transform: user.remindersEnabled ? "translateX(24px)" : "translateX(0px)",
              }}
            />
          </button>
        </div>
      </IosCard>

      <div className="space-y-2">
        <IosButton variant="secondary" fullWidth onClick={() => setSheetOpen(true)}>
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {dict.profile.designSheetCta}
        </IosButton>

        {user.role === "ADMIN" || user.role === "SUPER_ADMIN" ? (
          <Link
            href="/admin"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-semibold"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            {dict.profile.adminPanelLink}
          </Link>
        ) : null}

        <IosButton variant="destructive" fullWidth onClick={() => setGdprSheetOpen(true)}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          {dict.gdpr.confirmButton}
        </IosButton>
      </div>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={dict.profile.designSheetTitle}
      >
        <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {dict.profile.designSheetDesc}
        </p>
        <div className="mt-4">
          <IosButton fullWidth onClick={() => setSheetOpen(false)}>
            {dict.common.close}
          </IosButton>
        </div>
      </BottomSheet>

      <BottomSheet
        open={gdprSheetOpen}
        onClose={() => setGdprSheetOpen(false)}
        title={dict.gdpr.title}
      >
        <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {dict.gdpr.confirmPrompt} {dict.gdpr.description}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <IosButton variant="secondary" onClick={() => setGdprSheetOpen(false)}>
            {dict.common.cancel}
          </IosButton>
          <IosButton
            variant="destructive"
            loading={deleting}
            onClick={() => void handleConfirmDelete()}
          >
            {dict.common.delete}
          </IosButton>
        </div>
      </BottomSheet>
    </div>
  );
}
