"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <motion.div className="absolute inset-0 bg-[#212121]/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`relative max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border border-line bg-card p-5 pb-8 sm:rounded-3xl sm:pb-6 ${wide ? "sm:w-[720px]" : "sm:w-[480px]"}`}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-[20px] font-bold">{title}</h2>
              <button onClick={onClose} aria-label="Tutup" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-hl-soft">
                <Icon name="x" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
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

export const inputCls = "w-full rounded-xl border border-line bg-card px-3 py-2.5 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]";
export const btnCls = "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--btn)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--on-btn)] transition active:scale-[0.97] disabled:opacity-40";
export const btnGhost = "inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-card px-4 py-2.5 text-[13.5px] font-semibold text-ink transition hover:bg-hl-soft active:scale-[0.97]";

export function Pill({ children, tone = "soft" }: { children: ReactNode; tone?: "soft" | "solid" | "line" }) {
  const c = tone === "solid" ? "bg-accent text-on-accent" : tone === "line" ? "border border-line text-ink-2" : "bg-accent-soft text-accent";
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${c}`}>{children}</span>;
}

export function Toast({ text }: { text: string | null }) {
  return (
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
    </AnimatePresence>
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
        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold text-accent hover:bg-accent-soft"
      >
        {show ? "Sembunyi" : "Lihat"}
      </button>
    </span>
  );
}
