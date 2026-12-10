"use client";
import { motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { Icon } from "../ui/Icon";
import { Sampul } from "../ui/Sampul";
import { Segmented } from "../ui/Segmented";
import { kali } from "../charts/Lollipop";
import { engagement, sum } from "@/lib/data";
import { dateOf } from "@/lib/dataset";
import { HARI, compact, dateY, duration, pct } from "@/lib/format";
import { BULAN_PANJANG } from "@/lib/cuan";
import { PLATFORM_LABEL } from "@/lib/platforms";
import type { Platform, Post } from "@/lib/types";

export type Col = { key: string; label: string; get: (p: Post) => number; fmt: (n: number) => string; only?: Platform };
type Mode = "kartu" | "kalender" | "tabel";
type Urut = "baru" | "views" | "kali" | "er" | "simpan";

function Lencana({ r }: { r: number }) {
  const tinggi = r >= 2;
  return (
    <span
      className={`tnum absolute right-1.5 top-1.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-bold ${tinggi ? "bg-[var(--c1)] text-[var(--on-c1)] ring-2 ring-card" : r >= 1 ? "bg-card/90 text-ink" : "bg-black/55 text-white"}`}
      title="Dibanding median views platformnya"
    >
      {kali(r)}
    </span>
  );
}

function KartuPost({ p, r, onOpen, besar, rank }: { p: Post; r: number; onOpen: () => void; besar?: boolean; rank?: number }) {
  return (
    <button type="button" onClick={onOpen} className="group flex w-full flex-col justify-start text-left">
      <Sampul p={p} className={`aspect-[4/5] rounded-xl transition group-hover:-translate-y-0.5 group-hover:shadow-md ${besar ? "rounded-2xl" : ""}`}>
        <Lencana r={r} />
        {rank !== undefined && (
          <span className="font-display absolute bottom-1.5 left-1.5 grid h-8 min-w-8 place-items-center rounded-full bg-[#1d1d1f] px-2 text-[16px] font-bold leading-none text-white ring-2 ring-white/70">
            {rank}
          </span>
        )}
        {p.durationSec ? <span className="tnum absolute bottom-1.5 right-1.5 rounded-md bg-black/55 px-1.5 py-0.5 text-[10.5px] font-semibold text-white">{duration(p.durationSec)}</span> : null}
      </Sampul>
      <p className="mt-1.5 line-clamp-2 text-[12.5px] font-semibold leading-snug group-hover:underline">{p.title}</p>
      <p className="mt-0.5 truncate text-[11px] text-ink-2">
        {PLATFORM_LABEL[p.platform]} · {p.format} · {dateY(dateOf(p.day))}
      </p>
      <p className="tnum mt-0.5 text-[11.5px]">
        <b>{compact(p.views)}</b> views · ER {pct(engagement(p))}
      </p>
    </button>
  );
}

function Sorotan({ posts, rx, onOpen }: { posts: Post[]; rx: (p: Post) => number; onOpen: (p: Post) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const top = [...posts].sort((a, b) => rx(b) - rx(a)).slice(0, 10);
  if (top.length < 3) return null;
  const geser = (d: number) => ref.current?.scrollBy({ left: d * 360, behavior: "smooth" });
  return (
    <div className="mb-5">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[13.5px] font-semibold">Paling tembus <span className="font-normal text-ink-2">· dibanding median-mu</span></p>
        <div className="hidden gap-1 sm:flex">
          <button type="button" aria-label="Geser ke kiri" onClick={() => geser(-1)} className="grid h-8 w-8 place-items-center rounded-full border border-line hover:bg-hl-soft"><Icon name="arrow" className="h-4 w-4 rotate-180" /></button>
          <button type="button" aria-label="Geser ke kanan" onClick={() => geser(1)} className="grid h-8 w-8 place-items-center rounded-full border border-line hover:bg-hl-soft"><Icon name="arrow" className="h-4 w-4" /></button>
        </div>
      </div>
      <div ref={ref} className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:-mx-5 sm:px-5 [scrollbar-width:thin]">
        {top.map((p, i) => (
          <motion.div key={p.id} className="w-[148px] shrink-0 snap-start sm:w-[170px]" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
            <KartuPost p={p} r={rx(p)} rank={i + 1} besar onOpen={() => onOpen(p)} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Kalender({ posts, rx, onOpen }: { posts: Post[]; rx: (p: Post) => number; onOpen: (p: Post) => void }) {
  const bulanAda = useMemo(() => {
    const s = new Map<string, { y: number; m: number }>();
    for (const p of posts) {
      const d = dateOf(p.day);
      s.set(`${d.getUTCFullYear()}-${d.getUTCMonth()}`, { y: d.getUTCFullYear(), m: d.getUTCMonth() });
    }
    return [...s.values()].sort((a, b) => a.y - b.y || a.m - b.m);
  }, [posts]);
  const [i, setI] = useState(bulanAda.length - 1);
  const bln = bulanAda[Math.min(Math.max(0, i), bulanAda.length - 1)];
  if (!bln) return <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Belum ada postingan di periode ini.</p>;
  const hari = new Date(Date.UTC(bln.y, bln.m + 1, 0)).getUTCDate();
  const awal = (new Date(Date.UTC(bln.y, bln.m, 1)).getUTCDay() + 6) % 7;
  const perTgl = new Map<number, Post[]>();
  for (const p of posts) {
    const d = dateOf(p.day);
    if (d.getUTCFullYear() === bln.y && d.getUTCMonth() === bln.m) perTgl.set(d.getUTCDate(), [...(perTgl.get(d.getUTCDate()) ?? []), p]);
  }
  const isi = [...perTgl.values()].flat();
  const maxV = Math.max(1, ...[...perTgl.values()].map((ps) => sum(ps, (p) => p.views)));
  const terbaik = [...perTgl.entries()].sort((a, b) => sum(b[1], (p) => p.views) - sum(a[1], (p) => p.views))[0];
  const kosongBeruntun = (() => {
    let best = 0, cur = 0;
    for (let t = 1; t <= hari; t++) { cur = perTgl.has(t) ? 0 : cur + 1; best = Math.max(best, cur); }
    return best;
  })();
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Bulan sebelumnya" disabled={i <= 0} onClick={() => setI(i - 1)} className="grid h-8 w-8 place-items-center rounded-full border border-line disabled:opacity-30"><Icon name="arrow" className="h-4 w-4 rotate-180" /></button>
          <p className="min-w-[140px] text-center text-[15px] font-bold">{BULAN_PANJANG[bln.m]} {bln.y}</p>
          <button type="button" aria-label="Bulan berikutnya" disabled={i >= bulanAda.length - 1} onClick={() => setI(i + 1)} className="grid h-8 w-8 place-items-center rounded-full border border-line disabled:opacity-30"><Icon name="arrow" className="h-4 w-4" /></button>
        </div>
        <p className="text-[12px] text-ink-2">
          <b className="text-ink">{isi.length}</b> postingan · <b className="text-ink">{compact(sum(isi, (p) => p.views))}</b> views
          {terbaik && <> · terbaik tgl <b className="text-ink">{terbaik[0]}</b></>}
          {kosongBeruntun >= 4 && <> · jeda terpanjang <b className="text-ink">{kosongBeruntun} hari</b></>}
        </p>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-ink-2">
        {HARI.map((h) => <span key={h} className="pb-1">{h}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: awal }, (_, k) => <span key={`k${k}`} />)}
        {Array.from({ length: hari }, (_, k) => {
          const t = k + 1;
          const ps = (perTgl.get(t) ?? []).sort((a, b) => b.views - a.views);
          const v = sum(ps, (p) => p.views);
          return (
            <div
              key={t}
              className={`relative min-h-[54px] rounded-lg border p-1 sm:min-h-[100px] sm:p-1.5 ${ps.length ? "border-line" : "border-dashed border-line/70"}`}
              style={ps.length ? { background: `color-mix(in oklab, var(--c1) ${Math.round(6 + (v / maxV) * 22)}%, var(--card))` } : undefined}
            >
              <span className={`text-[10.5px] font-semibold ${terbaik?.[0] === t ? "rounded bg-[var(--c1)] px-1 text-[var(--on-c1)]" : "text-ink-2"}`}>{t}</span>
              {ps.length > 0 && (
                <>
                  <div className="mt-0.5 flex gap-1">
                    {ps.slice(0, 2).map((p, j) => (
                      <button key={p.id} type="button" onClick={() => onOpen(p)} title={`${p.title} · ${compact(p.views)} views`} className={`w-full min-w-0 sm:w-[46%] sm:max-w-[54px] ${j ? "hidden sm:block" : ""}`}>
                        <Sampul p={p} teks={false} className="aspect-[4/5] rounded-md">
                          {rx(p) >= 2 && <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-[var(--c2)] ring-1 ring-card" />}
                        </Sampul>
                      </button>
                    ))}
                  </div>
                  <span className="tnum mt-0.5 hidden text-[10.5px] font-semibold sm:block">{compact(v)}</span>
                  {ps.length > 1 && <span className="absolute right-1 top-1 rounded-full bg-ink px-1 text-[9.5px] font-bold text-card sm:hidden">{ps.length}</span>}
                  {ps.length > 2 && <span className="absolute right-1.5 top-1 hidden text-[10px] font-semibold text-ink-2 sm:block">+{ps.length - 2}</span>}
                </>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-ink-2">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: "color-mix(in oklab, var(--c1) 28%, var(--card))" }} />Makin pekat = views hari itu makin banyak</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[var(--c2)]" />Tembus 2× median</span>
      </p>
    </div>
  );
}

function Tabel({ posts, cols, rx, onOpen }: { posts: Post[]; cols: Col[]; rx: (p: Post) => number; onOpen: (p: Post) => void }) {
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 }>({ key: "views", dir: -1 });
  const all: Col[] = [{ key: "kali", label: "× median", get: rx, fmt: kali }, ...cols];
  const col = all.find((c) => c.key === sort.key) ?? all[0];
  const sorted = [...posts].sort((a, b) => (col.get(a) - col.get(b)) * sort.dir);
  return (
    <div className="-mx-4 overflow-x-auto sm:-mx-5">
      <table className="w-full text-[12.5px]" style={{ minWidth: 300 + all.length * 86 }}>
        <thead>
          <tr className="border-b border-line text-[11.5px] uppercase tracking-wide text-ink-2">
            <th className="sticky left-0 z-10 bg-card px-4 py-2 text-left font-semibold sm:px-5">Postingan</th>
            {all.map((c) => (
              <th key={c.key} className="px-2 py-2 text-right font-semibold">
                <button onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? (s.dir === 1 ? -1 : 1) : -1 }))} className={`whitespace-nowrap uppercase ${sort.key === c.key ? "text-ink" : "hover:text-ink"}`}>
                  {c.label}
                  {sort.key === c.key ? (sort.dir === -1 ? " ↓" : " ↑") : ""}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((p) => {
            const r = rx(p);
            return (
              <tr key={p.id} onClick={() => onOpen(p)} className="group cursor-pointer border-b border-line/60 last:border-0">
                <td className="sticky left-0 z-10 max-w-[300px] bg-card px-4 py-2 group-hover:bg-hl-soft sm:px-5">
                  <div className="flex items-center gap-2.5">
                    <Sampul p={p} teks={false} className="aspect-[4/5] w-9 shrink-0 rounded-md" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{p.title}</p>
                      <p className="truncate text-[11px] text-ink-2">{PLATFORM_LABEL[p.platform]} · {p.format} · {dateY(dateOf(p.day))}</p>
                    </div>
                  </div>
                </td>
                {all.map((c) => (
                  <td key={c.key} className="tnum whitespace-nowrap px-2 py-2 text-right group-hover:bg-hl-soft">
                    {c.key === "kali" ? (
                      <span className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${r >= 2 ? "bg-[var(--c1)] text-[var(--on-c1)]" : r >= 1 ? "bg-accent-soft" : "text-ink-2"}`}>{kali(r)}</span>
                    ) : (
                      <span className={sort.key === c.key ? "font-semibold" : ""}>{c.fmt(c.get(p))}</span>
                    )}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Semua postingan: kartu bersampul (default), kalender bulanan, atau tabel lengkap. */
export function PostGaleri({ posts, cols, med, onOpen }: { posts: Post[]; cols: Col[]; med: Map<Platform, number>; onOpen: (p: Post) => void }) {
  const [mode, setMode] = useState<Mode>("kartu");
  const [urut, setUrut] = useState<Urut>("baru");
  const [n, setN] = useState(20);
  const rx = (p: Post) => p.views / Math.max(1, med.get(p.platform) ?? 1);
  const urutFn: Record<Urut, (a: Post, b: Post) => number> = {
    baru: (a, b) => b.day - a.day || b.hour - a.hour,
    views: (a, b) => b.views - a.views,
    kali: (a, b) => rx(b) - rx(a),
    er: (a, b) => engagement(b) - engagement(a),
    simpan: (a, b) => b.saves + b.shares - (a.saves + a.shares),
  };
  const list = [...posts].sort(urutFn[urut]);
  return (
    <Card className="mt-3">
      <CardHead
        title={`${posts.length} postingan`}
        sub={mode === "kartu" ? "Ketuk kartu untuk melihat detail. Lencana = views dibanding median-mu." : mode === "kalender" ? "Kapan kamu posting dan hari mana yang paling ramai" : "Klik judul kolom untuk mengurutkan"}
        right={<Segmented size="sm" label="Tampilan postingan" value={mode} onChange={setMode} options={[{ value: "kartu", label: "Kartu" }, { value: "kalender", label: "Kalender" }, { value: "tabel", label: "Tabel" }]} />}
      />
      {mode === "kartu" && (
        <>
          <Sorotan posts={posts} rx={rx} onOpen={onOpen} />
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[12px]">
            <span className="text-ink-2">Urutkan</span>
            {([["baru", "Terbaru"], ["views", "Views"], ["kali", "× median"], ["er", "Engagement"], ["simpan", "Simpan + bagikan"]] as [Urut, string][]).map(([v, l]) => (
              <button key={v} type="button" onClick={() => setUrut(v)} className={`rounded-full border px-2.5 py-1 font-semibold ${urut === v ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line hover:bg-hl-soft"}`}>
                {l}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {list.slice(0, n).map((p) => (
              <KartuPost key={p.id} p={p} r={rx(p)} onOpen={() => onOpen(p)} />
            ))}
          </div>
          {list.length > n && (
            <button type="button" onClick={() => setN(n + 24)} className="mx-auto mt-4 block rounded-xl border border-line px-4 py-2 text-[13px] font-semibold hover:bg-hl-soft">
              Tampilkan lagi ({list.length - n} tersisa)
            </button>
          )}
        </>
      )}
      {mode === "kalender" && <Kalender posts={posts} rx={rx} onOpen={onOpen} />}
      {mode === "tabel" && <Tabel posts={posts} cols={cols} rx={rx} onOpen={onOpen} />}
    </Card>
  );
}
