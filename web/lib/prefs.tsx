"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Period, PlatformFilter } from "./types";

export type ThemeName = "krem" | "putih" | "biru" | "hitam" | "feby";

export const THEMES: { id: ThemeName; label: string; swatch: [string, string, string] }[] = [
  { id: "krem", label: "Krem", swatch: ["#faf6ed", "#0549ac", "#212121"] },
  { id: "putih", label: "Putih", swatch: ["#ffffff", "#0549ac", "#212121"] },
  { id: "biru", label: "Biru", swatch: ["#faf6ed", "#0549ac", "#212121"] },
  { id: "hitam", label: "Hitam", swatch: ["#212121", "#faf6ed", "#0549ac"] },
  { id: "feby", label: "Feby", swatch: ["#faf6ed", "#ff5c9e", "#ffd23f"] },
];

interface Prefs {
  theme: ThemeName;
  setTheme: (t: ThemeName) => void;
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
  const [theme, setThemeState] = useState<ThemeName>("krem");
  const [period, setPeriodState] = useState<Period>(30);
  const [periodPicked, setPicked] = useState(false);
  const setPeriod = useCallback((p: Period) => {
    setPicked(true);
    setPeriodState(p);
  }, []);
  const [platform, setPlatform] = useState<PlatformFilter>("all");

  useEffect(() => {
    const t = document.documentElement.getAttribute("data-palette") as ThemeName | null;
    if (t && THEMES.some((x) => x.id === t)) setThemeState(t);
  }, []);

  const setTheme = useCallback((t: ThemeName) => {
    setThemeState(t);
    document.documentElement.setAttribute("data-palette", t);
    try {
      localStorage.setItem("cd-palette", t);
    } catch {}
  }, []);

  return (
    <Ctx.Provider value={{ theme, setTheme, period, setPeriod, autoPeriod: setPeriodState, periodPicked, platform, setPlatform }}>
      {children}
    </Ctx.Provider>
  );
}

export function usePrefs() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs di luar PrefsProvider");
  return v;
}
