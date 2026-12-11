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

/** Mode terang/gelap. "sistem" = ikut pengaturan perangkat. */
export type ModeName = "terang" | "gelap" | "sistem";
export const MODES: { id: ModeName; label: string }[] = [
  { id: "terang", label: "Terang" },
  { id: "gelap", label: "Gelap" },
  { id: "sistem", label: "Ikuti perangkat" },
];
const gelapSistem = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;
export function pasangMode(m: ModeName) {
  const gelap = m === "gelap" || (m === "sistem" && gelapSistem());
  if (gelap) document.documentElement.setAttribute("data-mode", "gelap");
  else document.documentElement.removeAttribute("data-mode");
}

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
  mode: ModeName;
  setMode: (m: ModeName) => void;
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

  const [mode, setModeState] = useState<ModeName>("terang");
  useEffect(() => {
    let m: ModeName = "terang";
    try {
      const x = localStorage.getItem("cd-mode") as ModeName | null;
      if (x && MODES.some((y) => y.id === x)) m = x;
    } catch {}
    setModeState(m);
    pasangMode(m);
  }, []);
  useEffect(() => {
    if (mode !== "sistem") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const ubah = () => pasangMode("sistem");
    mq.addEventListener("change", ubah);
    return () => mq.removeEventListener("change", ubah);
  }, [mode]);
  const setMode = useCallback((m: ModeName) => {
    setModeState(m);
    pasangMode(m);
    try {
      localStorage.setItem("cd-mode", m);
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
    <Ctx.Provider value={{ theme, setTheme, style, setStyle, mode, setMode, period, setPeriod, autoPeriod: setPeriodState, periodPicked, platform, setPlatform }}>
      {children}
    </Ctx.Provider>
  );
}

export function usePrefs() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs di luar PrefsProvider");
  return v;
}
