"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { useState } from "react";
import { useWidth } from "../ui/hooks";

export type TreeItem = { label: string; value: number; heat: number; lines: string[] };
type Rect = { x: number; y: number; w: number; h: number };

const worst = (row: number[], side: number) => {
  const s = row.reduce((a, b) => a + b, 0);
  return Math.max((side * side * Math.max(...row)) / (s * s), (s * s) / (side * side * Math.min(...row)));
};

/** Squarified treemap: kotak mendekati persegi supaya mudah dibandingkan. */
function squarify(vals: number[], r: Rect): Rect[] {
  const out: Rect[] = [];
  let { x, y, w, h } = r;
  let i = 0;
  while (i < vals.length) {
    const side = Math.min(w, h);
    const row = [vals[i]];
    let j = i + 1;
    while (j < vals.length && worst([...row, vals[j]], side) <= worst(row, side)) row.push(vals[j++]);
    const s = row.reduce((a, b) => a + b, 0);
    if (w >= h) {
      const cw = s / h;
      let yy = y;
      for (const v of row) { out.push({ x, y: yy, w: cw, h: v / cw }); yy += v / cw; }
      x += cw; w -= cw;
    } else {
      const rh = s / w;
      let xx = x;
      for (const v of row) { out.push({ x: xx, y, w: v / rh, h: rh }); xx += v / rh; }
      y += rh; h -= rh;
    }
    i = j;
  }
  return out;
}

/** Luas = total views, warna = seberapa kuat tiap postingan rata-ratanya (heat 0..1). */
export function Treemap({ items, height = 280, animKey = "" }: { items: TreeItem[]; height?: number; animKey?: string }) {
  const reduce = useReducedMotionConfig();
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hov, setHov] = useState<number | null>(null);
  const list = [...items].filter((i) => i.value > 0).sort((a, b) => b.value - a.value);
  const W = Math.max(1, w);
  const total = list.reduce((a, b) => a + b.value, 0) || 1;
  const rects = squarify(list.map((i) => (i.value / total) * W * height), { x: 0, y: 0, w: W, h: height });
  const aktif = hov !== null ? list[hov] : null;

  return (
    <div>
      <div ref={ref} className="relative w-full overflow-hidden rounded-2xl" style={{ height }} onMouseLeave={() => setHov(null)}>
        {w > 0 &&
          rects.map((r, i) => {
            const it = list[i];
            const pekat = it.heat > 0.55;
            const muat = r.w > 64 && r.h > 34;
            return (
              <motion.button
                key={`${animKey}-${it.label}`}
                className="absolute overflow-hidden rounded-xl p-2 text-left outline-offset-[-3px]"
                style={{
                  background: `color-mix(in oklab, var(--c1) ${Math.round(18 + 82 * it.heat)}%, var(--card))`,
                  color: pekat ? "var(--on-c1)" : "var(--ink)",
                  boxShadow: hov === i ? "inset 0 0 0 2.5px var(--c2)" : "inset 0 0 0 2px var(--card)",
                }}
                initial={reduce ? false : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1, left: r.x, top: r.y, width: r.w, height: r.h }}
                transition={{ duration: 0.45, delay: reduce ? 0 : i * 0.03 }}
                onMouseEnter={() => setHov(i)}
                onFocus={() => setHov(i)}
                onClick={() => setHov(hov === i ? null : i)}
                aria-label={`${it.label}: ${it.lines.join(", ")}`}
              >
                {muat && (
                  <>
                    <span className="block truncate text-[13px] font-bold leading-tight">{it.label}</span>
                    {r.h > 52 && <span className="block truncate text-[11.5px] opacity-80">{it.lines[0]}</span>}
                  </>
                )}
              </motion.button>
            );
          })}
      </div>
      <p className="mt-2 min-h-[2.6em] rounded-lg bg-hl-soft px-2.5 py-1.5 text-[12.5px]" aria-live="polite">
        {aktif ? (
          <>
            <b>{aktif.label}</b> · {aktif.lines.join(" · ")}
          </>
        ) : (
          "Kotak besar = total views besar. Warna pekat = rata-rata per postingan tinggi. Ketuk kotak untuk detail."
        )}
      </p>
    </div>
  );
}
