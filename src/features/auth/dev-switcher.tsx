"use client";

import { useState } from "react";
import { apiFetch } from "./client-auth";
import { uz } from "@/shared/i18n/uz";

type Persona = "student" | "admin" | "super_admin";

interface DevPersonaSwitcherProps {
  currentRole?: string;
  onSwitched: () => void;
}

/**
 * Local development role switcher for testing STUDENT, ADMIN, and SUPER_ADMIN flows
 * without Telegram Desktop. Hidden automatically in production builds.
 */
export function DevPersonaSwitcher({ currentRole, onSwitched }: DevPersonaSwitcherProps) {
  const [switching, setSwitching] = useState<Persona | null>(null);

  if (process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS !== "true") {
    return null;
  }

  async function handleSwitch(persona: Persona) {
    setSwitching(persona);
    await apiFetch<{ persona: Persona }>("/api/dev/persona", {
      method: "POST",
      body: JSON.stringify({ persona }),
    });
    setSwitching(null);
    onSwitched();
  }

  const options: { id: Persona; label: string; roleMatch: string }[] = [
    { id: "student", label: "Student", roleMatch: "STUDENT" },
    { id: "admin", label: "Admin", roleMatch: "ADMIN" },
    { id: "super_admin", label: "Super Admin", roleMatch: "SUPER_ADMIN" },
  ];

  return (
    <div
      className="rounded-2xl border p-3 text-xs"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="font-semibold" style={{ color: "var(--text-secondary)" }}>
          {uz.auth.devModeBanner}
        </span>
        {currentRole ? (
          <span className="rounded-full bg-blue-500/15 px-2 py-0.5 font-medium text-blue-500">
            {currentRole}
          </span>
        ) : null}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {options.map((opt) => {
          const isActive = currentRole === opt.roleMatch;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={switching !== null}
              onClick={() => handleSwitch(opt.id)}
              className="min-h-[44px] rounded-xl px-2 py-2 font-medium transition active:scale-[0.98]"
              style={{
                backgroundColor: isActive ? "var(--accent)" : "var(--bg-primary)",
                color: isActive ? "#ffffff" : "var(--text-primary)",
              }}
            >
              {switching === opt.id ? "..." : opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
