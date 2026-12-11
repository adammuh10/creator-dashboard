"use client";
// Menu kecil per baris (ikon titik tiga). Aksi yang berisiko seperti Hapus disimpan di sini supaya tidak terklik tanpa sengaja.
// Panel dipasang di <body> (portal) supaya tidak terpotong kartu atau daftar yang bisa digulir.
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";

export type AksiBaris = { label: string; icon?: string; bahaya?: boolean; onClick: () => void };

export function MenuBaris({ label, aksi, className = "" }: { label: string; aksi: AksiBaris[]; className?: string }) {
  const [buka, setBuka] = useState(false);
  const [siap, setSiap] = useState(false);
  useEffect(() => setSiap(true), []);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const tombol = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const LEBAR = 196;

  const atur = () => {
    const r = tombol.current?.getBoundingClientRect();
    if (!r) return;
    const h = aksi.length * 40 + 12;
    const top = window.innerHeight - r.bottom < h + 12 && r.top > h + 12 ? r.top - h - 4 : r.bottom + 4;
    setPos({ top, left: Math.min(Math.max(8, r.right - LEBAR), window.innerWidth - LEBAR - 8) });
  };
  useLayoutEffect(() => {
    if (buka) atur();
  }, [buka]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!buka) return;
    const tutup = (e: Event) => {
      const t = e.target as Node;
      if (panel.current?.contains(t) || tombol.current?.contains(t)) return;
      setBuka(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setBuka(false);
      tombol.current?.focus();
    };
    document.addEventListener("pointerdown", tutup);
    document.addEventListener("keydown", esc, true);
    window.addEventListener("resize", atur);
    document.addEventListener("scroll", atur, true);
    panel.current?.querySelector<HTMLButtonElement>("button")?.focus();
    return () => {
      document.removeEventListener("pointerdown", tutup);
      document.removeEventListener("keydown", esc, true);
      window.removeEventListener("resize", atur);
      document.removeEventListener("scroll", atur, true);
    };
  }, [buka, pos === null]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <button
        ref={tombol}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={buka}
        onClick={() => setBuka((v) => !v)}
        className={`grid h-8 w-8 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-hl-soft hover:text-ink ${buka ? "bg-hl-soft text-ink" : ""} ${className}`}
      >
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden>
          <circle cx="4" cy="10" r="1.7" />
          <circle cx="10" cy="10" r="1.7" />
          <circle cx="16" cy="10" r="1.7" />
        </svg>
      </button>
      {siap &&
        createPortal(
          <AnimatePresence>
            {buka && pos && (
              <motion.div
                ref={panel}
                role="menu"
                aria-label={label}
                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.14 }}
                style={{ position: "fixed", top: pos.top, left: pos.left, width: LEBAR }}
                className="z-[80] rounded-xl border border-line bg-card p-1.5 text-ink shadow-xl"
              >
                {aksi.map((a) => (
                  <button
                    key={a.label}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setBuka(false);
                      a.onClick();
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-semibold transition-colors ${a.bahaya ? "text-[#d93036] hover:bg-[color-mix(in_oklab,#e5484d_12%,transparent)]" : "hover:bg-hl-soft"}`}
                  >
                    {a.icon && <Icon name={a.icon} className="h-4 w-4 shrink-0" />}
                    {a.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
