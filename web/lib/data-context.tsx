"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { useAuth } from "./auth";
import { DEMO, setDataset, type Dataset, type Target } from "./dataset";
import { DEMO_PERIODE } from "./demo";
import { buildDataset, gabungAud, mergeDaily, mergePosts, type AudPart, type ImpAud, type ImpDaily, type ImpPost } from "./importer";
import { simpanSinkron, type AudMeta, type Periode } from "./periode";
import { useLocal } from "./store";
import type { Platform } from "./types";

export interface ImpLog {
  id: string;
  platform: Platform;
  file: string;
  kind: string;
  rows: number;
  at: string;
}

interface DataCtx {
  ds: Dataset;
  ready: boolean;
  empty: boolean;
  posts: ImpPost[];
  daily: ImpDaily[];
  aud: ImpAud;
  log: ImpLog[];
  setPosts: (f: (p: ImpPost[]) => ImpPost[]) => void;
  setDaily: (f: (p: ImpDaily[]) => ImpDaily[]) => void;
  setAud: (f: (p: ImpAud) => ImpAud) => void;
  setLog: (f: (p: ImpLog[]) => ImpLog[]) => void;
  /** angka total akun per rentang tanggal (dari screenshot) */
  periode: Periode[];
  setPeriode: (f: (p: Periode[]) => Periode[]) => void;
  audMeta: Partial<Record<Platform, AudMeta>>;
  setAudMeta: (f: (p: Partial<Record<Platform, AudMeta>>) => Partial<Record<Platform, AudMeta>>) => void;
  target: Target;
  setTarget: (t: Target) => void;
  /** gabungkan data dari akun terhubung atau file ke penyimpanan */
  gabung: (platform: Platform, d: { posts?: ImpPost[]; daily?: ImpDaily[]; aud?: AudPart; periode?: Periode[] }) => void;
}
const Ctx = createContext<DataCtx | null>(null);

/** Pengguna login: data dari impornya sendiri (awalnya kosong). Mode demo: data contoh. */
export function DataProvider({ children }: { children: React.ReactNode }) {
  const { demo } = useAuth();
  const [posts, setPosts, r1] = useLocal<ImpPost[]>("imp-posts", []);
  const [daily, setDaily, r2] = useLocal<ImpDaily[]>("imp-daily", []);
  const [aud, setAud, r3] = useLocal<ImpAud>("imp-aud", {});
  const [log, setLog] = useLocal<ImpLog[]>("imp-log", []);
  const [periodeSaya, setPeriodeSaya] = useLocal<Periode[]>("imp-periode", []);
  // akun demo: angka screenshot contoh sampai pengguna demo mengubahnya sendiri
  const periode = demo && !periodeSaya.length ? DEMO_PERIODE : periodeSaya;
  const setPeriode = useCallback((f: (p: Periode[]) => Periode[]) => setPeriodeSaya((l) => f(demo && !l.length ? DEMO_PERIODE : l)), [demo, setPeriodeSaya]);
  const [audMeta, setAudMeta] = useLocal<Partial<Record<Platform, AudMeta>>>("imp-aud-meta", {});
  const [target, setTarget] = useLocal<Target>("target", {});
  const ds = useMemo(() => (demo ? { ...DEMO, target } : { ...buildDataset(posts, daily, aud), target }), [demo, posts, daily, aud, target]);
  setDataset(ds); // dipakai fungsi di lib/data.ts selama render anak-anaknya
  const gabung = useCallback<DataCtx["gabung"]>(
    (platform, d) => {
      if (d.posts?.length) setPosts((l) => mergePosts(l, d.posts!));
      if (d.daily?.length) setDaily((l) => mergeDaily(l, d.daily!));
      if (d.aud) setAud((x) => ({ ...x, [platform]: gabungAud(x[platform], d.aud!) }));
      if (d.periode?.length) setPeriode((l) => d.periode!.reduce(simpanSinkron, l));
    },
    [setPosts, setDaily, setAud, setPeriode],
  );
  const empty = !ds.posts.length && !ds.daily.some((d) => d.views || d.followers || d.follows);
  return (
    <Ctx.Provider value={{ ds, ready: demo || (r1 && r2 && r3), empty, posts, daily, aud, log, setPosts, setDaily, setAud, setLog, periode, setPeriode, audMeta, setAudMeta, target, setTarget, gabung }}>{children}</Ctx.Provider>
  );
}

export function useData() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useData di luar DataProvider");
  return v;
}
