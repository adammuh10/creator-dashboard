"use client";
import { motion } from "motion/react";
import { THEMES, usePrefs } from "@/lib/prefs";
import { Icon } from "../ui/Icon";

export function ThemePicker() {
  const { theme, setTheme } = usePrefs();
  return (
    <div>
      <p className="mb-2 text-[12px] font-semibold text-ink-2">Warna dashboard (hanya warna gamagerplis)</p>
      <div className="grid grid-cols-4 gap-2">
        {THEMES.map((t) => (
          <motion.button
            key={t.id}
            whileTap={{ scale: 0.95 }}
            onClick={() => setTheme(t.id)}
            aria-pressed={theme === t.id}
            className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-2 text-[12px] font-medium ${theme === t.id ? "border-accent" : "border-line"}`}
          >
            <span className="flex h-9 w-full overflow-hidden rounded-xl border border-line">
              {t.swatch.map((c, i) => (
                <span key={c} className={i ? "w-1/4" : "flex-1"} style={{ background: c }} />
              ))}
            </span>
            {t.label}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

export function ThemeButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label="Ganti warna dashboard" className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-card text-ink hover:opacity-80">
      <Icon name="palette" />
    </button>
  );
}
