"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getTelegramIsDark, initTelegramSdk, syncTelegramChromeColors } from "@/shared/lib/telegram-bridge";

export type ThemeMode = "AUTO" | "LIGHT" | "DARK";

interface ThemeContextValue {
  mode: ThemeMode;
  resolvedDark: boolean;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = "b2words_theme_mode";

function computeResolvedDark(mode: ThemeMode): boolean {
  if (mode === "DARK") return true;
  if (mode === "LIGHT") return false;
  const tgDark = getTelegramIsDark();
  if (tgDark !== null) return tgDark;
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  return false;
}

export function ThemeProvider({
  initialMode = "AUTO",
  children,
}: {
  initialMode?: ThemeMode;
  children: ReactNode;
}) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "AUTO" || saved === "LIGHT" || saved === "DARK") {
        return saved;
      }
    }
    return initialMode;
  });

  const [systemDark, setSystemDark] = useState<boolean>(() => computeResolvedDark("AUTO"));

  useEffect(() => {
    initTelegramSdk();
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(computeResolvedDark("AUTO"));
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const resolvedDark = mode === "DARK" ? true : mode === "LIGHT" ? false : systemDark;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolvedDark);
    syncTelegramChromeColors(resolvedDark);
  }, [resolvedDark]);

  const setMode = useCallback((nextMode: ThemeMode) => {
    setModeState(nextMode);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, nextMode);
    }
  }, []);

  const value = useMemo(
    () => ({ mode, resolvedDark, setMode }),
    [mode, resolvedDark, setMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeMode(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useThemeMode must be used inside ThemeProvider");
  }
  return ctx;
}
