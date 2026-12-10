import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export interface GlassHeaderProps {
  title: string;
  subtitle?: string;
  leftAction?: ReactNode;
  rightAction?: ReactNode;
  className?: string;
}

/**
 * Sticky iOS glassmorphism top bar respecting Telegram safe-area-inset-top.
 */
export function GlassHeader({
  title,
  subtitle,
  leftAction,
  rightAction,
  className,
}: GlassHeaderProps) {
  return (
    <header
      className={cn(
        "ios-glass safe-pt sticky top-0 z-30 border-b px-4 pb-3 transition-colors",
        className,
      )}
      style={{ borderColor: "var(--border-subtle)" }}
    >
      <div className="mx-auto flex max-w-md items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {leftAction}
          <div className="min-w-0">
            <h1 className="truncate text-[18px] font-bold tracking-tight">{title}</h1>
            {subtitle ? (
              <p className="truncate text-xs" style={{ color: "var(--text-secondary)" }}>
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
        {rightAction ? <div className="flex shrink-0 items-center gap-2">{rightAction}</div> : null}
      </div>
    </header>
  );
}
