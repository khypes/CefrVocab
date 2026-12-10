"use client";

import { useEffect } from "react";
import {
  backButton,
  hapticFeedback,
  init,
  isTMA,
  mainButton,
  miniApp,
  retrieveRawInitData,
  viewport,
} from "@telegram-apps/sdk";

let sdkInitialized = false;

/**
 * Safely initializes @telegram-apps/sdk once when running inside Telegram Mini App.
 * No-ops gracefully in regular browsers and SSR.
 */
export function initTelegramSdk(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  let runningInTelegram = false;
  try {
    runningInTelegram = isTMA();
  } catch {
    runningInTelegram = false;
  }

  if (!runningInTelegram) {
    return false;
  }

  if (!sdkInitialized) {
    try {
      init();
      miniApp.mountSync.ifAvailable();
      miniApp.ready.ifAvailable();
      backButton.mount.ifAvailable();
      mainButton.mount.ifAvailable();
      const viewportMount = viewport.mount.ifAvailable();
      if (viewportMount[0]) {
        void viewportMount[1].then(() => {
          viewport.expand.ifAvailable();
          viewport.bindCssVars.ifAvailable();
        });
      }
      sdkInitialized = true;
    } catch {
      return false;
    }
  }

  return true;
}

/**
 * Retrieves raw Telegram initData via @telegram-apps/sdk with window fallback.
 */
export function getSdkInitData(): string {
  if (typeof window === "undefined") {
    return "";
  }
  try {
    const raw = retrieveRawInitData();
    if (raw) {
      return raw;
    }
  } catch {
    // Fallback to global Telegram object when outside full launch params
  }
  const win = window as Window & { Telegram?: { WebApp?: { initData?: string } } };
  return win.Telegram?.WebApp?.initData ?? "";
}

/**
 * Returns Telegram's current dark-mode flag if available, otherwise null.
 */
export function getTelegramIsDark(): boolean | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    if (initTelegramSdk() && miniApp.isMounted()) {
      return miniApp.isDark();
    }
  } catch {
    // Ignore outside Telegram
  }
  return null;
}

/**
 * Syncs Telegram Mini App header/background colors with the resolved iOS theme.
 */
export function syncTelegramChromeColors(isDark: boolean): void {
  try {
    if (!initTelegramSdk()) return;
    const bg = isDark ? "#1c1c1e" : "#f2f2f7";
    miniApp.setHeaderColor.ifAvailable(bg);
    miniApp.setBackgroundColor.ifAvailable(bg);
  } catch {
    // Ignore outside Telegram
  }
}

export const haptics = {
  impact(style: "light" | "medium" | "heavy" | "rigid" | "soft" = "light"): void {
    try {
      hapticFeedback.impactOccurred.ifAvailable(style);
    } catch {
      // No-op in desktop browsers
    }
  },
  notification(type: "success" | "warning" | "error"): void {
    try {
      hapticFeedback.notificationOccurred.ifAvailable(type);
    } catch {
      // No-op in desktop browsers
    }
  },
  selection(): void {
    try {
      hapticFeedback.selectionChanged.ifAvailable();
    } catch {
      // No-op in desktop browsers
    }
  },
};

/**
 * Declaratively controls Telegram native BackButton visibility and click callback.
 */
export function useTelegramBackButton(visible: boolean, onBack?: () => void): void {
  useEffect(() => {
    if (!initTelegramSdk()) return;
    if (!visible || !onBack) {
      backButton.hide.ifAvailable();
      return;
    }
    backButton.show.ifAvailable();
    const offRes = backButton.onClick.ifAvailable(onBack);
    return () => {
      if (offRes[0]) offRes[1]();
      backButton.hide.ifAvailable();
    };
  }, [visible, onBack]);
}

export interface MainButtonConfig {
  visible: boolean;
  text: string;
  loading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

/**
 * Declaratively controls Telegram native MainButton state and click handler.
 */
export function useTelegramMainButton(config: MainButtonConfig): void {
  useEffect(() => {
    if (!initTelegramSdk()) return;

    mainButton.setParams.ifAvailable({
      isVisible: config.visible,
      text: config.text,
      isLoaderVisible: Boolean(config.loading),
      isEnabled: !config.disabled && !config.loading,
    });

    if (!config.visible || !config.onClick) {
      return;
    }

    const offRes = mainButton.onClick.ifAvailable(config.onClick);
    return () => {
      if (offRes[0]) offRes[1]();
    };
  }, [config.visible, config.text, config.loading, config.disabled, config.onClick]);
}
