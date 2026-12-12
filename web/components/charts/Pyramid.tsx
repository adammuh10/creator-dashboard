"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { pctSmart } from "@/lib/format";

/** Piramida umur × gender: perempuan ke kiri, laki-laki ke kanan. */
export function Pyramid({ rows, animKey = "" }: { rows: { label: string; f: number; m: number }[]; animKey?: string }) {
  const reduce = useReducedMotionConfig();
  const max = Math.max(...rows.flatMap((r) => [r.f, r.m]), 0.01);
  return (
    <div>
      <div className="mb-2 flex justify-between text-[12px]">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--d-blue)]" />Perempuan</span>
        <span className="flex items-center gap-1.5">Laki-laki<span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: "var(--d-ink)" }} /></span>
      </div>
      <ul className="space-y-1.5">
        {rows.map((r, i) => (
          <li key={r.label} className="grid grid-cols-[1fr_44px_1fr] items-center gap-2">
            <span className="relative flex h-5 justify-end">
              <span className="tnum absolute left-0 top-0.5 text-[11px] font-semibold">{pctSmart(r.f)}</span>
              <motion.span key={animKey} className="h-full rounded-[4px] bg-[var(--d-blue)]" initial={reduce ? false : { width: 0 }} animate={{ width: `${(r.f / max) * 78}%` }} transition={{ type: "spring", stiffness: 110, damping: 18, delay: i * 0.05 }} />
            </span>
            <span className="text-center text-[11.5px] text-ink-2">{r.label}</span>
            <span className="relative flex h-5">
              <motion.span key={animKey} className="h-full rounded-[4px]" style={{ background: "var(--d-ink)" }} initial={reduce ? false : { width: 0 }} animate={{ width: `${(r.m / max) * 78}%` }} transition={{ type: "spring", stiffness: 110, damping: 18, delay: i * 0.05 }} />
              <span className="tnum absolute right-0 top-0.5 text-[11px] font-semibold">{pctSmart(r.m)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
