"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { useId } from "react";

export function Sparkline({ values, color = "var(--accent)", height = 32, animKey = "", className = "h-8" }: { values: number[]; color?: string; height?: number; animKey?: string; className?: string }) {
  const reduce = useReducedMotionConfig();
  const w = 100;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const d = values
    .map((v, i) => `${i ? "L" : "M"}${((i / Math.max(1, values.length - 1)) * w).toFixed(2)},${(height - 2 - ((v - min) / (max - min || 1)) * (height - 4)).toFixed(2)}`)
    .join("");
  const id = `sp${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className={`block w-full ${className}`} aria-hidden>
      {/* digambar dari kiri ke kanan lewat clip; animasi pathLength membuat garis putus-putus saat grafik direntang */}
      <clipPath id={id}>
        <motion.rect key={animKey} x={0} y={-4} height={height + 8} initial={reduce ? false : { width: 0 }} animate={{ width: w }} transition={{ duration: 1, ease: [0.65, 0, 0.35, 1] }} />
      </clipPath>
      <path d={d} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" clipPath={`url(#${id})`} />
    </svg>
  );
}
