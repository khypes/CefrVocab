"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { BarChart3, BookOpen, Home, User } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { haptics } from "@/shared/lib/telegram-bridge";

export type AppTabId = "home" | "study" | "stats" | "profile";

export interface TabItem {
  id: AppTabId;
  label: string;
  icon: ReactNode;
}

interface BottomTabBarProps {
  activeTab: AppTabId;
  onChange: (tab: AppTabId) => void;
  labels: {
    home: string;
    study: string;
    stats: string;
    profile: string;
  };
}

/**
 * Floating iOS 26 Liquid Glass tab capsule with >= 44px touch targets and haptic selection.
 */
export function BottomTabBar({ activeTab, onChange, labels }: BottomTabBarProps) {
  const items: TabItem[] = [
    { id: "home", label: labels.home, icon: <Home className="h-5 w-5" aria-hidden="true" /> },
    { id: "study", label: labels.study, icon: <BookOpen className="h-5 w-5" aria-hidden="true" /> },
    {
      id: "stats",
      label: labels.stats,
      icon: <BarChart3 className="h-5 w-5" aria-hidden="true" />,
    },
    { id: "profile", label: labels.profile, icon: <User className="h-5 w-5" aria-hidden="true" /> },
  ];

  return (
    <nav
      aria-label="Asosiy navigatsiya"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4"
      style={{ paddingBottom: "max(12px, var(--tg-safe-bottom))" }}
    >
      <div className="liquid-glass liquid-glass-pill pointer-events-auto mx-auto grid max-w-md grid-cols-4 gap-1 p-1.5">
        {items.map((item) => {
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => {
                if (item.id !== activeTab) {
                  haptics.selection();
                  onChange(item.id);
                }
              }}
              className={cn(
                "relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-[11px] font-semibold transition-colors",
              )}
              style={{
                color: isActive ? "var(--accent)" : "var(--text-secondary)",
              }}
            >
              {isActive ? (
                <motion.span
                  layoutId="ios-tab-indicator"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[var(--accent)]/14"
                  style={{
                    boxShadow:
                      "inset 0 1px 0 var(--glass-highlight), 0 1px 6px color-mix(in srgb, var(--accent) 24%, transparent)",
                  }}
                />
              ) : null}
              <span className="relative z-10">{item.icon}</span>
              <span className="relative z-10 truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
