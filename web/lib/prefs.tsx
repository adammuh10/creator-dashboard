"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Period, PlatformFilter } from "./types";

export type ThemeName = "persik" | "gamagerplis" | "mawar" | "neon" | "navy";

/** Urutan sesuai pemilik: tema 1–5. Swatch = primary, secondary, tertiary, quaternary. */
export const THEMES: { id: ThemeName; label: string; swatch: string[] }[] = [
  { id: "persik", label: "Persik", swatch: ["#ffefd2", "#6ab0af", "#f5a89a", "#fff2a5"] },
  { id: "gamagerplis", label: "gamagerplis", swatch: ["#faf6ed", "#0549ac", "#ffffff", "#212121"] },
  { id: "mawar", label: "Mawar", swatch: ["#d77fa1", "#e6b2c6", "#fef6fb", "#d6e5fa"] },
  { id: "neon", label: "Neon", swatch: ["#08d9d6", "#252a34", "#ff2e63", "#eaeaea"] },
  { id: "navy", label: "Navy", swatch: ["#0a2947", "#f3e4c9", "#d3d4c0", "#8b5e3c"] },
];

/** Gaya tampilan dashboard, terpisah dari warna. Semua gaya memakai palet yang sama. */
export type StyleName = "ceria" | "minimalis" | "kaca";
export const STYLES: { id: StyleName; label: string; ket: string }[] = [
  { id: "ceria", label: "Ceria", ket: "Berwarna, ilustrasi lucu" },
  { id: "minimalis", label: "Minimalis", ket: "Nada lembut, tanpa hiasan" },
  { id: "kaca", label: "Kaca", ket: "Tembus pandang, lagi tren" },
];

interface Prefs {
  theme: ThemeName;
  setTheme: (t: ThemeName) => void;
  style: StyleName;
  setStyle: (s: StyleName) => void;
  period: Period;
  /** dipanggil saat pengguna memilih periode sendiri */
  setPeriod: (p: Period) => void;
  /** dipakai sistem (mis. pindah ke periode yang ada datanya) tanpa menandai pilihan pengguna */
  autoPeriod: (p: Period) => void;
  periodPicked: boolean;
  platform: PlatformFilter;
  setPlatform: (p: PlatformFilter) => void;
}

const Ctx = createContext<Prefs | null>(null);

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>("gamagerplis");
  const [style, setStyleState] = useState<StyleName>("ceria");
  const [period, setPeriodState] = useState<Period>(30);
  const [periodPicked, setPicked] = useState(false);
  const setPeriod = useCallback((p: Period) => {
    setPicked(true);
    setPeriodState(p);
  }, []);
  const [platform, setPlatform] = useState<PlatformFilter>("tiktok");

  useEffect(() => {
    const t = document.documentElement.getAttribute("data-palette") as ThemeName | null;
    if (t && THEMES.some((x) => x.id === t)) setThemeState(t);
    const g = document.documentElement.getAttribute("data-style") as StyleName | null;
    if (g && STYLES.some((x) => x.id === g)) setStyleState(g);
  }, []);

  const setStyle = useCallback((g: StyleName) => {
    setStyleState(g);
    document.documentElement.setAttribute("data-style", g);
    try {
      localStorage.setItem("cd-style", g);
    } catch {}
  }, []);

  const setTheme = useCallback((t: ThemeName) => {
    setThemeState(t);
    document.documentElement.setAttribute("data-palette", t);
    try {
      localStorage.setItem("cd-palette", t);
    } catch {}
  }, []);

  return (
    <Ctx.Provider value={{ theme, setTheme, style, setStyle, period, setPeriod, autoPeriod: setPeriodState, periodPicked, platform, setPlatform }}>
      {children}
    </Ctx.Provider>
  );
}

export function usePrefs() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs di luar PrefsProvider");
  return v;
}
