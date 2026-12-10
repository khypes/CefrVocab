import Link from "next/link";
import { BookOpen, ShieldCheck } from "lucide-react";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-5 py-10">
      <div
        className="rounded-3xl border p-6 shadow-sm"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-500">
          CEFR B2 Vocabulary
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">B2 Words</h1>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          Spaced repetition (SM-2) va vizual eslab qolish (dual coding) orqali B2 so&apos;zlarini
          uzoq muddatli xotiraga o&apos;tkazish platformasi.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <Link
            href="/app"
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white transition active:scale-[0.98]"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <BookOpen className="h-4 w-4" />
            O&apos;quvchi ilovasini ochish (/app)
          </Link>

          <Link
            href="/admin"
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition active:scale-[0.98]"
            style={{
              backgroundColor: "var(--bg-primary)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <ShieldCheck className="h-4 w-4" />
            Admin panelga kirish (/admin)
          </Link>
        </div>
      </div>
    </main>
  );
}
