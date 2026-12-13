import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export interface IosCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padded?: boolean;
}

/**
 * iOS 26 surface card: 26px continuous-feel radius, glass hairline edge with a specular top highlight.
 */
export function IosCard({ children, className, padded = true, style, ...rest }: IosCardProps) {
  return (
    <div
      className={cn("rounded-[26px] border transition-colors", padded && "p-4 sm:p-5", className)}
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--glass-edge)",
        boxShadow: "inset 0 1px 0 var(--glass-highlight), var(--shadow-ios)",
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
}
