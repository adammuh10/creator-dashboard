"use client";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { useState } from "react";
import { useWidth } from "../ui/hooks";

export interface BubblePoint {
  id: string;
  x: number;
  y: number;
  size: number;
  color: string;
  title: string;
  lines: string[];
}

/** Gelembung: posisi = dua ukuran, besar = views. Kuadran "zona emas" diberi latar. */
export function Bubble({
  points,
  xMax,
  yMax,
  xLabel,
  yLabel,
  xFormat,
  yFormat,
  refX,
  refY,
  zone,
  quadrants,
  xLog,
  xMin = 1,
  height = 300,
  animKey = "",
}: {
  points: BubblePoint[];
  xMax: number;
  yMax: number;
  xLabel: string;
  yLabel: string;
  xFormat: (v: number) => string;
  yFormat: (v: number) => string;
  refX?: { v: number; label: string };
  refY?: { v: number; label: string };
  zone?: { x0: number; x1: number; y0: number; y1: number; label: string };
  /** label empat kuadran yang dibatasi refX dan refY: kiri atas, kanan atas, kiri bawah, kanan bawah */
  quadrants?: [string, string, string, string];
  /** sumbu x logaritmik (untuk views yang rentangnya jauh) */
  xLog?: boolean;
  xMin?: number;
  height?: number;
  animKey?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const reduce = useReducedMotionConfig();
  const [hover, setHover] = useState<BubblePoint | null>(null);
  const m = { l: 44, r: refY ? 58 : 14, t: 30, b: 40 };
  const iw = Math.max(10, width - m.l - m.r);
  const ih = height - m.t - m.b;
  const l0 = Math.log10(Math.max(xMin, 1e-9));
  const l1 = Math.log10(Math.max(xMax, xMin * 10));
  const X = (v: number) => m.l + (xLog ? (Math.log10(Math.max(v, xMin)) - l0) / (l1 - l0) : v / xMax) * iw;
  const xTicks = xLog
    ? Array.from({ length: Math.round(l1 - l0) + 1 }, (_, i) => 10 ** (Math.round(l0) + i)).filter((t) => t >= xMin && t <= xMax)
    : [0, 0.25, 0.5, 0.75, 1].map((t) => xMax * t);
  const Y = (v: number) => m.t + ih * (1 - v / yMax);
  const smax = Math.max(...points.map((p) => p.size), 1);
  const R = (s: number) => 4 + Math.sqrt(s / smax) * 14;
  const sorted = [...points].sort((a, b) => b.size - a.size);

  return (
    <div ref={ref} className="relative" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={`${yLabel} terhadap ${xLabel}`} className="block overflow-visible">
          {zone && (
            <g>
              <rect x={X(zone.x0)} y={Y(zone.y1)} width={X(zone.x1) - X(zone.x0)} height={Y(zone.y0) - Y(zone.y1)} rx={10} fill="var(--accent-soft)" />
              <text x={X(zone.x0) + 8} y={Y(zone.y1) + 16} className="fill-accent text-[11px] font-semibold">
                {zone.label}
              </text>
            </g>
          )}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <g key={t}>
              <line x1={m.l} x2={m.l + iw} y1={Y(yMax * t)} y2={Y(yMax * t)} stroke={t === 0 ? "var(--axis)" : "var(--grid)"} />
              <text x={m.l - 8} y={Y(yMax * t)} dy="0.32em" textAnchor="end" className="fill-ink-2 text-[10.5px] tnum">
                {yFormat(yMax * t)}
              </text>
            </g>
          ))}
          {xTicks.map((v, i) => (
            <g key={v}>
              {xLog && <line x1={X(v)} x2={X(v)} y1={m.t} y2={m.t + ih} stroke="var(--grid)" strokeDasharray="3 4" />}
              <text x={X(v)} y={m.t + ih + 16} textAnchor={i === 0 && X(v) - m.l < 20 ? "start" : i === xTicks.length - 1 && m.l + iw - X(v) < 20 ? "end" : "middle"} className="fill-ink-2 text-[10.5px] tnum">
                {xFormat(v)}
              </text>
            </g>
          ))}
          {quadrants && refX && refY && (
            <rect x={m.l} y={m.t} width={Math.max(0, X(refX.v) - m.l)} height={Math.max(0, Y(refY.v) - m.t)} fill="var(--accent-soft)" opacity={0.7} />
          )}
          {quadrants && refX && refY && (
            <g className="text-[11px] font-semibold" style={{ paintOrder: "stroke", stroke: "var(--card)", strokeWidth: 4 }}>
              <text x={m.l + 6} y={m.t + 12} className="fill-ink-2">{quadrants[0]}</text>
              <text x={m.l + iw - 6} y={m.t + 12} textAnchor="end" className="fill-ink-2">{quadrants[1]}</text>
              <text x={m.l + 6} y={m.t + ih - 8} className="fill-ink-2">{quadrants[2]}</text>
              <text x={m.l + iw - 6} y={m.t + ih - 8} textAnchor="end" className="fill-ink-2">{quadrants[3]}</text>
            </g>
          )}
          <text x={m.l + iw / 2} y={height - 4} textAnchor="middle" className="fill-ink-2 text-[11px]">
            {xLabel} →
          </text>
          <text x={m.l - 8} y={10} className="fill-ink-2 text-[11px]">
            ↑ {yLabel}
          </text>
          {refX && (
            <g>
              <line x1={X(refX.v)} x2={X(refX.v)} y1={m.t - 6} y2={m.t + ih} stroke="var(--ink-2)" strokeWidth={1} strokeDasharray={quadrants ? "4 3" : undefined} />
              <text x={X(refX.v)} y={m.t - 10} textAnchor="middle" className="fill-ink text-[10.5px] font-semibold">{refX.label}</text>
            </g>
          )}
          {refY && (
            <g>
              <line x1={m.l} x2={m.l + iw} y1={Y(refY.v)} y2={Y(refY.v)} stroke="var(--ink-2)" strokeWidth={1} strokeDasharray={quadrants ? "4 3" : undefined} />
              <text x={m.l + iw + 4} y={Y(refY.v)} dy="0.32em" className="fill-ink text-[10.5px] font-semibold">{refY.label}</text>
            </g>
          )}
          {sorted.map((p, i) => (
            <motion.circle
              key={`${p.id}${animKey}`}
              cx={X(Math.min(p.x, xMax))}
              cy={Y(Math.min(p.y, yMax))}
              r={R(p.size)}
              fill={p.color}
              fillOpacity={hover && hover.id !== p.id ? 0.25 : 0.78}
              stroke="var(--card)"
              strokeWidth={2}
              initial={reduce ? false : { scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.2 + i * 0.025 }}
              style={{ transformOrigin: `${X(Math.min(p.x, xMax))}px ${Y(Math.min(p.y, yMax))}px`, cursor: "pointer" }}
              onPointerEnter={() => setHover(p)}
              onPointerLeave={() => setHover(null)}
              onPointerDown={() => setHover(p)}
            />
          ))}
        </svg>
      )}
      <AnimatePresence>
        {hover && width > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute z-10 w-[190px] rounded-xl border border-line bg-card px-3 py-2 text-[12px] shadow-lg"
            style={{ left: Math.min(Math.max(X(Math.min(hover.x, xMax)) + 14, 0), width - 200), top: Math.max(0, Y(Math.min(hover.y, yMax)) - 30) }}
          >
            <p className="font-semibold leading-snug">{hover.title}</p>
            {hover.lines.map((l) => (
              <p key={l} className="text-ink-2">{l}</p>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
