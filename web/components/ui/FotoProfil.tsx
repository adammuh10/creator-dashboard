"use client";
// Foto profil atau avatar pilihan kreator. Dipakai di Akun, media kit, dan rate card.
import type { ReactNode } from "react";
import { useLocal } from "@/lib/store";

export type Foto = { jenis: "foto"; src: string } | { jenis: "avatar"; id: string } | null;

const muka = (garis: string, isi: ReactNode) => (
  <svg viewBox="0 0 64 64" fill="none" stroke={garis} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="h-full w-full" aria-hidden>
    {isi}
  </svg>
);
const mata = (c: string, y = 34, x1 = 25, x2 = 39) => (
  <>
    <circle cx={x1} cy={y} r={2.4} fill={c} stroke="none" />
    <circle cx={x2} cy={y} r={2.4} fill={c} stroke="none" />
  </>
);

export const AVATAR: { id: string; nama: string; bg: string; el: ReactNode }[] = [
  { id: "kucing", nama: "Kucing", bg: "#0549ac", el: muka("#faf6ed", <><path d="M10 54C8 43 10 34 14 27L16 18L27 26C30 25 34 25 37 26L48 18L50 27C54 34 56 43 54 54" />{mata("#faf6ed", 39)}<path d="M28 46c1.3 2 3 2 4 0c1 2 2.7 2 4 0" /></>) },
  { id: "kelinci", nama: "Kelinci", bg: "#f4b6c2", el: muka("#212121", <><path d="M24 26C20 16 20 8 24 7s6 9 5 18M40 26c4-10 4-18 0-19s-6 9-5 18" /><path d="M14 44c0-11 8-18 18-18s18 7 18 18-8 14-18 14-18-3-18-14z" />{mata("#212121", 42)}<path d="M29 49c1.5 1.5 4.5 1.5 6 0" /></>) },
  { id: "beruang", nama: "Beruang", bg: "#ffd36e", el: muka("#212121", <><circle cx={17} cy={20} r={6} /><circle cx={47} cy={20} r={6} /><path d="M12 38c0-12 9-20 20-20s20 8 20 20-9 18-20 18-20-6-20-18z" />{mata("#212121", 35)}<ellipse cx={32} cy={45} rx={6} ry={4.5} /><circle cx={32} cy={43.5} r={1.4} fill="#212121" stroke="none" /></>) },
  { id: "rubah", nama: "Rubah", bg: "#ff8a5b", el: muka("#212121", <><path d="M12 14l8 16M52 14l-8 16" /><path d="M12 14c4 2 10 8 12 14h16c2-6 8-12 12-14-2 14-6 26-20 38C18 40 14 28 12 14z" />{mata("#212121", 36)}<circle cx={32} cy={46} r={2} fill="#212121" stroke="none" /></>) },
  { id: "katak", nama: "Katak", bg: "#9ed9a0", el: muka("#212121", <><circle cx={21} cy={22} r={7} /><circle cx={43} cy={22} r={7} />{mata("#212121", 22, 21, 43)}<path d="M10 42c0-10 10-16 22-16s22 6 22 16-10 14-22 14-22-4-22-14z" /><path d="M22 44c6 5 14 5 20 0" /></>) },
  { id: "panda", nama: "Panda", bg: "#c9b6f2", el: muka("#212121", <><circle cx={16} cy={20} r={6} fill="#212121" /><circle cx={48} cy={20} r={6} fill="#212121" /><path d="M11 38c0-12 9-20 21-20s21 8 21 20-9 18-21 18-21-6-21-18z" /><ellipse cx={24} cy={35} rx={4.5} ry={5.5} fill="#212121" transform="rotate(-20 24 35)" /><ellipse cx={40} cy={35} rx={4.5} ry={5.5} fill="#212121" transform="rotate(20 40 35)" /><path d="M29 46c1.5 1.5 4.5 1.5 6 0" /></>) },
  { id: "anak-ayam", nama: "Anak ayam", bg: "#6ab0af", el: muka("#212121", <><path d="M28 14c2-4 6-4 8 0" /><circle cx={32} cy={36} r={19} />{mata("#212121", 33)}<path d="M28 41l4 4 4-4z" fill="#ffd36e" /></>) },
  { id: "bintang", nama: "Bintang", bg: "#212121", el: muka("#faf6ed", <><path d="M32 9l6.5 14.5L54 25l-11.5 10.5L46 51l-14-8-14 8 3.5-15.5L10 25l15.5-1.5z" />{mata("#faf6ed", 31, 27, 37)}<path d="M28.5 37c2 2 5 2 7 0" /></>) },
];

export function useFoto() {
  return useLocal<Foto>("foto", null);
}

export function FotoProfil({ foto, nama, className = "h-12 w-12", teks = "text-[17px]" }: { foto: Foto; nama?: string; className?: string; teks?: string }) {
  const av = foto?.jenis === "avatar" ? AVATAR.find((a) => a.id === foto.id) : undefined;
  const inisial = (nama || "?").trim().split(/\s+/).slice(0, 2).map((x) => x[0]?.toUpperCase()).join("") || "?";
  return (
    <span className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full ${className}`} style={{ background: av?.bg ?? "var(--hl-soft)" }} aria-label={nama ? `Foto ${nama}` : "Foto profil"} role="img">
      {foto?.jenis === "foto" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={foto.src} alt="" className="h-full w-full object-cover" />
      ) : av ? (
        <span className="h-[86%] w-[86%]">{av.el}</span>
      ) : (
        <span className={`font-display font-bold text-ink ${teks}`}>{inisial}</span>
      )}
    </span>
  );
}

/** Ubah gambar yang dipilih jadi JPEG persegi 320px (sekitar 20–40 KB) supaya ringan disimpan dan dicetak. */
export async function kecilkanFoto(file: File, sisi = 320): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, gagal) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = gagal;
      i.src = url;
    });
    const s = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement("canvas");
    c.width = c.height = sisi;
    c.getContext("2d")!.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, sisi, sisi);
    return c.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}
