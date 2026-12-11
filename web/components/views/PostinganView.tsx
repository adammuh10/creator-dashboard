"use client";
import Link from "next/link";
import { KelengkapanBanner } from "./Kelengkapan";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { BarList } from "../charts/BarList";
import { SplitBar } from "../charts/SplitBar";
import { Card, CardHead } from "../ui/Card";
import { NumBar } from "../ui/Tabel";
import { CountUp } from "../ui/CountUp";
import { Icon } from "../ui/Icon";
import { Filters, PageHeader } from "./PageHeader";
import { Segmented } from "../ui/Segmented";
import { Insight } from "../ui/Insight";
import { postsIn, sum } from "@/lib/data";
import { dateOf, DS, hasData } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { platformsOf } from "@/lib/data";
import { EmptyData } from "./EmptyData";
import { PostGaleri, type Col } from "./PostGaleri";
import { Sampul } from "../ui/Sampul";
import { duration, num, pct, rupiah, dateY } from "@/lib/format";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import type { Post } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { useLocal } from "@/lib/store";
import { KONTEN, postDariLink, tautkanOtomatis, type Konten } from "@/lib/tugas";


const COLS: Col[] = [
  { key: "views", label: "Views", get: (p) => p.views, fmt: num },
  { key: "likes", label: "Suka", get: (p) => p.likes, fmt: num },
  { key: "comments", label: "Komentar", get: (p) => p.comments, fmt: num },
  { key: "shares", label: "Bagikan", get: (p) => p.shares, fmt: num },
  { key: "saves", label: "Simpan", get: (p) => (p.platform === "instagram" ? p.saves : -1), fmt: (n) => (n < 0 ? "–" : num(n)) },
  { key: "visits", label: "Kunjungan profil", get: (p) => p.profileVisits, fmt: num },
  { key: "ctr", label: "CTR", get: (p) => p.ctr ?? -1, fmt: (n) => (n < 0 ? "–" : pct(n)), only: "youtube" },
];


function Stat({ label, value, format }: { label: string; value: number; format: (n: number) => string }) {
  return (
    <Card className="!p-4">
      <p className="text-[12.5px] text-ink-2">{label}</p>
      <CountUp value={value} format={format} className="mt-1 block text-[22px] font-bold leading-tight" />
    </Card>
  );
}

function PostDetail({ p, onClose }: { p: Post; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const d = dateOf(p.day);
  // metrik yang tidak diberikan sumber datanya tidak ditampilkan; simpan hanya untuk Instagram
  const { ds } = useData();
  const { demo } = useAuth();
  const [simpanan] = useLocal<Konten[]>("konten", demo ? KONTEN : []);
  const konten = tautkanOtomatis(simpanan, ds.posts) ?? simpanan;
  const tugas = konten.find((k) => [k.link, k.link2].some((l) => l && postDariLink([p], l)));
  const sama = ds.posts.filter((x) => x.platform === p.platform);
  const ada = (f: (x: Post) => boolean) => sama.some(f);
  const metrics: [string, string][] = [["Views", num(p.views)]];
  metrics.push(["Suka", num(p.likes)], ["Komentar", num(p.comments)], ["Bagikan", num(p.shares)]);
  if (p.platform === "instagram" && ada((x) => x.saves > 0)) metrics.push(["Simpan", num(p.saves)]);
  if (ada((x) => x.profileVisits > 0)) metrics.push(["Kunjungan profil", num(p.profileVisits)]);
  if (p.impressions) metrics.push(["Impresi", num(p.impressions)], ["CTR impresi", pct(p.ctr!)]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end lg:items-stretch">
      <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-label={p.title}
        className="relative max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border-line bg-card p-5 pb-10 lg:max-h-none lg:w-[460px] lg:rounded-none lg:border-l"
        initial={{ y: "100%", x: 0 }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 380, damping: 40 }}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <Sampul p={p} className="aspect-[4/5] w-20 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-ink-2">
              {PLATFORM_LABEL[p.platform]} · {p.format}
              {p.durationSec ? ` · ${duration(p.durationSec)}` : ""} · {dateY(d)} {String(p.hour).padStart(2, "0")}.00
            </p>
            <h2 className="mt-0.5 text-[18px] font-bold leading-snug">{p.title}</h2>
            {p.link && (
              <a href={p.link} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-[12.5px] font-semibold text-link">
                Buka di {PLATFORM_LABEL[p.platform]} <Icon name="arrow" className="h-3.5 w-3.5 -rotate-45" />
              </a>
            )}
            {tugas && (
              <Link href="/tugas" className="mt-1.5 flex w-fit max-w-full items-center gap-1.5 rounded-full bg-hl-soft px-2.5 py-1 text-[11.5px] font-semibold">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--c1)]" />
                <span className="truncate">{tugas.alur === "endorse" ? `Endorse ${tugas.brand}` : "Dari To-do list"} · {tugas.title}</span>
              </Link>
            )}
          </div>
          <button onClick={onClose} aria-label="Tutup" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg hover:bg-line/50">
            <Icon name="x" />
          </button>
        </div>
        <dl className="grid grid-cols-2 gap-2">
          {metrics.map(([l, v], i) => (
            <motion.div key={l} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.025 }} className="rounded-xl bg-hl-soft p-2.5">
              <dt className="text-[11.5px] text-ink-2">{l}</dt>
              <dd className="tnum text-[16px] font-bold">{v}</dd>
            </motion.div>
          ))}
        </dl>
        {(p.followersShare !== undefined || p.sources.length > 0) && (
        <section className="mt-5">
          <h3 className="mb-2 text-[14px] font-semibold">Dari mana penontonnya</h3>
          {p.followersShare !== undefined && (
            <SplitBar
              parts={[
                { label: "Followers", pct: p.followersShare, color: "var(--d-blue)" },
                { label: "Bukan followers", pct: 1 - p.followersShare, color: "var(--d-ink)" },
              ]}
            />
          )}
          <div className="mt-4">
            <BarList items={p.sources.map((s) => ({ label: s.label, value: s.pct, display: pct(s.pct, 0) }))} />
          </div>
        </section>
        )}
      </motion.aside>
    </div>
  );
}

