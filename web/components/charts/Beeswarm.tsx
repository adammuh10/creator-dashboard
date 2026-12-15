"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { useState } from "react";
import { useWidth } from "../ui/hooks";
import { koma } from "@/lib/lokal";

export type SwarmPoint = { id: string; ratio: number; color: string; title: string; sub: string };

const LO = -3; // 1/8× median
const kali = (r: number) => (r >= 10 ? `${Math.round(r)}×` : `${r.toFixed(1).replace(".", koma())}×`);
const label = (t: number) => (t === 0 ? "biasanya" : t === -1 ? "½×" : t === -2 ? "¼×" : t === -3 ? "⅛×" : `${2 ** t}×`);

/** Tiap titik satu postingan, posisinya = views dibanding median kamu sendiri (skala log). */
export function Beeswarm({ points, animKey = "" }: { points: SwarmPoint[]; animKey?: string }) {
  const reduce = useReducedMotionConfig();
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hov, setHov] = useState<string | null>(null);
  const W = Math.max(280, w);
  // batas kanan mengikuti postingan tertinggi (maks 1024×) supaya titik tidak menumpuk di tepi
  const HI = Math.max(3, Math.min(10, Math.ceil(Math.log2(Math.max(...points.map((p) => p.ratio), 1)) + 0.15)));
  const step = (W - 32) / (HI - LO) < 44 ? 2 : 1;
  const TICKS = Array.from({ length: HI - LO }, (_, i) => LO + 1 + i).filter((t) => t < HI && (t === 0 || t % step === 0));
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
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full touch-manipulation" role="img" aria-label="Sebaran views tiap postingan dibanding views biasanya" onMouseLeave={() => setHov(null)}>
        <rect x={x(2)} y={0} width={W - pad - x(2)} height={H - 22} rx={10} fill="var(--accent-soft)" />
        <text x={x(2) + 6} y={14} fontSize={11} fontWeight={700} fill="var(--ink-2)">ZONA HIT ≥ 2×</text>
        {TICKS.map((t) => (
          <g key={t}>
            <line x1={x(2 ** t)} x2={x(2 ** t)} y1={4} y2={H - 22} stroke={t === 0 ? "var(--axis)" : "var(--grid)"} strokeDasharray={t === 0 ? undefined : "3 4"} />
            <text x={x(2 ** t)} y={H - 6} textAnchor="middle" fontSize={11} fill="var(--ink-2)" fontWeight={t === 0 ? 700 : 500}>{label(t)}</text>
          </g>
        ))}
        {placed.map(({ p, cx, dy }, i) => (
          <motion.circle
            key={`${animKey}-${p.id}`}
            cx={cx}
            r={hov === p.id || (!hov && p.id === top?.p.id && top.p.ratio >= 2) ? r + 2 : r}
            fill={p.color}
            stroke={!hov && p.id === top?.p.id && top.p.ratio >= 2 ? "var(--ink)" : "var(--card)"}
            strokeWidth={!hov && p.id === top?.p.id && top.p.ratio >= 2 ? 2 : 1.2}
            initial={reduce ? false : { cy: mid, opacity: 0 }}
            animate={{ cy: mid + dy, opacity: hov && hov !== p.id ? 0.35 : 1 }}
            transition={{ duration: 0.5, delay: reduce || hov ? 0 : Math.min(0.6, i * 0.01) }}
            className="cursor-pointer"
            onMouseEnter={() => setHov(p.id)}
            onClick={() => setHov(hov === p.id ? null : p.id)}
          />
        ))}
      </svg>
      <p className="mt-1 min-h-[2.6em] rounded-lg bg-hl-soft px-2.5 py-1.5 text-[12.5px]" aria-live="polite">
        {aktif ? (
          <>
            <b>{aktif.p.title.slice(0, 70)}</b> · {aktif.p.sub} · <b>{kali(aktif.p.ratio)}</b> dari biasanya
          </>
        ) : top && top.p.ratio >= 2 ? (
          <>
            Tertinggi (bergaris): <b>{top.p.title.slice(0, 60)}</b> · <b>{kali(top.p.ratio)}</b> dari biasanya. Arahkan atau ketuk titik lain.
          </>
        ) : (
          "Arahkan atau ketuk titik untuk melihat postingannya."
        )}
      </p>
    </div>
  );
}
