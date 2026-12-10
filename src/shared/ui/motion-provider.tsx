"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";

/**
 * Respects user/OS `prefers-reduced-motion` across all Framer Motion animations.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
