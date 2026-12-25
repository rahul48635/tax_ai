"use client";
import { MotionConfig } from "motion/react";

/** Follows the device's own setting for reduced motion, everywhere. */
export const LessMotion = ({ children }: { children: React.ReactNode }) => <MotionConfig reducedMotion="user">{children}</MotionConfig>;
