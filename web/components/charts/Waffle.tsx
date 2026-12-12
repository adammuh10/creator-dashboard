"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { useState } from "react";

/** 100 kotak = 100 orang. Lebih mudah dibayangkan daripada persen. */
export function Waffle({ parts, unit = "penonton", animKey = "" }: { parts: { label: string; pct: number; color: string }[]; unit?: string; animKey?: string }) {
  const reduce = useReducedMotionConfig();
  const [hov, setHov] = useState<number | null>(null);
  // Bagi 100 kotak dengan sisa terbesar supaya totalnya pas 100.
  const t = parts.reduce((a, b) => a + b.pct, 0) || 1;
  const raw = parts.map((p) => (p.pct / t) * 100);
  const n = raw.map(Math.floor);
  raw
    .map((r, i) => [r - Math.floor(r), i] as const)
    .sort((a, b) => b[0] - a[0])
    .slice(0, 100 - n.reduce((a, b) => a + b, 0))
    .forEach(([, i]) => n[i]++);
  const cells = n.flatMap((c, i) => Array.from({ length: c }, () => i));

  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <div className="grid min-w-[150px] max-w-[210px] flex-[1_1_180px] grid-cols-10 gap-[3px]" role="img" aria-label={parts.map((p, i) => `${n[i]} dari 100 ${unit} ${p.label}`).join(", ")}>
        {cells.map((g, i) => (
          <motion.span
            key={`${animKey}-${i}`}
            className="aspect-square rounded-[4px]"
            style={{ background: parts[g].color }}
            initial={reduce ? false : { opacity: 0, scale: 0.4 }}
            animate={{ opacity: hov === null || hov === g ? 1 : 0.18, scale: 1 }}
            transition={{ duration: 0.25, delay: reduce || hov !== null ? 0 : (i % 10) * 0.012 + Math.floor(i / 10) * 0.03 }}
          />
        ))}
      </div>
      <ul className="min-w-[160px] flex-1 space-y-1.5">
        {parts.map((p, i) => (
          <li key={p.label}>
            <button
              className={`flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors ${hov === i ? "bg-accent-soft" : "hover:bg-accent-soft"}`}
              onMouseEnter={() => setHov(i)}
              onMouseLeave={() => setHov(null)}
              onFocus={() => setHov(i)}
              onBlur={() => setHov(null)}
              onClick={() => setHov(hov === i ? null : i)}
            >
              <span className="h-3.5 w-3.5 shrink-0 rounded-[4px]" style={{ background: p.color }} />
              <span className="flex-1 text-[13px]">{p.label}</span>
              <span className="text-right">
                <span className="tnum block text-[18px] font-bold leading-none">{n[i]}</span>
                <span className="text-[11px] text-ink-2">dari 100</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
