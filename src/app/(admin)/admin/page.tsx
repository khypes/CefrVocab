"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldAlert, ShieldCheck, UserPlus } from "lucide-react";
import { apiFetch } from "@/features/auth/client-auth";
import { DevPersonaSwitcher } from "@/features/auth/dev-switcher";
import { uz } from "@/shared/i18n/uz";

interface StaffMember {
  id: string;
  telegramId: string;
  username: string | null;
  firstName: string;
  lastName: string | null;
  role: "ADMIN" | "SUPER_ADMIN";
}

interface CurrentUser {
  role: "STUDENT" | "ADMIN" | "SUPER_ADMIN";
  firstName: string;
}

export default function AdminShellPage() {
  const [me, setMe] = useState<CurrentUser | null>(null);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [targetTgId, setTargetTgId] = useState("");
  const [targetRole, setTargetRole] = useState<"ADMIN" | "STUDENT">("ADMIN");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const reloadData = useCallback(() => {
    setLoading(true);
    setError(null);
    setActionMsg(null);
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function fetchAdminData() {
      const [meRes, staffRes] = await Promise.all([
        apiFetch<CurrentUser>("/api/app/me"),
        apiFetch<{ staff: StaffMember[] }>("/api/admin/roles"),
      ]);
      if (cancelled) return;

      if (meRes.ok) {
        setMe(meRes.data);
      } else {
        setMe(null);
      }

      if (staffRes.ok) {
        setStaff(staffRes.data.staff);
        setError(null);
      } else {
        setStaff([]);
        setError(staffRes.error.message);
      }
      setLoading(false);
    }
    void fetchAdminData();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  async function handleRoleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setActionMsg(null);
    const res = await apiFetch<{ telegramId: string; role: string }>("/api/admin/roles", {
      method: "PATCH",
      body: JSON.stringify({ telegramId: targetTgId.trim(), role: targetRole }),
    });

    if (res.ok) {
      setActionMsg(`TG ID ${res.data.telegramId} roli ${res.data.role} ga yangilandi.`);
      setTargetTgId("");
      reloadData();
    } else {
      setActionMsg(res.error.message);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/app"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl border"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold">Admin Panel</h1>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Rollar va ruxsatlar tekshiruvi (DB-verified)
            </p>
          </div>
        </div>
      </header>

      <DevPersonaSwitcher currentRole={me?.role} onSwitched={reloadData} />

      {loading ? (
        <div
          className="space-y-3 rounded-3xl border p-5"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <div className="h-5 w-1/3 animate-pulse rounded-lg bg-neutral-400/25" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-neutral-400/20" />
        </div>
      ) : error ? (
        <div
          className="flex items-start gap-3 rounded-3xl border p-5"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
          <div>
            <p className="text-sm font-semibold">Kirish cheklangan</p>
            <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
              {error}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <section
            className="rounded-3xl border p-5"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-blue-500" />
              <h2 className="text-sm font-semibold">Adminlar ro&apos;yxati</h2>
            </div>

            {staff.length === 0 ? (
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                {uz.common.emptyTitle}
              </p>
            ) : (
              <ul className="space-y-2">
                {staff.map((member) => (
                  <li
                    key={member.id}
                    className="flex items-center justify-between rounded-2xl p-3 text-xs"
                    style={{ backgroundColor: "var(--bg-primary)" }}
                  >
                    <div>
                      <p className="font-semibold">
                        {member.firstName} {member.lastName ?? ""}
                      </p>
                      <p style={{ color: "var(--text-secondary)" }}>
                        ID: {member.telegramId} {member.username ? `(@${member.username})` : ""}
                      </p>
                    </div>
                    <span className="rounded-full bg-blue-500/15 px-2.5 py-1 font-semibold text-blue-500">
                      {member.role}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {me?.role === "SUPER_ADMIN" ? (
            <section
              className="rounded-3xl border p-5"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            >
              <div className="mb-3 flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-emerald-500" />
                <h2 className="text-sm font-semibold">Rol boshqaruvi (Super Admin)</h2>
              </div>
              <form onSubmit={handleRoleSubmit} className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  required
                  placeholder="Telegram ID (masalan: 100000003)"
                  value={targetTgId}
                  onChange={(e) => setTargetTgId(e.target.value)}
                  className="min-h-[44px] flex-1 rounded-2xl border px-3 text-sm"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value as "ADMIN" | "STUDENT")}
                  className="min-h-[44px] rounded-2xl border px-3 text-sm"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <option value="ADMIN">ADMIN berish</option>
                  <option value="STUDENT">STUDENT ga tushirish</option>
                </select>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-2xl px-4 text-sm font-semibold text-white"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {uz.common.save}
                </button>
              </form>
              {actionMsg ? (
                <p className="mt-2 text-xs font-medium text-blue-500">{actionMsg}</p>
              ) : null}
            </section>
          ) : null}
        </div>
      )}
    </main>
  );
}
