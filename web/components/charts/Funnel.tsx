"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { compact, pct } from "@/lib/format";

/**
 * Corong: tiap langkah menampilkan jumlahnya dan berapa persen dari langkah
 * sebelumnya. Lebar batang = persen dari langkah sebelumnya (bukan skala absolut).
 */
export function Funnel({ steps, animKey = "" }: { steps: { label: string; value: number; hint: string }[]; animKey?: string }) {
  const reduce = useReducedMotionConfig();
  return (
    <ol className="space-y-2.5">
      {steps.map((s, i) => {
        const rate = i === 0 ? 1 : s.value / Math.max(1, steps[i - 1].value);
        return (
          <li key={s.label}>
            <div className="mb-1 flex items-baseline justify-between gap-2 text-[12.5px]">
              <span className="font-medium">
                {s.label} <span className="text-ink-2">· {s.hint}</span>
              </span>
              <span className="tnum font-semibold">{compact(s.value)}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-7 flex-1 overflow-hidden rounded-lg bg-line/45">
                <motion.div
                  key={animKey}
                  className="h-full rounded-lg"
                  style={{ background: `color-mix(in oklab, var(--seq) ${100 - i * 18}%, var(--card))` }}
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: `${Math.max(rate * 100, 1.5)}%` }}
                  transition={{ type: "spring", stiffness: 90, damping: 18, delay: i * 0.15 }}
                />
              </div>
              <span className="tnum w-12 text-right text-[12px] font-semibold">{i ? pct(rate, rate < 0.1 ? 1 : 0) : "100%"}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
