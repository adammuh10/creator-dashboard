"use client";
import { motion, useReducedMotion } from "motion/react";

/** Maskot kucing garis gamagerplis. `alive` = berkedip dan telinga bergerak. */
export function Cat({ className = "h-7 w-8", alive = false, stroke = "currentColor" }: { className?: string; alive?: boolean; stroke?: string }) {
  const reduce = useReducedMotion();
  const live = alive && !reduce;
  return (
    <svg viewBox="0 0 64 44" fill="none" stroke={stroke} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <motion.path
        d="M6 42C4 30 6 20 10 12L12 3L24 12C29 10.5 35 10.5 40 12L52 3L54 12C58 20 60 30 58 42"
        animate={live ? { d: ["M6 42C4 30 6 20 10 12L12 3L24 12C29 10.5 35 10.5 40 12L52 3L54 12C58 20 60 30 58 42", "M6 42C4 30 6 20 10 12L13 5L24 12C29 10.5 35 10.5 40 12L52 3L54 12C58 20 60 30 58 42", "M6 42C4 30 6 20 10 12L12 3L24 12C29 10.5 35 10.5 40 12L52 3L54 12C58 20 60 30 58 42"] } : undefined}
        transition={live ? { duration: 0.5, repeat: Infinity, repeatDelay: 4.2 } : undefined}
      />
      <motion.g
        style={{ originY: "26px" }}
        animate={live ? { scaleY: [1, 1, 0.1, 1, 1] } : undefined}
        transition={live ? { duration: 3.6, times: [0, 0.9, 0.93, 0.96, 1], repeat: Infinity } : undefined}
      >
        <circle cx="23" cy="26" r="2.4" fill={stroke} stroke="none" />
        <circle cx="41" cy="26" r="2.4" fill={stroke} stroke="none" />
      </motion.g>
      <path d="M26 33c1.5 2.5 4.5 2.5 6 0c1.5 2.5 4.5 2.5 6 0" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-on-accent">
        <Cat className="h-5 w-6" />
      </span>
      <span className="leading-none">
        <span className="font-display block text-[16px] font-bold">Creator Dashboard</span>
        {!compact && <span className="mt-0.5 block text-[11px] text-ink-2">by gamagerplis</span>}
      </span>
    </span>
  );
}
