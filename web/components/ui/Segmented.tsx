"use client";
import { motion } from "motion/react";
import { useId } from "react";

/** Berapa kolom yang muat di HP (lebar ±300 px) tanpa geser ke samping. Kalau tidak muat
 *  satu baris, pilihan dibagi rata ke beberapa baris (mis. 6 periode jadi 3 + 3). */
function kolomHP(labels: string[], size: "sm" | "md") {
  const n = labels.length;
  if (n <= 1) return 1;
  const huruf = size === "sm" ? 6.6 : 7.2;
  const lebar = Math.max(...labels.map((l) => l.length)) * huruf + (size === "sm" ? 16 : 18);
  const muat = Math.max(1, Math.min(n, Math.floor(320 / lebar)));
  // bagi rata: 4 pilihan jadi 2 + 2, 6 jadi 3 + 3 (bukan 4 + 2)
  let kolom = muat < n ? Math.ceil(n / Math.ceil(n / muat)) : n;
  // 3 pilihan jangan jadi 2 + 1 (satu tersisa sendirian): tetap 3 kolom, teks boleh dua baris
  if (kolom === 2 && n === 3) kolom = 3;
  return kolom;
}

/** Isi tiap baris di HP, dibagi rata (5 pilihan jadi 3 + 2). Tiap baris memenuhi lebar penuh,
 *  jadi tidak ada lubang kosong di baris terakhir. */
function barisHP(n: number, kolom: number) {
  const r = Math.ceil(n / kolom);
  const dasar = Math.floor(n / r);
  const lebih = n % r;
  const baris = Array.from({ length: r }, (_, i) => dasar + (i < lebih ? 1 : 0));
  const fpb = (a: number, b: number): number => (b ? fpb(b, a % b) : a);
  const kolomGrid = baris.reduce((a, m) => (a * m) / fpb(a, m), 1);
  const span = baris.flatMap((m) => Array<number>(m).fill(kolomGrid / m));
  return { kolomGrid, span };
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  size = "md",
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  size?: "sm" | "md";
  label: string;
}) {
  const id = useId();
  const { kolomGrid, span } = barisHP(options.length, kolomHP(options.map((o) => o.label), size));
  return (
    // HP: selebar layar, semua pilihan terlihat (tanpa geser). Layar lebar: sebaris seperti biasa.
    <div
      role="radiogroup"
      aria-label={label}
      className="grid w-full gap-1 rounded-xl border border-line bg-card p-1 sm:inline-flex sm:w-auto sm:shrink-0 sm:gap-0"
      style={{ gridTemplateColumns: `repeat(${kolomGrid}, minmax(0, 1fr))` }}
    >
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            style={span[i] > 1 ? { gridColumn: `span ${span[i]}` } : undefined}
            className={`relative min-h-10 rounded-lg font-medium transition-colors sm:min-h-0 ${size === "sm" ? "px-2 py-1.5 text-[13px] sm:px-2.5 sm:py-1 sm:text-[12px]" : "px-2 py-2 text-[14px] sm:px-3 sm:py-1.5 sm:text-[13px]"} ${on ? "text-on-accent" : "text-ink-2 hover:text-ink"}`}
          >
            {on && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-lg bg-accent" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className="relative block text-center leading-tight sm:whitespace-nowrap">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
