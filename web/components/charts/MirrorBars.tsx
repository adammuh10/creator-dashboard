"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { useState } from "react";

/** ada=false: tidak ada data sama sekali di rentang ini (bukan nol) · ket: keterangan tambahan, mis. data hanya sebagian hari */
export type MirrorBucket = { label: string; full: string; up: number; down: number; ada?: boolean; ket?: string };

/**
 * Batang cermin: follow naik ke atas, unfollow turun ke bawah, titik = bersih.
 * Dikelompokkan per minggu supaya tidak bergerigi seperti grafik harian.
 */
export function MirrorBars({ buckets, format, animKey = "", labels = ["follow", "unfollow"] }: { buckets: MirrorBucket[]; format: (n: number) => string; animKey?: string; labels?: [string, string] }) {
  const [lUp, lDown] = labels;
  const kap = (s: string) => s[0].toUpperCase() + s.slice(1);
  const reduce = useReducedMotionConfig();
  const [sel, setSel] = useState<number | null>(null);
  const maxUp = Math.max(...buckets.map((b) => b.up), 1);
  const maxDown = Math.max(...buckets.map((b) => b.down), 0);
  const total = maxUp + maxDown;
  const zero = (maxUp / total) * 100; // persen dari atas area batang
  const isi = (i: number) => buckets[i].ada !== false;
  const best = buckets.reduce((bi, b, i) => (isi(i) && (!isi(bi) || b.up - b.down > buckets[bi].up - buckets[bi].down) ? i : bi), 0);
  const aktif = buckets[sel ?? best];
  const showVal = buckets.length <= 14;
  return (
    <div>
      <div className="relative h-[200px] overflow-hidden pt-5" onMouseLeave={() => setSel(null)}>
        <div className="relative h-full">
          <div className="absolute inset-x-0 border-t border-[var(--axis)]" style={{ top: `${zero}%` }} />
          <div className={`absolute inset-0 flex ${buckets.length > 20 ? "gap-px" : "gap-[3px] sm:gap-1.5"}`}>
            {buckets.map((b, i) => {
              const net = b.up - b.down;
              const on = (sel ?? best) === i;
              if (b.ada === false)
                return (
                  <button key={`${animKey}-${i}`} type="button" aria-label={`${b.full}: tidak ada data`} className="relative h-full min-w-0 flex-1 rounded-md hover:bg-[var(--grid)]/40" onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={() => setSel(i)}>
                    <span className="absolute inset-x-[12%] top-[10%] bottom-[10%] rounded-md border border-dashed border-[var(--axis)]" />
                  </button>
                );
              return (
                <button
                  key={`${animKey}-${i}`}
                  type="button"
                  aria-label={`${b.full}: ${format(b.up)} ${lUp}, ${format(b.down)} ${lDown}`}
                  className="relative h-full min-w-0 flex-1 rounded-md hover:bg-[var(--grid)]/40"
                  onMouseEnter={() => setSel(i)}
                  onFocus={() => setSel(i)}
                  onClick={() => setSel(i)}
                >
                  <motion.span
                    className="absolute inset-x-[12%] rounded-t-[5px]"
                    style={{ bottom: `${100 - zero}%`, height: `${(b.up / total) * 100}%`, background: on ? "var(--c1)" : "color-mix(in oklab, var(--c1) 70%, var(--card))", transformOrigin: "bottom" }}
                    initial={reduce ? false : { scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ type: "spring", stiffness: 120, damping: 18, delay: i * 0.03 }}
                  />
                  {b.down > 0 && (
                    <motion.span
                      className="absolute inset-x-[12%] rounded-b-[5px]"
                      style={{ top: `${zero}%`, height: `${(b.down / total) * 100}%`, background: on ? "var(--c2)" : "color-mix(in oklab, var(--c2) 60%, var(--card))", transformOrigin: "top" }}
                      initial={reduce ? false : { scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ type: "spring", stiffness: 120, damping: 18, delay: 0.1 + i * 0.03 }}
                    />
                  )}
                  {maxDown > 0 && (
                    <span className={`absolute left-1/2 -translate-x-1/2 ${buckets.length > 20 ? "h-1.5 w-1.5 ring-1" : "h-2 w-2 ring-2"} -translate-y-1/2 rounded-full bg-ink ring-card`} style={{ top: `${zero - (net / total) * 100}%` }} />
                  )}
                  {showVal && (
                    <span className="tnum absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold text-ink-2" style={{ top: `calc(${zero - (b.up / total) * 100}% - 16px)` }}>
                      {format(b.up)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className={`mt-1 flex ${buckets.length > 20 ? "gap-px" : "gap-[3px] sm:gap-1.5"} text-center text-[10px] text-ink-2`}>
        {buckets.map((b, i) => (
          <span key={i} className={`min-w-0 flex-1 truncate ${(sel ?? best) === i ? "font-bold text-ink" : ""}`}>
            {i % Math.ceil(buckets.length / 8) ? "" : b.label}
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-ink-2">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--c1)]" />{kap(lUp)}</span>
        {maxDown > 0 && <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--c2)]" />{kap(lDown)}</span>}
        {maxDown > 0 && <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ink" />Bersih</span>}
        {buckets.some((b) => b.ada === false) && <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] border border-dashed border-[var(--axis)]" />Tidak ada data</span>}
      </div>
      {aktif && (
        <p className="mt-2 rounded-lg bg-hl-soft px-2.5 py-1.5 text-[12.5px]" aria-live="polite">
          <b>{aktif.full}</b>
          {aktif.ada === false ? (
            ": tidak ada data"
          ) : (
            <>
              {sel === null && " (terbaik)"}: +{format(aktif.up)} {lUp}
              {maxDown > 0 && <>, −{format(aktif.down)} {lDown}, bersih <b>{aktif.up - aktif.down >= 0 ? "+" : "−"}{format(Math.abs(aktif.up - aktif.down))}</b></>}
              {aktif.ket && <span className="text-ink-2"> · {aktif.ket}</span>}
            </>
          )}
        </p>
      )}
    </div>
  );
}