export function PostinganView() {
  const { period, platform, setPeriod } = usePrefs();
  const k = `${period}-${platform}`;
  const { ds } = useData();
  const posts = useMemo(() => postsIn(period, platform), [period, platform, ds]);
  const semua = useMemo(() => postsIn(ds.days, platform).length, [platform, ds]);
  const [open, setOpen] = useState<Post | null>(null);
  // Instagram: Story dipisah dari Reels/carousel (TikTok tidak punya Story)
  const [jenis, setJenis] = useState<"feed" | "story">("feed");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("jenis") === "story") setJenis("story");
  }, []);
  const story = platform === "instagram" && jenis === "story";
  // Kolom yang tidak ada di file mana pun tidak ditampilkan
  const ALWAYS = new Set(["views", "likes", "comments", "shares"]);
  const cols = COLS.filter((c) => (!c.only || platform === c.only) && (ALWAYS.has(c.key) || posts.some((p) => c.get(p) > 0)));

  // jumlah dari angka tiap postingan (sinkron akun / screenshot Konten / file Content), ditulis lengkap
  const kpis: { label: string; value: number; format: (n: number) => string }[] = [
    { label: `Views ${posts.length} postingan`, value: sum(posts, (p) => p.views), format: num },
    { label: "Suka", value: sum(posts, (p) => p.likes), format: num },
    { label: "Komentar", value: sum(posts, (p) => p.comments), format: num },
    platform === "instagram" && posts.some((p) => p.saves > 0)
      ? { label: "Simpan", value: sum(posts, (p) => p.saves), format: num }
      : { label: "Bagikan", value: sum(posts, (p) => p.shares), format: num },
  ];

  if (!hasData(platformsOf(platform)))
    return (
      <>
        <PageHeader title="Postingan" sub="Semua metrik insight per postingan dari data impormu." />
        <Filters />
        <EmptyData platformName={platform === "all" ? undefined : PLATFORM_LABEL[platform]} />
      </>
    );

  return (
    <>
      <PageHeader title="Postingan" sub="Semua postinganmu dengan sampul, kalender, dan tabel. Ketuk satu postingan untuk melihat detailnya." />
      <Filters />
      {semua > posts.length && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-card px-4 py-2.5 text-[13px]">
          <span>
            Menampilkan <b>{posts.length}</b> postingan dalam {period} hari terakhir. Ada <b>{semua - posts.length}</b> postingan lebih lama.
          </span>
          <button onClick={() => setPeriod(ds.days > 90 && ds.days !== 365 ? ds.days : ds.days > 30 ? (ds.days > 90 ? 365 : 90) : 30)} className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--on-btn)]"><Icon name="arrow" className="h-4 w-4 shrink-0" />Tampilkan semua ({semua})</button>
        </div>
      )}
      <KelengkapanBanner />
      {platform === "instagram" && (
        <div className="mb-3">
          <Segmented<"feed" | "story">
            label="Jenis konten Instagram"
            value={jenis}
            onChange={setJenis}
            options={[
              { value: "feed", label: "Reels & carousel" },
              { value: "story", label: `Story${DS.stories.length ? ` (${DS.stories.length})` : ""}` },
            ]}
          />
        </div>
      )}

      {story ? (
        <StoryView period={period} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {kpis.map((x) => (
              <Stat key={x.label} {...x} />
            ))}
          </div>
          <PostGaleri key={k} posts={posts} cols={cols} onOpen={setOpen} />
        </>
      )}

      {platform === "tiktok" && DS.lives.length > 0 && (
        <Card className="mt-3">
          <CardHead title="LIVE" sub="Sesi siaran langsung" />
          <div className="grid gap-3 md:grid-cols-3">
            {DS.lives.map((l) => (
              <div key={l.id} className="rounded-xl border border-line p-3">
                <p className="text-[13.5px] font-semibold">{l.title}</p>
                <p className="text-[11.5px] text-ink-2">{dateY(dateOf(l.day))} · {l.durationMin} menit</p>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[12px]">
                  {([
                    ["Views", num(l.views)],
                    ["Penonton unik", num(l.uniqueViewers)],
                    ["Puncak penonton", num(l.peak)],
                    ["Komentar", num(l.comments)],
                    ["Pemberi gift", num(l.gifters)],
                    ["Diamond", num(l.diamonds)],
                  ] as [string, string][]).map(([a, b]) => (
                    <div key={a} className="flex justify-between gap-2">
                      <dt className="text-ink-2">{a}</dt>
                      <dd className="tnum font-semibold">{b}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </Card>
      )}

      {platform === "youtube" && DS.revenue && (
        <Card className="mt-3">
          <CardHead title="Pendapatan YouTube (perkiraan)" sub="90 hari terakhir, dari YouTube Studio" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {([
              ["Perkiraan pendapatan", DS.revenue.revenue],
              ["RPM", DS.revenue.rpm],
              ["CPM", DS.revenue.cpm],
              ["YouTube Premium", DS.revenue.premium],
            ] as [string, number][]).map(([l, v]) => (
              <div key={l} className="rounded-xl bg-hl-soft p-3">
                <p className="text-[12px] text-ink-2">{l}</p>
                <CountUp value={v} format={rupiah} className="text-[18px] font-bold" />
              </div>
            ))}
          </div>
        </Card>
      )}

      <AnimatePresence>{open && <PostDetail p={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </>
  );
}

/* ---------- Story Instagram: terpisah dari Reels & carousel ---------- */
function StoryView({ period }: { period: number }) {
  const { ds } = useData();
  const akhir = ds.days - 1;
  const list = useMemo(() => DS.stories.filter((s) => s.day > akhir - period && s.day <= akhir).sort((a, b) => a.day - b.day), [period, ds]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!list.length)
    return (
      <Card>
        <CardHead title="Story" sub={`${period} hari terakhir`} />
        <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">
          Belum ada data Story di periode ini. Story datang dari sinkron akun Instagram atau file ekspor Story dari Meta Business Suite (Insight → Konten → Story → Ekspor). Story hanya tersimpan 24 jam di Instagram, jadi sinkron rutin supaya tidak hilang.
        </p>
      </Card>
    );
  const tot = (f: (s: (typeof list)[number]) => number) => list.reduce((a, s) => a + f(s), 0);
  const views = tot((s) => s.views);
  const maxV = Math.max(...list.map((s) => s.views));
  const maxKeluar = Math.max(...list.map((s) => s.exits));
  const top = [...list].sort((a, b) => b.views - a.views).slice(0, 4);
  const paling = (f: (s: (typeof list)[number]) => number) => [...list].sort((a, b) => f(b) - f(a))[0];
  const balas = paling((s) => s.replies);
  const klik = paling((s) => s.linkClicks);
  const keluar = paling((s) => s.exits / Math.max(1, s.views));
  const kpis = [
    { label: `Views ${list.length} story`, value: views, format: num },
    { label: "Rata-rata per story", value: Math.round(views / list.length), format: num },
    { label: "Balasan", value: tot((s) => s.replies), format: num },
    { label: "Klik link", value: tot((s) => s.linkClicks), format: num },
  ];
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((x) => (
          <Stat key={x.label} {...x} />
        ))}
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHead title="Views tiap story" sub={`Urut tanggal · ${period} hari terakhir · batang tertinggi = story terbaik`} />
          <div className="flex h-40 items-end gap-[3px]" role="img" aria-label="Views tiap story">
            {list.map((s, i) => (
              <motion.div
                key={s.id}
                title={`${s.title} · ${num(s.views)} views · ${dateY(dateOf(s.day))}`}
                className="min-w-[4px] flex-1 rounded-t-[4px]"
                style={{ background: s.views === maxV ? "var(--c1)" : "color-mix(in oklab, var(--seq) 55%, var(--card))" }}
                initial={{ height: 0 }}
                animate={{ height: `${(s.views / maxV) * 100}%` }}
                transition={{ delay: i * 0.015, type: "spring", stiffness: 120, damping: 18 }}
              />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-ink-2">
            <span>{dateY(dateOf(list[0].day))}</span>
            <span>{dateY(dateOf(list.at(-1)!.day))}</span>
          </div>
          <Insight>
            Story paling banyak dibalas: <b>{balas.title}</b> ({num(balas.replies)} balasan).
            {klik.linkClicks > 0 ? <> Paling banyak klik link: <b>{klik.title}</b> ({num(klik.linkClicks)}).</> : null} Paling banyak ditinggal: <b>{keluar.title}</b> ({num(keluar.exits)} keluar dari {num(keluar.views)} views).
          </Insight>
        </Card>
        <Card className="lg:col-span-5">
          <CardHead title="Story teratas" sub="Views terbanyak" />
          <ol className="grid grid-cols-2 gap-2.5">
            {top.map((s, i) => (
              <li key={s.id} className="min-w-0">
                <div className="relative aspect-[9/16] max-h-48 w-full overflow-hidden rounded-xl" style={{ background: `linear-gradient(165deg, ${PLATFORM_COLOR.instagram}, color-mix(in oklab, ${PLATFORM_COLOR.instagram} 35%, #f59e0b))` }}>
                  <div className="absolute inset-x-2 top-2 flex gap-0.5">
                    {[0, 1, 2].map((x) => (
                      <span key={x} className="h-0.5 flex-1 rounded-full bg-white/70" />
                    ))}
                  </div>
                  <p className="absolute inset-x-2 bottom-2 line-clamp-3 text-[12px] font-bold leading-snug text-white">{s.title}</p>
                  <span className="absolute right-2 top-4 rounded-full bg-black/55 px-1.5 text-[10.5px] font-bold text-white">#{i + 1}</span>
                </div>
                <p className="tnum mt-1 text-[12px] font-semibold">{num(s.views)} views</p>
                <p className="text-[11px] text-ink-2">{dateY(dateOf(s.day))} · {num(s.replies)} balasan</p>
              </li>
            ))}
          </ol>
        </Card>
      </div>
      <Card className="mt-3 !p-0">
        <div className="p-4 pb-2 sm:p-5 sm:pb-2">
          <CardHead title="Semua story" sub="Angka dari Instagram per story" />
        </div>
        <div className="max-h-[70vh] overflow-auto">
          <table className="tbl min-w-[860px]">
            <thead>
              <tr>
                {["Story", "Views", "Jangkauan", "Maju", "Kembali", "Keluar", "Story berikutnya", "Balasan", "Klik link", "Tap stiker"].map((h, i) => (
                  <th key={h} className={i ? "num" : "pin"}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...list].reverse().map((s) => (
                <tr key={s.id}>
                  <td className="pin">
                    <p className="max-w-[220px] truncate font-semibold">{s.title}</p>
                    <p className="text-[11px] text-ink-2">{dateY(dateOf(s.day))}</p>
                  </td>
                  {[s.views, s.reach, s.forward, s.back, s.exits, s.nextStory, s.replies, s.linkClicks, s.stickerTaps].map((v, i) => (
                    <td key={i} className="num">
                      {i === 0 ? <NumBar v={v} max={maxV} puncak={v === maxV}>{num(v)}</NumBar> : v ? <span className={i === 4 && v === maxKeluar ? "font-bold text-[#e5484d]" : ""}>{num(v)}</span> : <span className="text-ink-2">–</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
