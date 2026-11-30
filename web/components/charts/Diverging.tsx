"use client";
import { motion, useReducedMotion } from "motion/react";

/** Batang menyimpang dari garis tengah: di atas rata-rata (aksen) vs di bawah (hitam). */
export function Diverging({ items, format, animKey = "" }: { items: { label: string; sub: string; value: number }[]; format: (v: number) => string; animKey?: string }) {
  const reduce = useReducedMotion();
  const max = Math.max(...items.map((i) => Math.abs(i.value)), 0.01);
  return (
    <ul className="space-y-1">
      {items.map((it, i) => {
        const w = (Math.abs(it.value) / max) * 50;
        const up = it.value >= 0;
        return (
          <li key={it.label + i} className="grid grid-cols-[minmax(92px,36%)_1fr] items-center gap-3 rounded-lg px-1 py-1 hover:bg-line/40">
            <span className="min-w-0">
              <span className="block truncate text-[12.5px] font-medium">{it.label}</span>
              <span className="block truncate text-[11px] text-ink-2">{it.sub}</span>
            </span>
            <span className="relative h-6">
              <span className="absolute inset-y-0 left-1/2 w-px bg-axis" style={{ background: "var(--axis)" }} />
              <motion.span
                key={animKey}
                className="absolute top-1 h-4 rounded-[4px]"
                style={{ background: up ? "var(--d-blue)" : "var(--d-ink)", [up ? "left" : "right"]: "50%" }}
                initial={reduce ? false : { width: 0 }}
                animate={{ width: `${w}%` }}
                transition={{ type: "spring", stiffness: 110, damping: 18, delay: i * 0.04 }}
              />
              <span className="tnum absolute top-1 text-[11px] font-semibold" style={up ? { left: `calc(50% + ${w}% + 4px)` } : { right: `calc(50% + ${w}% + 4px)` }}>
                {format(it.value)}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
