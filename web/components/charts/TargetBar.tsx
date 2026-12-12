"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { Icon } from "../ui/Icon";

export interface Sasaran {
  label: string;
  /** angka yang dicapai (boleh minus, mis. followers berkurang) */
  value: number;
  target: number;
  /** teks angka tercapai, mis. "12,3 rb" atau "belum ada" */
  nilai: string;
  /** teks target, mis. "15 rb" */
  sasaran: string;
  /** teks sisa yang belum tercapai, mis. "3,5 rb" */
  sisa: string;
  color: string;
  kosong?: boolean;
}

/** Progres target: satu baris per target, persen besar di kanan, bar tebal, lalu sisa yang perlu dikejar. */
export function TargetBar({ goals, animKey = "" }: { goals: Sasaran[]; animKey?: string }) {
  const reduce = useReducedMotionConfig();
  return (
    <ul className="space-y-4">
      {goals.map((g, i) => {
        const p = Math.max(0, g.value / Math.max(1, g.target));
        const lebar = Math.min(1, p);
        const capai = !g.kosong && p >= 1;
        return (
          <li key={g.label}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[13px] font-semibold">{g.label}</span>
              <span className={`font-display tnum text-[20px] font-bold leading-none ${g.kosong ? "text-ink-2" : ""}`}>{g.kosong ? "–" : `${Math.round(p * 100)}%`}</span>
            </div>
            <div className="relative mt-1.5 h-2.5 overflow-hidden rounded-full bg-line/70" role="img" aria-label={`${g.label}: ${g.nilai} dari ${g.sasaran}`}>
              <motion.div
                key={animKey}
                className="h-full rounded-full"
                style={{ background: g.color }}
                initial={reduce ? false : { width: 0 }}
                animate={{ width: `${lebar * 100}%` }}
                transition={{ duration: 0.9, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-[12px] text-ink-2">
              <span className="tnum">
                <b className="text-ink">{g.nilai}</b> dari {g.sasaran}
              </span>
              {g.kosong ? null : capai ? (
                <span className="inline-flex items-center gap-1 font-semibold text-ink">
                  <Icon name="check" className="h-3.5 w-3.5" /> tercapai
                </span>
              ) : (
                <span className="tnum">kurang {g.sisa}</span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
