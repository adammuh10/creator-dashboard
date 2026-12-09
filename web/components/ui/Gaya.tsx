"use client";
import type { ReactNode } from "react";

/** Gaya dokumen yang bisa dipilih pengguna untuk media kit, laporan kampanye, invoice, dan rate card. */
export type Gaya = "tema" | "minimalis" | "feminin" | "art" | "bento" | "klasik";

export const GAYA: { v: Gaya; label: string; sw: [string, string, string] }[] = [
  { v: "tema", label: "Sesuai tema", sw: ["var(--hero)", "var(--c1)", "var(--accent-soft)"] },
  { v: "minimalis", label: "Minimalis", sw: ["#ffffff", "#1c1c1c", "#e9e9e6"] },
  { v: "feminin", label: "Feminin", sw: ["#fce8ef", "#b85a82", "#e3ecfa"] },
  { v: "art", label: "Art", sw: ["#ff5a36", "#ffe066", "#7fd1c7"] },
  { v: "bento", label: "Bento", sw: ["#1d1d1f", "#dfe8d8", "#f6dcc8"] },
  { v: "klasik", label: "Klasik", sw: ["#fbf7ee", "#1f2a44", "#8b5e3c"] },
];

export function GayaPicker({ value, onChange, label = "Gaya dokumen" }: { value: Gaya; onChange: (g: Gaya) => void; label?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-3 gap-1.5 sm:grid-cols-6 lg:grid-cols-3">
      {GAYA.map((g) => {
        const on = g.v === value;
        return (
          <button
            key={g.v}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(g.v)}
            className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 text-[12px] font-medium transition ${on ? "border-accent bg-accent-soft text-ink ring-1 ring-accent" : "border-line text-ink-2 hover:bg-hl-soft hover:text-ink"}`}
          >
            <span className="flex h-7 w-full overflow-hidden rounded-md border border-line">
              {g.sw.map((c, i) => (
                <span key={i} className={i ? "flex-1" : "flex-[1.6]"} style={{ background: c }} />
              ))}
            </span>
            {g.label}
          </button>
        );
      })}
    </div>
  );
}

/** Pembungkus dokumen. Isi memakai kelas .dok-* supaya ikut gaya. */
export function Dok({ gaya, children, className = "" }: { gaya: Gaya; children: ReactNode; className?: string }) {
  return (
    <div data-gaya={gaya} className={`dok print-area overflow-hidden rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,.06),0_8px_28px_-12px_rgba(0,0,0,.18)] ${className}`}>
      {children}
    </div>
  );
}
