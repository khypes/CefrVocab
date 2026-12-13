"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/features/auth/client-auth";
import { PlacementTest } from "@/features/placement/components/placement-test";
import { HomeTab } from "@/features/miniapp/tabs/home-tab";
import { ProfileTab, type ProfileUser } from "@/features/miniapp/tabs/profile-tab";
import { StatsTab } from "@/features/miniapp/tabs/stats-tab";
import { StudyTab } from "@/features/miniapp/tabs/study-tab";
import { getDictionary } from "@/shared/i18n";
import { haptics, useTelegramBackButton } from "@/shared/lib/telegram-bridge";
import { type AppTabId, BottomTabBar } from "@/shared/ui/bottom-tab-bar";
import { GlassHeader } from "@/shared/ui/glass-header";
import { IosCard } from "@/shared/ui/ios-card";
import { ScreenSkeleton } from "@/shared/ui/skeleton";
import { ErrorState } from "@/shared/ui/state-views";
import { type ThemeMode, useThemeMode } from "@/shared/ui/theme-provider";

interface UserProfileResponse extends ProfileUser {
  locale: string;
  streakCurrent: number;
  streakLongest: number;
}

export default function StudentAppPage() {
  const [activeTab, setActiveTab] = useState<AppTabId>("home");
  const [user, setUser] = useState<UserProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletedMsg, setDeletedMsg] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [retakingPlacement, setRetakingPlacement] = useState(false);
  const { setMode } = useThemeMode();

  const dict = getDictionary(user?.locale);

  const reloadProfile = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshTick((tick) => tick + 1);
  }, []);

  // "O'rganish" tabi sessiya ichida Orqaga tugmasini o'zi qayta ishlashi uchun.
  const studyBackHandlerRef = useRef<(() => boolean) | null>(null);
  const registerStudyBackHandler = useCallback((handler: (() => boolean) | null) => {
    studyBackHandlerRef.current = handler;
  }, []);

  const handleBackToHome = useCallback(() => {
    if (studyBackHandlerRef.current?.()) return;
    setActiveTab("home");
  }, []);

  // Sessiyadan keyin streak yangilansin, lekin ekran skeleton'ga almashmasin.
  const refreshProfileSilently = useCallback(async () => {
    const res = await apiFetch<UserProfileResponse>("/api/app/me");
    if (res.ok) {
      setUser(res.data);
    }
  }, []);

  const needsPlacement = user !== null && (user.placementLevel === null || retakingPlacement);

  const handlePlacementCompleted = useCallback(() => {
    setRetakingPlacement(false);
    setActiveTab("study");
    void refreshProfileSilently();
  }, [refreshProfileSilently]);

  useTelegramBackButton(activeTab !== "home" && !needsPlacement, handleBackToHome);

  useEffect(() => {
    let cancelled = false;
    async function fetchProfile() {
      const res = await apiFetch<UserProfileResponse>("/api/app/me");
      if (cancelled) return;
      if (res.ok) {
        setUser(res.data);
        setMode(res.data.theme);
        setError(null);
      } else {
        setUser(null);
        setError(res.error.message);
      }
      setLoading(false);
    }
    void fetchProfile();
    return () => {
      cancelled = true;
    };
  }, [refreshTick, setMode]);

  async function handleUpdatePrefs(
    patch: Partial<{ theme: ThemeMode; dailyGoalNew: number; remindersEnabled: boolean }>,
  ) {
    if (!user) return;
    const previous = user;
    setUser({ ...user, ...patch }); // Optimistic update

    const res = await apiFetch<UserProfileResponse>("/api/app/me", {
      method: "PATCH",
      body: JSON.stringify(patch),
    });

    if (res.ok) {
      setUser(res.data);
      haptics.notification("success");
    } else {
      setUser(previous);
      setError(res.error.message);
      haptics.notification("error");
    }
  }

  async function handleDeleteAccount() {
    const res = await apiFetch<{ deleted: boolean; message: string }>("/api/app/gdpr", {
      method: "DELETE",
    });
    if (res.ok) {
      setDeletedMsg(res.data.message);
      setUser(null);
      haptics.notification("success");
    } else {
      setError(res.error.message);
      haptics.notification("error");
    }
  }

  const headerTitle = needsPlacement
    ? dict.placement.introTitle
    : activeTab === "home"
      ? dict.appName
      : activeTab === "study"
        ? dict.study.title
        : activeTab === "stats"
          ? dict.stats.title
          : dict.profile.title;

  const headerSubtitle = needsPlacement
    ? undefined
    : activeTab === "home"
      ? dict.tagline
      : activeTab === "study"
        ? dict.study.subtitle
        : activeTab === "stats"
          ? dict.stats.subtitle
          : user?.username
            ? `@${user.username}`
            : undefined;

  return (
    <div className="min-h-screen pb-32">
      <GlassHeader title={headerTitle} subtitle={headerSubtitle} />

      <main className="mx-auto max-w-md px-4 pt-4">
        {loading ? (
          <ScreenSkeleton />
        ) : deletedMsg ? (
          <IosCard>
            <p className="text-sm font-semibold text-emerald-500">{deletedMsg}</p>
          </IosCard>
        ) : error ? (
          <ErrorState
            title={dict.common.errorTitle}
            message={error}
            retryLabel={dict.common.retry}
            onRetry={reloadProfile}
          />
        ) : needsPlacement ? (
          <PlacementTest dict={dict} onCompleted={handlePlacementCompleted} />
        ) : user ? (
          <>
            {activeTab === "home" ? (
              <HomeTab
                dict={dict}
                firstName={user.firstName}
                dailyGoalNew={user.dailyGoalNew}
                streakCurrent={user.streakCurrent}
                onStartStudy={() => setActiveTab("study")}
              />
            ) : null}

            {activeTab === "study" ? (
              <StudyTab
                dict={dict}
                registerBackHandler={registerStudyBackHandler}
                onSessionFinished={() => void refreshProfileSilently()}
              />
            ) : null}

            {activeTab === "stats" ? (
              <StatsTab
                dict={dict}
                streakCurrent={user.streakCurrent}
                streakLongest={user.streakLongest}
                dailyGoalNew={user.dailyGoalNew}
              />
            ) : null}

            {activeTab === "profile" ? (
              <ProfileTab
                dict={dict}
                user={user}
                onUpdatePrefs={handleUpdatePrefs}
                onDeleteAccount={handleDeleteAccount}
                onPersonaSwitched={reloadProfile}
                onRetakePlacement={() => setRetakingPlacement(true)}
              />
            ) : null}
          </>
        ) : null}
      </main>

      {needsPlacement ? null : (
        <BottomTabBar activeTab={activeTab} onChange={setActiveTab} labels={dict.tabs} />
      )}
    </div>
  );
}
