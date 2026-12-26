"use client";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/** Wraps the few components that use Motion. It stays out of the root layout so that other pages do not download it. */
export function MotionProvider({ children }: { children: ReactNode }) {
  // "user" disables transform animations for people who ask for reduced motion.
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
