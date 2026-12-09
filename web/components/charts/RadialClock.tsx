"use client";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";

const R0 = 46;
const R1 = 128;
const C = 150;
const pt = (a: number, r: number) => [C + r * Math.sin(a), C - r * Math.cos(a)] as const;
function wedge(h: number, r: number) {
  const pad = 0.025;
  const a0 = (h / 24) * Math.PI * 2 + pad;
  const a1 = ((h + 1) / 24) * Math.PI * 2 - pad;
  const [x0, y0] = pt(a0, R0);
  const [x1, y1] = pt(a0, r);
  const [x2, y2] = pt(a1, r);
  const [x3, y3] = pt(a1, R0);
  return `M${x0} ${y0} L${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${R0} ${R0} 0 0 0 ${x0} ${y0} Z`;
}
const jam = (h: number) => `${String(h % 24).padStart(2, "0")}.00`;

/**
 * Jam 24 jam: panjang irisan = seberapa aktif followers. Jendela 3 jam teramai disorot.
 * `posted` (opsional) = jumlah postinganmu per jam, tampil sebagai titik di lingkar luar.
 */
export function RadialClock({ values, posted, animKey = "" }: { values: number[]; posted?: number[]; animKey?: string }) {
  const reduce = useReducedMotion();
  const [hov, setHov] = useState<number | null>(null);
  const max = Math.max(...values, 0.0001);
  const best = jamEmas(values);
  const inBest = (h: number) => (h - best + 24) % 24 < 3;
  const maxP = Math.max(...(posted ?? [0]), 1);

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-6">
      <svg viewBox="0 0 300 300" className="w-full max-w-[300px] shrink-0 touch-manipulation" role="img" aria-label={`Followers paling aktif ${jam(best)} sampai ${jam(best + 3)}`} onMouseLeave={() => setHov(null)}>
        {[0.5, 1].map((f) => (
          <circle key={f} cx={C} cy={C} r={R0 + (R1 - R0) * f} fill="none" stroke="var(--grid)" strokeDasharray={f < 1 ? "3 4" : undefined} />
        ))}
        {values.map((v, h) => (
          <motion.path
            key={`${animKey}-${h}`}
            d={wedge(h, R0 + (R1 - R0) * Math.max(0.04, v / max))}
            fill={inBest(h) ? "var(--c1)" : "var(--c3)"}
            stroke={hov === h ? "var(--c2)" : "none"}
            strokeWidth={2}
            initial={reduce ? false : { opacity: 0, scale: 0.3 }}
            animate={{ opacity: hov === null || hov === h ? 1 : 0.45, scale: 1 }}
            transition={{ duration: 0.4, delay: reduce || hov !== null ? 0 : h * 0.02 }}
            style={{ originX: `${C}px`, originY: `${C}px` }}
            className="cursor-pointer"
            onMouseEnter={() => setHov(h)}
            onClick={() => setHov(hov === h ? null : h)}
          />
        ))}
        {posted?.map((n, h) => {
          if (!n) return null;
          const [x, y] = pt(((h + 0.5) / 24) * Math.PI * 2, R1 + 11);
          return <circle key={`p${h}`} cx={x} cy={y} r={2.5 + 3.5 * Math.sqrt(n / maxP)} fill="var(--c2)" />;
        })}
        {[0, 6, 12, 18].map((h) => {
          const [x, y] = pt((h / 24) * Math.PI * 2, R0 - 12);
          return (
            <text key={h} x={x} y={y + 4} textAnchor="middle" fontSize={11} fill="var(--ink-2)" fontWeight={600}>
              {String(h).padStart(2, "0")}
            </text>
          );
        })}
        <text x={C} y={C - 4} textAnchor="middle" fontSize={hov === null ? 10 : 11} fill="var(--ink-2)" fontWeight={600}>
          {hov === null ? "JAM EMAS" : `${jam(hov)}–${jam(hov + 1)}`}
        </text>
        <text x={C} y={C + 14} textAnchor="middle" fontSize={hov === null ? 15 : 17} fill="var(--ink)" fontWeight={800}>
          {hov === null ? `${jam(best).slice(0, 2)}–${jam(best + 3).slice(0, 2)}` : `${Math.round((values[hov] / max) * 100)}%`}
        </text>
      </svg>
      <ul className="w-full space-y-2 text-[12.5px] sm:max-w-[220px]">
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px] bg-[var(--c1)]" />3 jam teramai</li>
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px] bg-[var(--c3)]" />Jam lain (panjang = seberapa aktif)</li>
        {posted?.some(Boolean) && <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-[var(--c2)]" />Jam kamu posting (besar = sering)</li>}
        <li className="text-ink-2">Arahkan atau ketuk irisan untuk melihat jamnya.</li>
      </ul>
    </div>
  );
}

/** Jendela 3 jam teramai (jam mulai). */
export function jamEmas(values: number[]) {
  let best = 0;
  let s0 = -1;
  for (let h = 0; h < 24; h++) {
    const s = values[h] + values[(h + 1) % 24] + values[(h + 2) % 24];
    if (s > s0) { s0 = s; best = h; }
  }
  return best;
}
