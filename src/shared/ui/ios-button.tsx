"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export type IosButtonVariant = "primary" | "secondary" | "ghost" | "destructive";

export interface IosButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: IosButtonVariant;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<IosButtonVariant, string> = {
  primary:
    "bg-[var(--accent)] text-[var(--accent-foreground)] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_16px_color-mix(in_srgb,var(--accent)_32%,transparent)]",
  secondary: "liquid-glass liquid-glass-interactive text-[var(--text-primary)]",
  ghost: "bg-transparent text-[var(--accent)] hover:bg-black/5 dark:hover:bg-white/5",
  destructive: "bg-[var(--danger)]/12 text-[var(--danger)]",
};

/**
 * Accessible iOS button enforcing >= 44px touch target height and subtle press scale.
 */
export function IosButton({
  variant = "primary",
  loading = false,
  fullWidth = false,
  disabled,
  className,
  children,
  ...rest
}: IosButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type="button"
      disabled={isDisabled}
      className={cn(
        "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-transform active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
        VARIANT_CLASSES[variant],
        fullWidth && "w-full",
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
