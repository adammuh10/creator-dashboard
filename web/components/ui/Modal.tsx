"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";

/** Popup. `footer` berisi tombol aksi: selalu terlihat di bawah, tidak ikut di-scroll. */
export function Modal({ open, onClose, title, children, wide = false, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean | "xl"; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  // dipasang langsung di <body> supaya selalu di atas menu bawah, apa pun induknya
  const [siap, setSiap] = useState(false);
  useEffect(() => setSiap(true), []);
  if (!siap) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <motion.div className="absolute inset-0 bg-[#212121]/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-card sm:rounded-3xl ${wide === "xl" ? "sm:w-[min(980px,94vw)]" : wide ? "sm:w-[720px]" : "sm:w-[480px]"}`}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-3 pt-5">
              <h2 className="font-display text-[20px] font-bold">{title}</h2>
              <button type="button" onClick={onClose} aria-label="Tutup" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-hl-soft">
                <Icon name="x" />
              </button>
            </div>
            <div className={`min-h-0 flex-1 overflow-y-auto px-5 ${footer ? "pb-4" : "pb-8 sm:pb-6"}`}>{children}</div>
            {footer && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line bg-card px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-[12px] font-medium text-ink-2">{label}</span>
      {children}
    </label>
  );
}

export const inputCls = "w-full rounded-xl border border-line bg-card px-3 py-2.5 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px] disabled:cursor-not-allowed disabled:border-transparent disabled:bg-hl-soft disabled:text-ink-2 disabled:opacity-100";
export const btnCls = "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--btn)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--on-btn)] transition active:scale-[0.97] disabled:opacity-40";
export const btnGhost = "inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-card px-4 py-2.5 text-[13.5px] font-semibold text-ink transition hover:bg-hl-soft active:scale-[0.97]";

export function Pill({ children, tone = "soft" }: { children: ReactNode; tone?: "soft" | "solid" | "line" }) {
  const c = tone === "solid" ? "bg-accent text-on-accent" : tone === "line" ? "border border-line text-ink-2" : "bg-accent-soft text-link";
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${c}`}>{children}</span>;
}

export function Toast({ text }: { text: string | null }) {
  // di <body>, supaya posisinya tetap di layar walau induknya punya efek kaca/transform
  const [siap, setSiap] = useState(false);
  useEffect(() => setSiap(true), []);
  if (!siap) return null;
  return createPortal(
    <AnimatePresence>
      {text && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#212121] px-4 py-2.5 text-[13px] font-medium text-[#faf6ed] shadow-lg lg:bottom-8"
          role="status"
        >
          {text}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** Input kata sandi dengan tombol tampilkan/sembunyikan. */
export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input {...props} type={show ? "text" : "password"} className={`${inputCls} pr-20`} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        aria-pressed={show}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold text-link hover:bg-accent-soft"
      >
        {show ? "Sembunyi" : "Lihat"}
      </button>
    </span>
  );
}
