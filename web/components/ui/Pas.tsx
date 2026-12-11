"use client";
// Angka atau teks pendek yang harus muat di kartunya (mis. Rp10.000.000 di kartu sempit di HP).
// Ukuran huruf dikecilkan seperlunya sampai muat; kalau sudah 60% masih tidak muat, baru dipatahkan
// ke baris berikutnya. Tidak pernah keluar dari kartu.
import { useLayoutEffect, useRef, type ReactNode } from "react";

export function Pas({ children, className = "", min = 0.6 }: { children: ReactNode; className?: string; min?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let terakhir = "";
    const ukur = () => {
      const kunci = `${el.clientWidth}|${el.textContent}`;
      if (kunci === terakhir) return;
      el.style.fontSize = "";
      el.style.whiteSpace = "nowrap";
      el.style.overflowWrap = "";
      const lebar = el.clientWidth;
      const isi = el.scrollWidth;
      if (lebar > 0 && isi > lebar + 0.5) {
        const dasar = parseFloat(getComputedStyle(el).fontSize);
        el.style.fontSize = `${Math.floor(dasar * Math.max(min, lebar / isi) * 10) / 10}px`;
        if (el.scrollWidth > el.clientWidth + 0.5) {
          el.style.whiteSpace = "normal";
          el.style.overflowWrap = "anywhere";
        }
      }
      terakhir = `${el.clientWidth}|${el.textContent}`;
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    const mo = new MutationObserver(ukur);
    mo.observe(el, { characterData: true, childList: true, subtree: true });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [min]);
  return (
    <span ref={ref} className={`block min-w-0 max-w-full whitespace-nowrap ${className}`}>
      {children}
    </span>
  );
}
