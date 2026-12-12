"use client";
import { motion, useReducedMotionConfig } from "motion/react";
import { pctSmart } from "@/lib/format";

const WARNA = ["var(--c1)", "var(--c3)", "var(--c4)", "var(--c2)"];

function Orang({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 20 32" className="h-full w-full" aria-hidden>
      <circle cx="10" cy="6" r="5" fill={color} />
      <path d="M3 30v-9.5C3 15.4 6 13 10 13s7 2.4 7 7.5V30z" fill={color} />
    </svg>
  );
}

/** Gender sebagai 10 orang: "dari 10 orang, 7 perempuan". Persen asli tetap ditulis besar di bawahnya. */
export function GenderSplit({ items, animKey = "" }: { items: { label: string; pct: number }[]; animKey?: string }) {
  const reduce = useReducedMotionConfig();
  const urut = [...items].filter((x) => x.pct > 0).sort((a, b) => b.pct - a.pct);
  const tot = urut.reduce((a, b) => a + b.pct, 0) || 1;
  // bagi 10 orang dengan sisa terbesar; kelompok kecil (<5%) tidak dapat orang supaya tidak menyesatkan
  const raw = urut.map((x) => (x.pct / tot) * 10);
  const n = raw.map(Math.floor);
  raw
    .map((r, i) => [r - Math.floor(r), i] as const)
    .sort((a, b) => b[0] - a[0])
    .slice(0, 10 - n.reduce((a, b) => a + b, 0))
    .forEach(([, i]) => n[i]++);
  const orang = n.flatMap((c, i) => Array.from({ length: c }, () => i));
  const utama = urut[0];
  return (
    <div>
      <div className="flex items-end gap-1 sm:gap-1.5" role="img" aria-label={urut.map((x) => `${x.label} ${pctSmart(x.pct)}`).join(", ")}>
        {orang.map((g, i) => (
          <motion.span
            key={`${animKey}-${i}`}
            className="block h-12 flex-1 sm:h-14"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.3 }}
          >
            <Orang color={WARNA[g % WARNA.length]} />
          </motion.span>
        ))}
      </div>
      <ul className={`mt-4 grid gap-3 ${urut.length >= 3 ? "grid-cols-3" : "grid-cols-2"}`}>
        {urut.map((x, i) => (
          <li key={x.label} className="min-w-0">
            <span className="flex items-center gap-1.5 text-[12px] text-ink-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: WARNA[i % WARNA.length] }} />
              <span className="truncate">{x.label}</span>
            </span>
            <span className="font-display tnum mt-0.5 block text-[24px] font-bold leading-tight">{pctSmart(x.pct)}</span>
          </li>
        ))}
      </ul>
      {utama && n[0] > 0 && (
        <p className="mt-3 text-[12.5px] text-ink-2">
          Dari 10 orang, sekitar <b className="text-ink">{n[0]}</b> {utama.label.toLowerCase()}.
        </p>
      )}
    </div>
  );
}
