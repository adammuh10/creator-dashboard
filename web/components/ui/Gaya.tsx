"use client";
import type { ReactNode } from "react";
import { useLocal } from "@/lib/store";

/** Dokumen (media kit, laporan kampanye, invoice, rate card) punya dua pilihan terpisah:
 *  gaya = bentuk dan tata letak, warna = palet. Pilih gaya dulu, lalu warnanya. */
export type Gaya = "tema" | "minimalis" | "feminin" | "art" | "bento" | "klasik" | "kaca";
export type Warna = "tema" | "monokrom" | "blush" | "ceri" | "pop" | "sage" | "lilac" | "laut" | "kopi" | "navy";

export const GAYA: { v: Gaya; label: string; ket: string; warna: Warna }[] = [
  { v: "tema", label: "Modern", ket: "Kop berwarna penuh, sudut bulat", warna: "tema" },
  { v: "minimalis", label: "Minimalis", ket: "Garis tipis, tanpa kotak", warna: "monokrom" },
  { v: "feminin", label: "Lembut", ket: "Sudut sangat bulat, aksen lingkaran", warna: "blush" },
  { v: "art", label: "Pop art", ket: "Garis tebal, bayangan blok", warna: "pop" },
  { v: "bento", label: "Bento", ket: "Ubin-ubin berwarna", warna: "sage" },
  { v: "klasik", label: "Klasik", ket: "Huruf serif, garis ganda", warna: "navy" },
  { v: "kaca", label: "Kaca", ket: "Panel bening di atas gradasi lembut", warna: "lilac" },
];

export const WARNA: { v: Warna; label: string; sw: [string, string, string] }[] = [
  { v: "tema", label: "Sesuai tema", sw: ["var(--hero)", "var(--c1)", "var(--accent-soft)"] },
  { v: "monokrom", label: "Monokrom", sw: ["#1c1c1c", "#e9e9e6", "#ffffff"] },
  { v: "blush", label: "Blush", sw: ["#b85a82", "#f6d3e0", "#e3ecfa"] },
  { v: "ceri", label: "Sakura", sw: ["#c8324b", "#f9d5dc", "#fde7c8"] },
  { v: "pop", label: "Pop", sw: ["#ff5a36", "#ffe066", "#7fd1c7"] },
  { v: "sage", label: "Sage", sw: ["#3f6b4f", "#e3ecdc", "#f3e2cf"] },
  { v: "lilac", label: "Lilac", sw: ["#6c4ed9", "#eee8ff", "#ffe3f1"] },
  { v: "laut", label: "Laut", sw: ["#0b3c5d", "#e1f1f9", "#d6f0ea"] },
  { v: "kopi", label: "Kopi", sw: ["#6f4e37", "#f1e6da", "#e9ece3"] },
  { v: "navy", label: "Navy emas", sw: ["#1f2a44", "#f3e4c9", "#8b5e3c"] },
];

/** Simpan pilihan per jenis dokumen. Warna "auto" = pasangan bawaan gaya itu. */
export function useGayaDok(nama: string, awal: Gaya) {
  const [gaya, setGaya] = useLocal<Gaya>(`gaya-${nama}`, awal);
  const [pilihWarna, setWarna] = useLocal<Warna | "auto">(`warna-${nama}`, "auto");
  const g = GAYA.find((x) => x.v === gaya) ?? GAYA[0];
  const warna: Warna = pilihWarna === "auto" ? g.warna : pilihWarna;
  return { gaya: g.v, warna, setGaya, setWarna };
}
export type GayaDok = ReturnType<typeof useGayaDok>;

/** Miniatur dokumen asli (memakai kelas .dok yang sama), jadi gaya dan warna terlihat apa adanya. */
function Mini({ gaya, warna }: { gaya: Gaya; warna: Warna }) {
  return (
    <span aria-hidden className="pointer-events-none block h-[66px] w-full overflow-hidden rounded-lg border border-line">
      <span data-gaya={gaya} data-warna={warna} className="dok mini block h-[220px] w-[250%] origin-top-left scale-[0.4]">
        <span className="dok-kop flex items-center gap-2">
          <span className="dok-acc grid h-7 w-7 place-items-center rounded-full text-[10px] font-bold">SD</span>
          <span className="dok-h text-[20px]">Rate card</span>
          <span className="dok-pill ml-auto">2026</span>
        </span>
        <span className="dok-isi grid grid-cols-3 gap-2">
          <span className="dok-blok block h-12" />
          <span className="dok-blok block h-12" />
          <span className="dok-blok block h-12" />
        </span>
      </span>
    </span>
  );
}

export function GayaWarnaPicker({ t, label = "dokumen" }: { t: GayaDok; label?: string }) {
  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1.5 flex items-center gap-2 text-[12.5px] font-semibold">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-[var(--btn)] text-[11px] text-[var(--on-btn)]">1</span>
          Pilih gaya
        </p>
        <div role="radiogroup" aria-label={`Gaya ${label}`} className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {GAYA.map((g) => {
            const on = g.v === t.gaya;
            return (
              <button
                type="button"
                key={g.v}
                role="radio"
                aria-checked={on}
                onClick={() => t.setGaya(g.v)}
                className={`flex flex-col gap-1.5 rounded-xl border p-1.5 text-left transition ${on ? "border-accent bg-accent-soft ring-1 ring-accent" : "border-line hover:bg-hl-soft"}`}
              >
                <Mini gaya={g.v} warna={t.warna} />
                <span className="px-0.5">
                  <span className="block text-[12.5px] font-semibold leading-tight">{g.label}</span>
                  <span className="block text-[11px] leading-tight text-ink-2">{g.ket}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <p className="mb-1.5 flex items-center gap-2 text-[12.5px] font-semibold">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-[var(--btn)] text-[11px] text-[var(--on-btn)]">2</span>
          Pilih warna
        </p>
        <div role="radiogroup" aria-label={`Warna ${label}`} className="flex flex-wrap gap-1.5">
          {WARNA.map((w) => {
            const on = w.v === t.warna;
            return (
              <button
                type="button"
                key={w.v}
                role="radio"
                aria-checked={on}
                title={w.label}
                onClick={() => t.setWarna(w.v)}
                className={`flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-[12px] font-medium transition ${on ? "border-accent bg-accent-soft text-ink ring-1 ring-accent" : "border-line text-ink-2 hover:bg-hl-soft hover:text-ink"}`}
              >
                <span className="flex -space-x-1.5">
                  {w.sw.map((c, i) => (
                    <span key={i} className="h-5 w-5 rounded-full border-2 border-card" style={{ background: c }} />
                  ))}
                </span>
                {w.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Pembungkus dokumen. Isi memakai kelas .dok-* supaya ikut gaya dan warna. */
export function Dok({ gaya, warna, children, className = "" }: { gaya: Gaya; warna: Warna; children: ReactNode; className?: string }) {
  return (
    <div data-gaya={gaya} data-warna={warna} className={`dok print-area overflow-hidden rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,.06),0_8px_28px_-12px_rgba(0,0,0,.18)] ${className}`}>
      {children}
    </div>
  );
}
