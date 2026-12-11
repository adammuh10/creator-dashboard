"use client";
// Pemilih jam: tombol seperti kolom isian, lalu panel kecil berisi jam (00–23) dan menit (00/15/30/45).
// Panelnya dipasang di <body> (portal) supaya tidak terpotong modal dan tidak tergeser transform induknya.
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { inputCls } from "./Modal";

const MENIT = ["00", "15", "30", "45"];
const pad = (n: number) => String(n).padStart(2, "0");

export function JamInput({ value, onChange, label = "Jam unggah", kosong = "Pilih jam" }: { value?: string; onChange: (v: string | undefined) => void; label?: string; kosong?: string }) {
  const [buka, setBuka] = useState(false);
  const [siap, setSiap] = useState(false);
  useEffect(() => setSiap(true), []);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const tombol = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [jam, menit] = value ? value.split(":") : [undefined, undefined];

  const atur = () => {
    const r = tombol.current?.getBoundingClientRect();
    if (!r) return;
    const w = Math.max(r.width, 272);
    const h = 236;
    const bawah = window.innerHeight - r.bottom;
    const top = bawah < h + 12 && r.top > h + 12 ? r.top - h - 6 : r.bottom + 6;
    setPos({ top, left: Math.min(Math.max(8, r.left), window.innerWidth - w - 8), width: w });
  };
  useLayoutEffect(() => {
    if (buka) atur();
  }, [buka]);
  useEffect(() => {
    if (!buka) return;
    const tutup = (e: Event) => {
      const t = e.target as Node;
      if (panel.current?.contains(t) || tombol.current?.contains(t)) return;
      setBuka(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (e.stopPropagation(), setBuka(false));
    document.addEventListener("pointerdown", tutup);
    document.addEventListener("keydown", esc, true);
    window.addEventListener("resize", atur);
    document.addEventListener("scroll", atur, true);
    return () => {
      document.removeEventListener("pointerdown", tutup);
      document.removeEventListener("keydown", esc, true);
      window.removeEventListener("resize", atur);
      document.removeEventListener("scroll", atur, true);
    };
  }, [buka]);

  const pilihJam = (h: number) => onChange(`${pad(h)}:${menit ?? "00"}`);
  const pilihMenit = (m: string) => onChange(`${jam ?? "19"}:${m}`);
  const sel = (on: boolean) =>
    `tnum rounded-lg py-1.5 text-[13px] font-semibold transition-colors ${on ? "bg-[var(--btn)] text-[var(--on-btn)]" : "hover:bg-hl-soft"}`;

  return (
    <>
      <button ref={tombol} type="button" aria-label={label} aria-haspopup="dialog" aria-expanded={buka} onClick={() => setBuka((v) => !v)} className={`${inputCls} flex items-center justify-between gap-2 text-left`}>
        <span className={`tnum ${value ? "" : "text-[color-mix(in_oklab,var(--ink)_40%,transparent)]"}`}>{value ? value.replace(":", ".") : kosong}</span>
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-ink-2" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
          <circle cx="10" cy="10" r="7.2" />
          <path d="M10 6v4.2l2.6 1.6" strokeLinecap="round" />
        </svg>
      </button>
      {siap && createPortal(
      <AnimatePresence>
        {buka && pos && (
          <motion.div
            ref={panel}
            role="dialog"
            aria-label={label}
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="fixed z-[80] rounded-2xl border border-line bg-card p-3 text-ink shadow-[0_12px_32px_-8px_rgba(0,0,0,.28)]"
            style={{ top: pos.top, left: pos.left, width: pos.width }}
          >
            <p className="mb-1.5 text-[11.5px] font-semibold text-ink-2">Jam</p>
            <div className="grid grid-cols-6 gap-1">
              {Array.from({ length: 24 }, (_, h) => (
                <button key={h} type="button" className={sel(jam === pad(h))} onClick={() => pilihJam(h)} aria-pressed={jam === pad(h)}>
                  {pad(h)}
                </button>
              ))}
            </div>
            <p className="mb-1.5 mt-3 text-[11.5px] font-semibold text-ink-2">Menit</p>
            <div className="grid grid-cols-4 gap-1">
              {MENIT.map((m) => (
                <button key={m} type="button" className={sel(menit === m)} onClick={() => pilihMenit(m)} aria-pressed={menit === m}>
                  .{m}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
              <button type="button" className="text-[12.5px] font-semibold text-ink-2 hover:text-ink disabled:opacity-40" disabled={!value} onClick={() => onChange(undefined)}>
                Kosongkan
              </button>
              <button type="button" className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--on-btn)]" onClick={() => setBuka(false)}>
                <Icon name="check" className="h-3.5 w-3.5" />
                Selesai
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body)}
    </>
  );
}
