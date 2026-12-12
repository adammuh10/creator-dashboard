"use client";
import { motion, useReducedMotionConfig } from "motion/react";

/** Setengah lingkaran untuk satu proporsi (0..1). */
export function Gauge({ value, label, sub, color = "var(--c1)", animKey = "" }: { value: number; label: string; sub?: string; color?: string; animKey?: string }) {
  const reduce = useReducedMotionConfig();
  const v = Math.max(0, Math.min(1, value));
  const arc = "M 14 70 A 56 56 0 0 1 126 70";
  return (
    <div className="flex flex-col items-center text-center">
      <svg viewBox="0 0 140 78" className="w-full max-w-[200px]" role="img" aria-label={`${label}: ${Math.round(v * 100)}%`}>
        <path d={arc} fill="none" stroke="var(--hl-soft)" strokeWidth={14} strokeLinecap="round" />
        <motion.path
          key={animKey}
          d={arc}
          fill="none"
          stroke={color}
          strokeWidth={14}
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: Math.max(0.001, v) }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
        <text x={70} y={64} textAnchor="middle" fontSize={24} fontWeight={800} fill="var(--ink)" className="tnum">
          {Math.round(v * 100)}%
        </text>
      </svg>
      <p className="mt-1 text-[13px] font-semibold">{label}</p>
      {sub && <p className="text-[12px] text-ink-2">{sub}</p>}
    </div>
  );
}
