"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { useState } from "react";
import { koma } from "@/lib/lokal";

export type LollipopItem = { id: string; label: string; sub: string; ratio: number; tag?: string };

const L = 2; // batas skala log2: ¼× sampai 4×
const GRID: [number, string][] = [[4, "4×"], [2, "2×"], [1, "biasanya"], [0.5, "½×"], [0.25, "¼×"]];
/** 2,3× · 12× · 0,4× */
export const kali = (r: number) => (r >= 10 ? `${Math.round(r)}×` : `${r.toFixed(1).replace(".", koma())}×`);
/** posisi vertikal (persen dari atas): median di tengah */
const pos = (r: number) => 50 - (Math.max(-L, Math.min(L, Math.log2(Math.max(r, 1e-3)))) / L) * 38;

/**
 * Lolipop vertikal berurutan waktu: tiap tangkai mulai dari garis median dan naik/turun
 * menurut skala log, jadi 2× dan ½× sama jauhnya. Nilai di luar ¼×–4× diberi panah,
 * tidak pernah keluar dari kotak.
 */
export function Lollipop({ items, animKey = "" }: { items: LollipopItem[]; animKey?: string }) {
  const reduce = useReducedMotionConfig();
  const [sel, setSel] = useState<number | null>(null);
  const aktif = sel === null ? null : items[sel];
  return (
    <div>
      <div className="relative h-[210px] select-none" onMouseLeave={() => setSel(null)}>
        {GRID.map(([g, l]) => (
          <div key={g} className="absolute inset-x-0" style={{ top: `${pos(g)}%` }}>
            <div className={`ml-11 border-t ${g === 1 ? "border-[var(--axis)]" : "border-dashed border-[var(--grid)]"}`} />
            <span className={`absolute left-0 -translate-y-1/2 text-[10.5px] ${g === 1 ? "font-bold text-ink" : "text-ink-2"}`}>{l}</span>
          </div>
        ))}
        <div className="absolute inset-y-0 left-11 right-0 flex">
          {items.map((it, i) => {
            const y = pos(it.ratio);
            const up = it.ratio >= 1;
            const lewat = Math.abs(Math.log2(Math.max(it.ratio, 1e-3))) > L;
            const warna = up ? "var(--c1)" : "var(--c2)";
            const redup = sel !== null && sel !== i;
            return (
              <button
                key={`${animKey}-${it.id}`}
                type="button"
                aria-label={`${it.label}: ${kali(it.ratio)} dari biasanya`}
                className="relative h-full flex-1 rounded-lg transition-colors hover:bg-[var(--grid)]/40 focus-visible:outline-2"
                onMouseEnter={() => setSel(i)}
                onFocus={() => setSel(i)}
                onClick={() => setSel(sel === i ? null : i)}
                style={{ opacity: redup ? 0.4 : 1 }}
              >
                <motion.span
                  className="absolute w-[3px] rounded-full"
                  style={{ background: warna, left: "calc(50% - 1.5px)", top: `${Math.min(y, 50)}%`, height: `${Math.abs(y - 50)}%`, transformOrigin: up ? "bottom" : "top" }}
                  initial={reduce ? false : { scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ type: "spring", stiffness: 120, damping: 16, delay: i * 0.05 }}
                />
                <motion.span
                  className="absolute grid h-[18px] w-[18px] place-items-center rounded-full ring-[3px] ring-card"
                  style={{ background: warna, top: `calc(${y}% - 9px)`, left: "calc(50% - 9px)" }}
                  initial={reduce ? false : { scale: 0 }}
                  animate={{ scale: sel === i ? 1.25 : 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18, delay: reduce ? 0 : 0.15 + i * 0.05 }}
                >
                  {lewat && (
                    <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" style={{ color: up ? "var(--on-c1)" : "var(--card)", transform: up ? undefined : "rotate(180deg)" }} aria-hidden>
                      <path d="M5 1 9 8H1z" fill="currentColor" />
                    </svg>
                  )}
                </motion.span>
                <span
                  className="tnum absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[10.5px] font-bold"
                  style={up ? { top: `calc(${y}% - 24px)` } : { top: `calc(${y}% + 12px)` }}
                >
                  {kali(it.ratio)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="ml-11 mt-1 flex text-center text-[10.5px] text-ink-2">
        {items.map((it, i) => (
          <span key={it.id} className={`flex-1 truncate ${sel === i ? "font-bold text-ink" : ""}`}>{it.tag ?? i + 1}</span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-ink-2">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[var(--c1)]" />Di atas biasanya</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[var(--c2)]" />Di bawah biasanya</span>
        <span>Lama → baru</span>
      </div>
      <p className="mt-2 min-h-[2.8em] rounded-lg bg-hl-soft px-2.5 py-1.5 text-[12.5px] leading-snug" aria-live="polite">
        {aktif ? (
          <>
            <b>{aktif.label.slice(0, 80)}</b>
            <span className="text-ink-2"> · {aktif.sub} · </span>
            <b>{kali(aktif.ratio)}</b> dari biasanya
          </>
        ) : (
          "Arahkan atau ketuk tiap tangkai untuk melihat postingannya."
        )}
      </p>
    </div>
  );
}
