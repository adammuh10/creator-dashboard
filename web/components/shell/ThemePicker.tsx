"use client";
import { motion } from "motion/react";
import { MODES, STYLES, THEMES, usePrefs, type StyleName } from "@/lib/prefs";
import { Segmented } from "../ui/Segmented";
import { Icon } from "../ui/Icon";

/** Miniatur tiap gaya. Memakai warna palet asli (--p-*), jadi tidak ikut berubah oleh gaya yang sedang aktif. */
function MiniGaya({ g }: { g: StyleName }) {
  const kaca = g === "kaca";
  const mini = g === "minimalis";
  const latar = kaca
    ? "radial-gradient(70% 70% at 0% 0%, color-mix(in oklab, var(--p-accent) 40%, transparent), transparent 70%), radial-gradient(70% 70% at 100% 100%, color-mix(in oklab, var(--p-hero) 45%, transparent), transparent 70%), radial-gradient(60% 60% at 100% 0%, color-mix(in oklab, var(--p-bubble) 70%, transparent), transparent 70%), var(--p-page)"
    : mini
      ? "color-mix(in oklab, var(--p-page) 40%, #fafaf9)"
      : "radial-gradient(color-mix(in oklab, var(--p-ink) 22%, transparent) 1px, transparent 1.4px) 0 0 / 8px 8px, var(--p-page)";
  const kartu: React.CSSProperties = kaca
    ? { background: "color-mix(in oklab, var(--p-card) 55%, transparent)", border: "1px solid rgba(255,255,255,.8)", borderRadius: 9, boxShadow: "inset 0 1px 0 #fff, 0 6px 14px -8px rgba(0,0,0,.25)", backdropFilter: "blur(6px)" }
    : mini
      ? { background: "#fff", border: "1px solid color-mix(in oklab, var(--p-ink) 9%, transparent)", borderRadius: 7 }
      : { background: "var(--p-card)", border: "1px solid color-mix(in oklab, var(--p-ink) 14%, transparent)", borderRadius: 7 };
  const aksen = mini ? "color-mix(in oklab, var(--p-accent) 45%, #fff)" : "var(--p-accent)";
  return (
    <span aria-hidden className="relative flex h-[68px] w-full overflow-hidden rounded-xl border border-line" style={{ background: latar }}>
      <span
        className="w-[22%] shrink-0"
        style={
          kaca
            ? { background: "color-mix(in oklab, var(--p-card) 50%, transparent)", borderRight: "1px solid rgba(255,255,255,.8)" }
            : mini
              ? { background: "#fff", borderRight: "1px solid color-mix(in oklab, var(--p-ink) 9%, transparent)" }
              : { background: "var(--p-side)" }
        }
      />
      <span className="flex flex-1 flex-col gap-1.5 p-2">
        <span className="flex items-center gap-1">
          {g === "ceria" && <span className="h-3 w-3 rounded-[4px]" style={{ background: "var(--p-il-a)", border: "1px solid var(--p-ink)", boxShadow: "1.5px 1.5px 0 var(--p-ink)" }} />}
          <span className="h-1.5 w-8 rounded-full" style={{ background: mini ? "color-mix(in oklab, var(--p-ink) 55%, #fff)" : "var(--p-ink)" }} />
        </span>
        <span className="flex flex-1 gap-1.5">
          <span className="flex flex-1 items-end gap-0.5 p-1.5" style={kartu}>
            {[45, 70, 55, 90].map((h, i) => (
              <span key={i} className="flex-1 rounded-[2px]" style={{ height: `${h}%`, background: i === 3 ? aksen : mini ? "color-mix(in oklab, var(--p-accent) 18%, #fff)" : "color-mix(in oklab, var(--p-accent) 30%, transparent)" }} />
            ))}
          </span>
          <span className="w-[34%]" style={g === "ceria" ? { ...kartu, background: "var(--p-hero)" } : kartu} />
        </span>
      </span>
    </span>
  );
}

export function ThemePicker() {
  const { theme, setTheme, style, setStyle, mode, setMode } = usePrefs();
  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-[12px] font-semibold text-ink-2">Mode</p>
        <Segmented size="sm" label="Mode terang atau gelap" value={mode} onChange={setMode} options={MODES.map((m) => ({ value: m.id, label: m.label }))} />
      </div>
      <div>
        <p className="mb-2 text-[12px] font-semibold text-ink-2">Gaya dashboard</p>
        <div role="radiogroup" aria-label="Gaya dashboard" className="grid grid-cols-3 gap-2">
          {STYLES.map((g) => (
            <motion.button
              key={g.id}
              type="button"
              role="radio"
              aria-checked={style === g.id}
              whileTap={{ scale: 0.96 }}
              onClick={() => setStyle(g.id)}
              className={`flex flex-col gap-1.5 rounded-2xl border-2 p-1.5 text-left ${style === g.id ? "border-accent" : "border-line"}`}
            >
              <MiniGaya g={g.id} />
              <span className="px-0.5 pb-0.5">
                <span className="block text-[12.5px] font-semibold leading-tight">{g.label}</span>
                <span className="block text-[11px] leading-tight text-ink-2">{g.ket}</span>
              </span>
            </motion.button>
          ))}
        </div>
      </div>
      <div>
      <p className="mb-2 text-[12px] font-semibold text-ink-2">Warna dashboard</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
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
                <span key={c + i} className={i ? "w-1/5" : "flex-1"} style={{ background: c }} />
              ))}
            </span>
            {t.label}
          </motion.button>
        ))}
      </div>
      </div>
    </div>
  );
}

export function ThemeButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label="Ganti gaya dan warna dashboard" className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-card text-ink hover:opacity-80">
      <Icon name="palette" />
    </button>
  );
}
