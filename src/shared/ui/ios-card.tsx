import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export interface IosCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padded?: boolean;
}

/**
 * iOS-styled surface card with 20px-24px radius, subtle hairline border, and soft elevation shadow.
 */
export function IosCard({ children, className, padded = true, style, ...rest }: IosCardProps) {
  return (
    <div
      className={cn("rounded-[22px] border transition-colors", padded && "p-4 sm:p-5", className)}
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
        boxShadow: "var(--shadow-ios)",
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
}
