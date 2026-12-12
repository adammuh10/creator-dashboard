"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { useId, useMemo, useState } from "react";
import { useWidth } from "../ui/hooks";
import type { LineSeries } from "./LineChart";

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  return (steps.find((s) => n <= s) ?? 10) * p;
}

/**
 * Area bertumpuk: total di atas, tiap platform satu lapis.
 * Animasi: tirai membuka dari kiri, lalu anotasi puncak muncul.
 */
export function StackedArea({
  labels,
  series,
  height = 260,
  format,
  yFormat,
  annotations = [],
  animKey = "",
  ariaLabel,
  garis,
}: {
  labels: string[];
  series: LineSeries[];
  height?: number;
  format: (n: number) => string;
  yFormat?: (n: number) => string;
  annotations?: { i: number; text: string }[];
  animKey?: string;
  ariaLabel: string;
  /** garis kedua dengan sumbu kanan sendiri (mis. interaksi di atas area views) */
  garis?: { label: string; color: string; values: number[]; format?: (n: number) => string };
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const reduce = useReducedMotionConfig();
  const cid = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const n = labels.length;
  const m = { l: 46, r: garis ? 46 : 12, t: 34, b: 26 };
  const iw = Math.max(10, width - m.l - m.r);
  const ih = height - m.t - m.b;
  const totals = labels.map((_, i) => series.reduce((a, s) => a + s.values[i], 0));
  const max = niceMax(Math.max(1, ...totals) * 1.18); // ruang untuk label anotasi
  const x = (i: number) => m.l + (n <= 1 ? iw / 2 : (i * iw) / (n - 1));
  const y = (v: number) => m.t + ih * (1 - v / max);
  const yf = yFormat ?? format;
  const gMax = garis ? niceMax(Math.max(1, ...garis.values) * 1.18) : 1;
  const y2 = (v: number) => m.t + ih * (1 - v / gMax);
  const gPath = garis ? garis.values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y2(v).toFixed(1)}`).join("") : "";
  const gf = garis?.format ?? format;

  const layers = useMemo(() => {
    const base = new Array(n).fill(0);
    return series.map((s) => {
      const lo = [...base];
      const hi = s.values.map((v, i) => (base[i] += v));
      const top = hi.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
      const bottom = lo.map((v, i) => `L${x(i).toFixed(1)},${y(v).toFixed(1)}`).reverse().join("");
      return { ...s, area: `${top}${bottom}Z`, top, hi };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, width, height, max]);

  /* Label anotasi: dipotong bila panjang, lalu ditata supaya tidak saling menimpa.
     Tiap label mencoba naik satu baris bila bertabrakan; kalau tetap tabrakan, yang
     tersisa hanya titiknya (teks lengkap tetap ada di tooltip). */
  const anot = useMemo(() => {
    const maxLabel = width < 520 ? 1 : Math.max(1, Math.floor(iw / 150));
    const pilih = annotations.slice(0, maxLabel);
    const kotak: { x0: number; x1: number; y0: number; y1: number }[] = [];
    return pilih
      .map((a) => {
        const full = a.text;
        const text = full.length > 24 ? `${full.slice(0, 22).trimEnd()}…` : full;
        const w = text.length * 6.1 + 6;
        const px = x(a.i);
        const anchor: "start" | "end" | "middle" = px < m.l + w / 2 ? "start" : px > m.l + iw - w / 2 ? "end" : "middle";
        const lx = anchor === "start" ? px - 8 : anchor === "end" ? px + 8 : px;
        const x0 = anchor === "start" ? lx : anchor === "end" ? lx - w : lx - w / 2;
        const dotY = y(totals[a.i]);
        for (let lvl = 0; lvl < 3; lvl++) {
          const ly = dotY - 21 - lvl * 15;
          if (ly < 11) break;
          const b = { x0: x0 - 4, x1: x0 + w + 4, y0: ly - 11, y1: ly + 3 };
          const tabrak = kotak.some((k) => b.x0 < k.x1 && b.x1 > k.x0 && b.y0 < k.y1 && b.y1 > k.y0);
          if (!tabrak) {
            kotak.push(b);
            return { ...a, full, text, lx, ly, anchor, dotY };
          }
        }
        return { ...a, full, text: "", lx, ly: dotY - 21, anchor, dotY };
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [annotations, width, height, max]);

  const tickEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 70))));
  const move = (e: React.PointerEvent<SVGRectElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    setHover(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - b.left) / b.width) * (n - 1)))));
  };

  return (
    <div>
      <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-2" aria-label="Legenda">
        {series.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} />
            {s.label}
          </li>
        ))}
        {garis && (
          <li className="flex items-center gap-1.5">
            <span className="h-[3px] w-4 rounded-full" style={{ background: garis.color }} />
            {garis.label} <span className="opacity-70">(sumbu kanan)</span>
          </li>
        )}
      </ul>
      <div ref={ref} className="relative" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block overflow-visible">
            <defs>
              <clipPath id={`c${cid}`}>
                <motion.rect
                  key={animKey}
                  x={m.l}
                  y={0}
                  height={height}
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: iw + 1 }}
                  transition={{ duration: 1.3, ease: [0.65, 0, 0.35, 1] }}
                />
              </clipPath>
              {series.map((s) => (
                <linearGradient key={s.key} id={`g${cid}${s.key}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={0.95} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0.7} />
                </linearGradient>
              ))}
            </defs>
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <g key={t}>
                <line x1={m.l} x2={m.l + iw} y1={y(max * t)} y2={y(max * t)} stroke={t === 0 ? "var(--axis)" : "var(--grid)"} />
                <text x={m.l - 8} y={y(max * t)} dy="0.32em" textAnchor="end" className="fill-ink-2 text-[10.5px] tnum">
                  {yf(max * t)}
                </text>
                {garis && (
                  <text x={m.l + iw + 8} y={y(max * t)} dy="0.32em" textAnchor="start" className="text-[10.5px] tnum" style={{ fill: garis.color }}>
                    {(yFormat ?? gf)(gMax * t)}
                  </text>
                )}
              </g>
            ))}
            {labels.map((l, i) =>
              (i % tickEvery === 0 && x(n - 1) - x(i) > 44) || i === n - 1 ? (
                <text key={i} x={x(i)} y={height - 6} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="fill-ink-2 text-[10.5px]">
                  {l}
                </text>
              ) : null,
            )}
            <g clipPath={`url(#c${cid})`}>
              {layers.map((l) => (
                <g key={l.key}>
                  <path d={l.area} fill={`url(#g${cid}${l.key})`} />
                  {/* garis permukaan setipis 2px warna kartu = jarak antar-lapis */}
                  <path d={l.top} fill="none" stroke="var(--card)" strokeWidth={1.5} strokeLinejoin="round" />
                </g>
              ))}
              {garis && (
                <>
                  <path d={gPath} fill="none" stroke="var(--card)" strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
                  <path d={gPath} fill="none" stroke={garis.color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
                </>
              )}
            </g>
            {garis && hover !== null && <circle cx={x(hover)} cy={y2(garis.values[hover])} r={4} fill={garis.color} stroke="var(--card)" strokeWidth={2} />}
            {anot.map((a, k) => (
              <motion.g
                key={`${a.i}${animKey}`}
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.3 + k * 0.2 }}
              >
                <title>{a.full}</title>
                {a.text && <line x1={x(a.i)} x2={x(a.i)} y1={a.dotY - 4} y2={a.ly + 4} stroke="var(--ink)" strokeWidth={1} />}
                <circle cx={x(a.i)} cy={a.dotY} r={3.5} fill="var(--ink)" stroke="var(--card)" strokeWidth={2} />
                {a.text && (
                  <text x={a.lx} y={a.ly} textAnchor={a.anchor} className="fill-ink text-[11px] font-semibold" style={{ paintOrder: "stroke", stroke: "var(--card)", strokeWidth: 4 }}>
                    {a.text}
                  </text>
                )}
              </motion.g>
            ))}
            <AnimatePresence>
              {hover !== null && (
                <motion.line
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, x1: x(hover), x2: x(hover) }}
                  exit={{ opacity: 0 }}
                  y1={m.t - 6}
                  y2={m.t + ih}
                  stroke="var(--ink)"
                  strokeWidth={1}
                  transition={{ type: "spring", stiffness: 600, damping: 40 }}
                />
              )}
            </AnimatePresence>
            <rect x={m.l} y={0} width={iw} height={height} fill="transparent" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHover(null)} style={{ touchAction: "pan-y" }} />
          </svg>
        )}
        <AnimatePresence>
          {hover !== null && width > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, left: Math.min(Math.max(x(hover) + 12, 0), width - 176) }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 600, damping: 42 }}
              className="pointer-events-none absolute top-6 z-10 w-[164px] rounded-xl border border-line bg-card px-3 py-2 text-[12px] shadow-lg"
            >
              <div className="mb-1 flex justify-between font-semibold">
                <span>{labels[hover]}</span>
                <span className="tnum">{format(totals[hover])}</span>
              </div>
              {[...series].reverse().map((s) => (
                <div key={s.key} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-ink-2">
                    <span className="h-2 w-2 rounded-[2px]" style={{ background: s.color }} />
                    {s.label}
                  </span>
                  <span className="tnum font-medium">{format(s.values[hover])}</span>
                </div>
              ))}
              {garis && (
                <div className="mt-1 flex items-center justify-between gap-2 border-t border-line pt-1">
                  <span className="flex items-center gap-1.5 text-ink-2">
                    <span className="h-[3px] w-3 rounded-full" style={{ background: garis.color }} />
                    {garis.label}
                  </span>
                  <span className="tnum font-medium">{gf(garis.values[hover])}</span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
