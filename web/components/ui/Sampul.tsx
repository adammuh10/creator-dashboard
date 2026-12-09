"use client";
import { useState, type ReactNode } from "react";
import { PLATFORM_LABEL } from "@/lib/platforms";
import type { Post } from "@/lib/types";

// Pasangan latar/teks dari token tema, jadi sampul buatan selalu terbaca di tema mana pun.
const NADA: [string, string][] = [
  ["var(--c1)", "var(--on-c1)"],
  ["var(--ink)", "var(--card)"],
  ["var(--bubble)", "var(--ink)"],
  ["var(--hero)", "var(--on-hero)"],
  ["var(--accent-soft)", "var(--ink)"],
];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** Warna sampul mengikuti topik: satu seri/topik = satu warna, jadi terlihat berkelompok. */
export const nadaTopik = (topic: string) => NADA[hash(topic) % NADA.length];

function Motif({ format, fg }: { format: Post["format"]; fg: string }) {
  if (format === "Carousel")
    return (
      <span className="absolute bottom-2 left-2 flex gap-1" aria-hidden>
        {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full" style={{ background: fg, opacity: i ? 0.45 : 1 }} />)}
      </span>
    );
  if (format === "Foto") return null;
  return (
    <svg viewBox="0 0 20 20" className="absolute bottom-2 left-2 h-4 w-4" aria-hidden>
      <path d="M6 4.5v11l9-5.5z" fill={fg} />
    </svg>
  );
}

/**
 * Sampul postingan: gambar asli dari koneksi akun kalau ada, kalau tidak sampul buatan
 * bergaya cover TikTok (judul besar di atas warna topik).
 */
export function Sampul({ p, className = "", children, teks = true, fs = 12.5 }: { p: Pick<Post, "title" | "topic" | "format" | "platform" | "cover">; className?: string; children?: ReactNode; teks?: boolean; /** ukuran judul, persen lebar sampul */ fs?: number }) {
  const [rusak, setRusak] = useState(false);
  const [bg, fg] = nadaTopik(p.topic || p.title);
  const pakaiGambar = !!p.cover && !rusak;
  const hook = p.title.replace(/#\S+/g, "").replace(/\s+/g, " ").trim().split(" ").slice(0, 7).join(" ");
  return (
    <div className={`@container relative overflow-hidden ${className}`} style={{ background: bg, color: fg }}>
        {pakaiGambar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.cover} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setRusak(true)} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <>
            <span className="absolute -right-[18%] -top-[12%] aspect-square w-[70%] rounded-full" style={{ background: fg, opacity: 0.12 }} aria-hidden />
            <span className="absolute -bottom-[20%] -left-[10%] aspect-square w-[45%] rounded-full" style={{ background: fg, opacity: 0.08 }} aria-hidden />
            {teks && (
              <span className={`font-display absolute inset-x-[9%] font-bold leading-[1.08] ${fs < 11 ? "top-[30%] line-clamp-2" : "top-[22%] line-clamp-4"}`} style={{ fontSize: `clamp(9px, ${fs}cqw, 26px)` }}>
                {hook}
              </span>
            )}
            {teks && <span className="absolute left-[9%] top-[8%] text-[clamp(7px,6.5cqw,11px)] font-bold uppercase tracking-wide opacity-70">{PLATFORM_LABEL[p.platform]}</span>}
            <Motif format={p.format} fg={fg} />
          </>
        )}
        {pakaiGambar && <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent" aria-hidden />}
        {children}
    </div>
  );
}
