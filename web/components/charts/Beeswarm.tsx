"use client";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { useWidth } from "../ui/hooks";

export type SwarmPoint = { id: string; ratio: number; color: string; title: string; sub: string };

const LO = -3; // 1/8× median
const HI = 4; // 16× median
const TICKS: [number, string][] = [[-2, "¼×"], [-1, "½×"], [0, "median"], [1, "2×"], [2, "4×"], [3, "8×"]];

/** Tiap titik satu postingan, posisinya = views dibanding median kamu sendiri (skala log). */
export function Beeswarm({ points, animKey = "" }: { points: SwarmPoint[]; animKey?: string }) {
  const reduce = useReducedMotion();
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hov, setHov] = useState<string | null>(null);
  const W = Math.max(280, w);
  const r = W < 480 ? 4.5 : 6;
  const pad = 16;
  const x = (ratio: number) => pad + ((Math.max(LO, Math.min(HI, Math.log2(Math.max(ratio, 1e-6)))) - LO) / (HI - LO)) * (W - pad * 2);

  // Susun bergantian atas-bawah supaya titik tidak menumpuk.
  const placed: { p: SwarmPoint; cx: number; dy: number }[] = [];
  for (const p of [...points].sort((a, b) => a.ratio - b.ratio)) {
    const cx = x(p.ratio);
    let dy = 0;
    for (let k = 0; k < 400; k++) {
      dy = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (r * 0.9);
      if (!placed.some((q) => Math.hypot(q.cx - cx, q.dy - dy) < r * 2 + 1)) break;
    }
    placed.push({ p, cx, dy });
  }
  const span = Math.max(r * 3, ...placed.map((q) => Math.abs(q.dy) + r + 2));
  const H = span * 2 + 28;
  const mid = span + 4;
  const aktif = placed.find((q) => q.p.id === hov);
  const top = [...placed].sort((a, b) => b.p.ratio - a.p.ratio)[0];

  return (
    <div ref={ref} className="relative w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full touch-manipulation" role="img" aria-label="Sebaran views tiap postingan dibanding median" onMouseLeave={() => setHov(null)}>
        <rect x={x(2)} y={0} width={W - pad - x(2)} height={H - 22} rx={10} fill="var(--accent-soft)" />
        <text x={W - pad - 6} y={14} textAnchor="end" fontSize={11} fontWeight={700} fill="var(--ink-2)">ZONA HIT ≥ 2×</text>
        {TICKS.map(([t, l]) => (
          <g key={t}>
            <line x1={x(2 ** t)} x2={x(2 ** t)} y1={4} y2={H - 22} stroke={t === 0 ? "var(--axis)" : "var(--grid)"} strokeDasharray={t === 0 ? undefined : "3 4"} />
            <text x={x(2 ** t)} y={H - 6} textAnchor="middle" fontSize={11} fill="var(--ink-2)" fontWeight={t === 0 ? 700 : 500}>{l}</text>
          </g>
        ))}
        {placed.map(({ p, cx, dy }, i) => (
          <motion.circle
            key={`${animKey}-${p.id}`}
            cx={cx}
            r={hov === p.id ? r + 2 : r}
            fill={p.color}
            stroke="var(--card)"
            strokeWidth={1.2}
            initial={reduce ? false : { cy: mid, opacity: 0 }}
            animate={{ cy: mid + dy, opacity: hov && hov !== p.id ? 0.35 : 1 }}
            transition={{ duration: 0.5, delay: reduce || hov ? 0 : Math.min(0.6, i * 0.01) }}
            className="cursor-pointer"
            onMouseEnter={() => setHov(p.id)}
            onClick={() => setHov(hov === p.id ? null : p.id)}
          />
        ))}
        {top && top.p.ratio >= 2 && !hov && (
          <text x={Math.min(top.cx, W - pad - 60)} y={Math.max(24, mid + top.dy - r - 6)} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--ink)" stroke="var(--card)" strokeWidth={3} paintOrder="stroke">
            {top.p.ratio.toFixed(1).replace(".", ",")}× median
          </text>
        )}
      </svg>
      <p className="mt-1 min-h-[2.6em] rounded-lg bg-hl-soft px-2.5 py-1.5 text-[12.5px]" aria-live="polite">
        {aktif ? (
          <>
            <b>{aktif.p.title.slice(0, 70)}</b> · {aktif.p.sub}
          </>
        ) : (
          "Arahkan atau ketuk titik untuk melihat postingannya."
        )}
      </p>
    </div>
  );
}
