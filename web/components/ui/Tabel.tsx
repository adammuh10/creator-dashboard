"use client";
import type { ReactNode } from "react";

/** Angka + bar tipis di bawahnya, panjang bar sebanding dengan nilai terbesar di kolom. */
export function NumBar({ v, max, children, warna = "var(--c1)", puncak, lebar = 56 }: { v: number; max: number; children: ReactNode; warna?: string; puncak?: boolean; lebar?: number }) {
  const w = max > 0 ? Math.max(0, Math.min(1, v / max)) : 0;
  return (
    <span className="inline-flex flex-col items-end gap-1" style={{ minWidth: lebar }}>
      <span className={puncak ? "font-bold" : ""}>{children}</span>
      <span className="block h-[3px] w-full overflow-hidden rounded-full bg-[var(--grid)]">
        <span className="ml-auto block h-full rounded-full" style={{ width: `${w * 100}%`, background: warna, opacity: puncak ? 1 : 0.7 }} />
      </span>
    </span>
  );
}

/** Warna sel heatmap: makin besar nilainya makin pekat. */
export function heatStyle(v: number, max: number) {
  const r = max > 0 ? v / max : 0;
  if (!v) return { background: "transparent", color: "var(--ink-2)" };
  return { background: `color-mix(in oklab, var(--c1) ${Math.round(10 + r * 80)}%, var(--card))`, color: r > 0.55 ? "var(--on-c1)" : "var(--ink)", fontWeight: r > 0.85 ? 700 : 500 };
}

/** Warna status pembayaran / invoice yang konsisten di semua menu. */
export const WARNA_STATUS: Record<string, string> = {
  Lunas: "#30a46c",
  Terkirim: "#3e7bfa",
  Ditagih: "#3e7bfa",
  Telat: "#e5484d",
  Draft: "#8b8d98",
  Belum: "#8b8d98",
  DP: "#8e4ec6",
};
export function StatusPill({ s, c: warna }: { s: string; c?: string }) {
  const c = warna ?? WARNA_STATUS[s] ?? "#8b8d98";
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-semibold" style={{ background: `color-mix(in oklab, ${c} 14%, var(--card))`, color: `color-mix(in oklab, ${c} 62%, var(--ink))` }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: c }} />
      {s}
    </span>
  );
}
