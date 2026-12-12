"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { useState } from "react";

export type RibbonCol = { label: string; parts: { key: string; pct: number }[] };

const W = 360;
const H = 230;
const T = 26; // atas kolom
const B = 214; // bawah kolom
const CW = 58; // lebar kolom

/**
 * Pita porsi: tiap kolom = 100% (views, interaksi, follow), pita menghubungkan porsi
 * platform yang sama. Pita yang melebar = platform itu lebih "menghasilkan" di langkah berikutnya.
 */
export function Ribbon({ cols, names, colors, animKey = "" }: { cols: RibbonCol[]; names: Record<string, string>; colors: Record<string, string>; animKey?: string }) {
  const reduce = useReducedMotionConfig();
  const [hov, setHov] = useState<string | null>(null);
  const gap = (W - CW * cols.length) / Math.max(1, cols.length - 1);
  const xs = cols.map((_, i) => i * (CW + gap));
  const keys = cols[0]?.parts.map((p) => p.key) ?? [];
  // posisi y tiap segmen
  const seg = cols.map((c) => {
    let y = T;
    const m: Record<string, { y0: number; y1: number; pct: number }> = {};
    for (const k of keys) {
      const pct = c.parts.find((p) => p.key === k)?.pct ?? 0;
      const h = pct * (B - T);
      m[k] = { y0: y, y1: y + h, pct };
      y += h;
    }
    return m;
  });
  const fade = (k: string) => (hov && hov !== k ? 0.25 : 1);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full touch-manipulation" role="img" aria-label="Porsi tiap platform dari views sampai follow" onMouseLeave={() => setHov(null)}>
        {cols.slice(0, -1).map((_, i) =>
          keys.map((k) => {
            const a = seg[i][k];
            const b = seg[i + 1][k];
            const x0 = xs[i] + CW;
            const x1 = xs[i + 1];
            const mx = (x0 + x1) / 2;
            return (
              <motion.path
                key={`${animKey}-r${i}${k}`}
                d={`M${x0} ${a.y0} C${mx} ${a.y0} ${mx} ${b.y0} ${x1} ${b.y0} L${x1} ${b.y1} C${mx} ${b.y1} ${mx} ${a.y1} ${x0} ${a.y1} Z`}
                fill={colors[k]}
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 0.28 * fade(k) }}
                transition={{ duration: 0.5, delay: reduce ? 0 : 0.3 + i * 0.15 }}
                onMouseEnter={() => setHov(k)}
                onClick={() => setHov(hov === k ? null : k)}
                className="cursor-pointer"
              />
            );
          }),
        )}
        {cols.map((c, i) => (
          <g key={c.label}>
            <text x={xs[i] + CW / 2} y={T - 10} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="var(--ink)">{c.label}</text>
            {keys.map((k) => {
              const s = seg[i][k];
              const h = s.y1 - s.y0;
              return (
                <g key={k} onMouseEnter={() => setHov(k)} onClick={() => setHov(hov === k ? null : k)} className="cursor-pointer">
                  <motion.rect
                    key={`${animKey}-${k}`}
                    x={xs[i]}
                    y={s.y0}
                    width={CW}
                    height={Math.max(0, h - 1.5)}
                    rx={5}
                    fill={colors[k]}
                    initial={reduce ? false : { opacity: 0, scaleY: 0.4 }}
                    animate={{ opacity: fade(k), scaleY: 1 }}
                    style={{ transformOrigin: `${xs[i] + CW / 2}px ${s.y0}px` }}
                    transition={{ duration: 0.45, delay: reduce ? 0 : i * 0.15 }}
                  />
                  {h > 17 && (
                    <text x={xs[i] + CW / 2} y={s.y0 + h / 2} dy="0.35em" textAnchor="middle" fontSize={12} fontWeight={800} fill="#fff" stroke="rgba(0,0,0,.35)" strokeWidth={2.5} paintOrder="stroke" pointerEvents="none">
                      {Math.round(s.pct * 100)}%
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
        {keys.map((k) => (
          <li key={k}>
            <button type="button" className={`flex items-center gap-1.5 ${hov && hov !== k ? "opacity-40" : ""}`} onMouseEnter={() => setHov(k)} onMouseLeave={() => setHov(null)} onClick={() => setHov(hov === k ? null : k)}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: colors[k] }} />
              {names[k]}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
