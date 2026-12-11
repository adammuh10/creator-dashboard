"use client";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { Kategori, Saran } from "@/lib/insights";

export const WARNA_KAT: Record<Kategori, string> = { Waktu: "var(--c1)", Format: "var(--c2)", Hook: "var(--c3)", Topik: "var(--c4)", Audiens: "var(--c3)", Pertumbuhan: "var(--c1)", Konsistensi: "var(--c2)" };

export function SaranCard({ s, i, compact = false, done, onDone }: { s: Saran; i: number; compact?: boolean; done?: boolean; onDone?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.06, layout: { type: "spring", stiffness: 400, damping: 36 } }}
      className={`rounded-xl border border-l-4 p-3 ${done ? "border-line bg-hl-soft" : "border-line bg-card"}`}
      style={{ borderLeftColor: WARNA_KAT[s.kategori] }}
    >
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="w-full text-left">
        <div className="mb-1 flex items-center gap-1.5">
          <span className="rounded-md bg-accent-soft px-1.5 py-0.5 text-[10.5px] font-semibold text-link">{s.kategori}</span>
          {s.dampak === "Tinggi" && <span className="rounded-md bg-hl-soft px-1.5 py-0.5 text-[10.5px] font-semibold text-hl">Dampak tinggi</span>}
          <span className="ml-auto text-[11px] text-ink-2">{open ? "Tutup" : "Detail"}</span>
        </div>
        <h3 className={`text-[14px] font-semibold leading-snug ${done ? "text-ink-2 line-through" : ""}`}>{s.judul}</h3>
        {!compact && <p className="mt-1 text-[12.5px] text-ink-2">{s.alasan}</p>}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            {compact && <p className="mt-1 text-[12.5px] text-ink-2">{s.alasan}</p>}
            <p className="mt-2 rounded-lg bg-accent-soft p-2.5 text-[12.5px]">
              <span className="font-semibold text-link">Lakukan: </span>
              {s.aksi}
            </p>
            <dl className="mt-2 grid gap-1.5 text-[12px] sm:grid-cols-2">
              {s.bukti.map((b) => (
                <div key={b.label} className="min-w-0 rounded-lg border border-line px-2.5 py-1.5">
                  <dt className="[overflow-wrap:anywhere] text-[11px] text-ink-2">{b.label}</dt>
                  <dd className="tnum font-semibold">{b.nilai}</dd>
                </div>
              ))}
            </dl>
            {onDone && (
              <button onClick={onDone} className={`mt-2 rounded-lg px-3 py-1.5 text-[12px] font-semibold ${done ? "border border-line" : "bg-accent text-on-accent"}`}>
                {done ? "Batalkan tanda" : "Tandai sudah dilakukan"}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
