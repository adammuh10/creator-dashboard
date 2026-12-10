"use client";
import { useState, type ReactNode } from "react";
import type { Post } from "@/lib/types";

/** Palet pastel tetap (tidak ikut tema) supaya ubin selalu terlihat rapi dan terbaca. */
const NADA = [
  { a: "#ffe6d6", b: "#ffc8ad", ik: "#c2410c" }, // persik
  { a: "#dcf6ea", b: "#b2e9d0", ik: "#047857" }, // mint
  { a: "#eee7ff", b: "#d5c8ff", ik: "#6d28d9" }, // lilac
  { a: "#dff0ff", b: "#b9dcff", ik: "#1d4ed8" }, // langit
  { a: "#fff5cc", b: "#ffe38a", ik: "#a16207" }, // mentega
  { a: "#ffe3ec", b: "#ffc1d5", ik: "#be185d" }, // mawar
];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** Satu topik = satu warna, jadi seri terlihat berkelompok. */
export const nadaTopik = (topic: string) => NADA[hash(topic) % NADA.length];

type Ikon = "koin" | "lampu" | "brand" | "mic" | "gunting" | "matahari" | "bintang" | "tetes" | "baju" | "kilau";
const KATA: [RegExp, Ikon][] = [
  [/cuan|rate|fee|harga|endorse|nego|dompet|uang|pemasukan|gaji|penghasilan/, "koin"],
  [/edit|template|subtitle|capcut|transisi/, "gunting"],
  [/mic|gear|setup|lighting|light|kamera|audio/, "mic"],
  [/brand|brief|pitch|kerja sama|behind|bts|revisi|klien/, "brand"],
  [/tips|pemula|hook|ide|kesalahan|cara|belajar|kelas/, "lampu"],
  [/day in|vlog|sehari|kafe|kopi|rutinitas|daily/, "matahari"],
  [/review|worth|unboxing|haul/, "bintang"],
  [/skincare|rambut|hair|sampo|serum|sunscreen/, "tetes"],
  [/ootd|outfit|hijab|fashion|baju/, "baju"],
];
const ikonDari = (s: string): Ikon => KATA.find(([re]) => re.test(s.toLowerCase()))?.[1] ?? "kilau";

function Piktogram({ n, warna }: { n: Ikon; warna: string }) {
  const p = { fill: "none", stroke: warna, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden>
      {n === "koin" && (<><ellipse cx="12" cy="7" rx="7" ry="3" {...p} /><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" {...p} /></>)}
      {n === "lampu" && (<><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z" {...p} /></>)}
      {n === "brand" && (<><rect x="3" y="7" width="18" height="13" rx="2.5" {...p} /><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18M11 12.5v2h2v-2" {...p} /></>)}
      {n === "mic" && (<><rect x="9" y="3" width="6" height="11" rx="3" {...p} /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6" {...p} /></>)}
      {n === "gunting" && (<><circle cx="6" cy="6.5" r="2.7" {...p} /><circle cx="6" cy="17.5" r="2.7" {...p} /><path d="M8.2 8 20 18M8.2 16 20 6" {...p} /></>)}
      {n === "matahari" && (<><circle cx="12" cy="12" r="4" {...p} /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" {...p} /></>)}
      {n === "bintang" && <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9Z" {...p} />}
      {n === "tetes" && <path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z" {...p} />}
      {n === "baju" && <path d="M9 3.5 4 6l1.8 4 2.2-1V20.5h8V9l2.2 1L20 6l-5-2.5a3 3 0 0 1-6 0Z" {...p} />}
      {n === "kilau" && (<><path d="M12 3.5 13.8 10 20.5 12l-6.7 2L12 20.5 10.2 14 3.5 12l6.7-2Z" {...p} /></>)}
    </svg>
  );
}

function Format({ format, warna }: { format: Post["format"]; warna: string }) {
  if (format === "Carousel")
    return (
      <svg viewBox="0 0 16 16" className="h-[1.1em] w-[1.1em] shrink-0" aria-hidden>
        <rect x="4.5" y="2.5" width="9" height="9" rx="2" fill="none" stroke={warna} strokeWidth="1.5" />
        <path d="M2.5 5.5v6a2 2 0 0 0 2 2h6" fill="none" stroke={warna} strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  if (format === "Foto")
    return (
      <svg viewBox="0 0 16 16" className="h-[1.1em] w-[1.1em] shrink-0" aria-hidden>
        <rect x="2" y="3" width="12" height="10" rx="2" fill="none" stroke={warna} strokeWidth="1.5" />
        <path d="m3 12 3.5-3.5 2.5 2.5 1.5-1.5L13 12" fill="none" stroke={warna} strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 16 16" className="h-[1.1em] w-[1.1em] shrink-0" aria-hidden>
      <path d="M5 3.5v9l7.5-4.5Z" fill={warna} />
    </svg>
  );
}

/**
 * Sampul postingan: gambar asli dari koneksi akun kalau ada. Kalau tidak, ubin pastel
 * per topik dengan piktogram topik dan label format (tanpa teks judul besar; judul tampil di bawah kartu).
 */
export function Sampul({ p, className = "", children, teks = true }: { p: Pick<Post, "title" | "topic" | "format" | "platform" | "cover">; className?: string; children?: ReactNode; teks?: boolean; fs?: number }) {
  const [rusak, setRusak] = useState(false);
  const kunci = p.topic || p.title;
  const n = nadaTopik(kunci);
  const pakaiGambar = !!p.cover && !rusak;
  return (
    <div
      className={`@container relative overflow-hidden ${className}`}
      style={{ background: `linear-gradient(160deg, ${n.a} 0%, ${n.b} 100%)`, color: "#1d1d1f" }}
    >
      {pakaiGambar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.cover} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setRusak(true)} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <>
          {/* pola titik halus + dua bentuk dekoratif */}
          <span aria-hidden className="absolute inset-0 opacity-[0.22]" style={{ backgroundImage: `radial-gradient(${n.ik} 0.8px, transparent 0.9px)`, backgroundSize: "9px 9px" }} />
          <span aria-hidden className="absolute -right-[22%] -top-[14%] aspect-square w-[72%] rounded-full bg-white/45" />
          <span aria-hidden className="absolute -bottom-[16%] -left-[18%] aspect-square w-[52%] rounded-[38%] bg-white/30 rotate-12" />
          <span aria-hidden className="absolute left-1/2 top-1/2 grid aspect-square w-[42%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[30%] bg-white/80 p-[9%] shadow-[0_6px_18px_-8px_rgba(0,0,0,.35)]">
            <Piktogram n={ikonDari(kunci) === "kilau" ? ikonDari(p.title) : ikonDari(kunci)} warna={n.ik} />
          </span>
          {teks && (
            <span className="absolute left-[7%] top-[7%] hidden max-w-[62%] items-center gap-1 rounded-full bg-white/80 px-[0.6em] py-[0.25em] text-[clamp(8px,6.4cqw,11px)] font-semibold leading-tight @min-[84px]:flex">
              <Format format={p.format} warna={n.ik} />
              <span className="truncate">{p.topic || p.format}</span>
            </span>
          )}
        </>
      )}
      {pakaiGambar && <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent" aria-hidden />}
      {children}
    </div>
  );
}
