"use client";
import { motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { Icon } from "../ui/Icon";
import { Sampul } from "../ui/Sampul";
import { Segmented } from "../ui/Segmented";
import { sum } from "@/lib/data";
import { dateOf } from "@/lib/dataset";
import { HARI, dateY, duration, num } from "@/lib/format";
import { BULAN_PANJANG } from "@/lib/cuan";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { NumBar } from "../ui/Tabel";
import type { Platform, Post } from "@/lib/types";

export type Col = { key: string; label: string; get: (p: Post) => number; fmt: (n: number) => string; only?: Platform };
type Mode = "kartu" | "kalender" | "tabel";
type Urut = "baru" | "views" | "likes" | "comments" | "shares" | "saves";

function KartuPost({ p, onOpen, besar }: { p: Post; onOpen: () => void; besar?: boolean }) {
  return (
    <button type="button" onClick={onOpen} className="group flex w-full flex-col justify-start text-left">
      <Sampul p={p} className={`aspect-[4/5] rounded-xl transition group-hover:-translate-y-0.5 group-hover:shadow-md ${besar ? "rounded-2xl" : ""}`} />
      <p className="mt-1.5 text-[12.5px] font-semibold leading-snug group-hover:underline">{p.title}</p>
      <p className="tnum mt-0.5 [overflow-wrap:anywhere] text-[11.5px] text-ink-2">
        <b className="text-ink">{num(p.views)}</b> views · {dateY(dateOf(p.day))}
      </p>
    </button>
  );
}

function Sorotan({ posts, onOpen }: { posts: Post[]; onOpen: (p: Post) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const top = [...posts].sort((a, b) => b.views - a.views).slice(0, 10);
  if (top.length < 3) return null;
  const geser = (d: number) => ref.current?.scrollBy({ left: d * 360, behavior: "smooth" });
  return (
    <div className="mb-5">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[13.5px] font-semibold">Views terbanyak</p>
        <div className="hidden gap-1 sm:flex">
          <button type="button" aria-label="Geser ke kiri" onClick={() => geser(-1)} className="grid h-8 w-8 place-items-center rounded-full border border-line hover:bg-hl-soft"><Icon name="arrow" className="h-4 w-4 rotate-180" /></button>
          <button type="button" aria-label="Geser ke kanan" onClick={() => geser(1)} className="grid h-8 w-8 place-items-center rounded-full border border-line hover:bg-hl-soft"><Icon name="arrow" className="h-4 w-4" /></button>
        </div>
      </div>
      <div ref={ref} className="grid grid-cols-2 gap-3 sm:-mx-5 sm:flex sm:snap-x sm:snap-mandatory sm:overflow-x-auto sm:px-5 sm:pb-2 [scrollbar-width:thin]">
        {top.map((p, i) => (
          <motion.div key={p.id} className={`min-w-0 snap-start sm:w-[170px] sm:shrink-0 ${i >= 4 ? "max-sm:hidden" : ""}`} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
            <KartuPost p={p} besar onOpen={() => onOpen(p)} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Kalender({ posts, onOpen }: { posts: Post[]; onOpen: (p: Post) => void }) {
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
          <b className="text-ink">{isi.length}</b> postingan · <b className="text-ink">{num(sum(isi, (p) => p.views))}</b> views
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
                      <button key={p.id} type="button" onClick={() => onOpen(p)} title={`${p.title} · ${num(p.views)} views`} className={`w-full min-w-0 sm:w-[46%] sm:max-w-[54px] ${j ? "hidden sm:block" : ""}`}>
                        <Sampul p={p} teks={false} className="aspect-[4/5] rounded-md" />
                      </button>
                    ))}
                  </div>
                  <span className="tnum mt-0.5 hidden text-[10.5px] font-semibold sm:block">{num(v)}</span>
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
      </p>
    </div>
  );
}

function Tabel({ posts, cols, onOpen }: { posts: Post[]; cols: Col[]; onOpen: (p: Post) => void }) {
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 }>({ key: "views", dir: -1 });
  const all: Col[] = cols;
  const col = all.find((c) => c.key === sort.key) ?? all[0];
  const sorted = [...posts].sort((a, b) => (col.get(a) - col.get(b)) * sort.dir);
  const maks = Math.max(0, ...posts.map((p) => col.get(p)));
  return (
    <>
    {/* HP: urutkan lewat pilihan di atas, tiap postingan jadi kartu dengan semua angkanya */}
    <div className="sm:hidden">
      <div className="mb-2 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Segmented size="sm" label="Urutkan berdasarkan" value={col.key} onChange={(key) => setSort((s) => ({ key, dir: s.dir }))} options={all.map((c) => ({ value: c.key, label: c.label }))} />
        </div>
        <button type="button" onClick={() => setSort((s) => ({ ...s, dir: s.dir === 1 ? -1 : 1 }))} className="min-h-10 shrink-0 rounded-xl border border-line bg-card px-3 text-[13px] font-semibold" aria-label={sort.dir === -1 ? "Urutan: terbesar dulu. Ketuk untuk membalik" : "Urutan: terkecil dulu. Ketuk untuk membalik"}>
          {sort.dir === -1 ? "↓ Terbesar" : "↑ Terkecil"}
        </button>
      </div>
      <ul className="space-y-2">
        {sorted.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onOpen(p)} className="block w-full rounded-xl border border-line bg-card p-2.5 text-left">
              <span className="flex items-center gap-2.5">
                <Sampul p={p} teks={false} className="aspect-[4/5] w-10 shrink-0 rounded-md" />
                <span className="min-w-0">
                  <span className="line-clamp-2 block text-[13.5px] font-semibold leading-snug">{p.title}</span>
                  <span className="block text-[12px] text-ink-2">{PLATFORM_LABEL[p.platform]} · {p.format} · {dateY(dateOf(p.day))}</span>
                </span>
              </span>
              <span className="mt-2 grid grid-cols-3 gap-1.5">
                {all.map((c) => (
                  <span key={c.key} className={`min-w-0 rounded-lg px-2 py-1.5 ${c.key === col.key ? "bg-accent-soft" : "bg-hl-soft"}`}>
                    <span className="block truncate text-[12px] text-ink-2">{c.label}</span>
                    <span className={`tnum block text-[14px] ${c.key === col.key ? "font-bold" : "font-semibold"}`}>{c.fmt(c.get(p))}</span>
                  </span>
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
    <div className="-mx-4 hidden max-h-[70vh] overflow-auto sm:-mx-5 sm:block">
      <table className="tbl" style={{ minWidth: 300 + all.length * 92 }}>
        <thead>
          <tr>
            <th className="pin">Postingan</th>
            {all.map((c) => (
              <th key={c.key} className="num" aria-sort={sort.key === c.key ? (sort.dir === -1 ? "descending" : "ascending") : undefined}>
                <button type="button" onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? (s.dir === 1 ? -1 : 1) : -1 }))} className={`inline-flex items-center gap-1 uppercase ${sort.key === c.key ? "text-ink" : "hover:text-ink"}`}>
                  {c.label}
                  <span className={sort.key === c.key ? "" : "opacity-30"}>{sort.key === c.key && sort.dir === 1 ? "↑" : "↓"}</span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((p) => {
            return (
              <tr key={p.id} onClick={() => onOpen(p)} className="cursor-pointer">
                <td className="pin max-w-[300px]">
                  <div className="flex items-center gap-2.5">
                    <Sampul p={p} teks={false} className="aspect-[4/5] w-9 shrink-0 rounded-md" />
                    <div className="min-w-0">
                      <p className="[overflow-wrap:anywhere] font-semibold">{p.title}</p>
                      <p className="[overflow-wrap:anywhere] text-[11px] text-ink-2">{PLATFORM_LABEL[p.platform]} · {p.format} · {dateY(dateOf(p.day))}</p>
                    </div>
                  </div>
                </td>
                {all.map((c) => (
                  <td key={c.key} className="num">
                    {sort.key === c.key ? (
                      <NumBar v={c.get(p)} max={maks} warna={PLATFORM_COLOR[p.platform]} puncak={c.get(p) === maks}>{c.fmt(c.get(p))}</NumBar>
                    ) : (
                      c.fmt(c.get(p))
                    )}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    </>
  );
}

/** Semua postingan: kartu bersampul (default), kalender bulanan, atau tabel lengkap. */
export function PostGaleri({ posts, cols, onOpen }: { posts: Post[]; cols: Col[]; onOpen: (p: Post) => void }) {
  const [mode, setMode] = useState<Mode>("kartu");
  const [urut, setUrut] = useState<Urut>("baru");
  const [n, setN] = useState(20);
  const urutFn: Record<Urut, (a: Post, b: Post) => number> = {
    baru: (a, b) => b.day - a.day || b.hour - a.hour,
    views: (a, b) => b.views - a.views,
    likes: (a, b) => b.likes - a.likes,
    comments: (a, b) => b.comments - a.comments,
    shares: (a, b) => b.shares - a.shares,
    saves: (a, b) => b.saves - a.saves,
  };
  const list = [...posts].sort(urutFn[urut]);
  return (
    <Card className="mt-3">
      <CardHead
        title={`${posts.length} postingan`}
        sub={mode === "kartu" ? "Ketuk kartu untuk melihat detail. Angka sama dengan di aplikasinya." : mode === "kalender" ? "Kapan kamu posting dan hari mana yang paling ramai" : "Urutkan lewat pilihan di atas daftar (di laptop: klik judul kolom)"}
        right={<Segmented size="sm" label="Tampilan postingan" value={mode} onChange={setMode} options={[{ value: "kartu", label: "Kartu" }, { value: "kalender", label: "Kalender" }, { value: "tabel", label: "Tabel" }]} />}
      />
      {mode === "kartu" && (
        <>
          <Sorotan posts={posts} onOpen={onOpen} />
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[12px]">
            <span className="text-ink-2">Urutkan</span>
            {([["baru", "Terbaru"], ["views", "Views"], ["likes", "Suka"], ["comments", "Komentar"], ["shares", "Bagikan"], ...(posts.some((p) => p.platform === "instagram" && p.saves > 0) ? [["saves", "Simpan"]] : [])] as [Urut, string][]).map(([v, l]) => (
              <button key={v} type="button" onClick={() => setUrut(v)} className={`rounded-full border px-2.5 py-1 font-semibold ${urut === v ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line hover:bg-hl-soft"}`}>
                {l}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {list.slice(0, n).map((p) => (
              <KartuPost key={p.id} p={p} onOpen={() => onOpen(p)} />
            ))}
          </div>
          {list.length > n && (
            <button type="button" onClick={() => setN(n + 24)} className="mx-auto mt-4 block rounded-xl border border-line px-4 py-2 text-[13px] font-semibold hover:bg-hl-soft">
              Tampilkan lagi ({list.length - n} tersisa)
            </button>
          )}
        </>
      )}
      {mode === "kalender" && <Kalender posts={posts} onOpen={onOpen} />}
      {mode === "tabel" && <Tabel posts={posts} cols={cols} onOpen={onOpen} />}
    </Card>
  );
}
