"use client";
import Link from "next/link";
import { KelengkapanBanner } from "./Kelengkapan";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { BarList } from "../charts/BarList";
import { Beeswarm } from "../charts/Beeswarm";
import { Bubble } from "../charts/Bubble";
import { Treemap } from "../charts/Treemap";
import { Insight } from "../ui/Insight";
import { ChartCard } from "../charts/ChartCard";
import { LineChart } from "../charts/LineChart";
import { SplitBar } from "../charts/SplitBar";
import { Card, CardHead } from "../ui/Card";
import { NumBar } from "../ui/Tabel";
import { CountUp } from "../ui/CountUp";
import { Icon } from "../ui/Icon";
import { Filters, PageHeader } from "./PageHeader";
import { engagement, median, postsIn, sum } from "@/lib/data";
import { dateOf, DS, hasData } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { platformsOf } from "@/lib/data";
import { EmptyData } from "./EmptyData";
import { PostGaleri, type Col } from "./PostGaleri";
import { Sampul } from "../ui/Sampul";
import { compact, duration, niceCeil, num, pct, rupiah, shortDate, dateY } from "@/lib/format";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import type { Post } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { useLocal } from "@/lib/store";
import { KONTEN, postDariLink, type Konten } from "@/lib/tugas";


const COLS: Col[] = [
  { key: "views", label: "Views", get: (p) => p.views, fmt: num },
  { key: "reach", label: "Jangkauan", get: (p) => p.reach, fmt: num },
  { key: "likes", label: "Suka", get: (p) => p.likes, fmt: num },
  { key: "comments", label: "Komentar", get: (p) => p.comments, fmt: num },
  { key: "shares", label: "Bagikan", get: (p) => p.shares, fmt: num },
  { key: "saves", label: "Simpan", get: (p) => p.saves, fmt: num },
  { key: "er", label: "ER", get: engagement, fmt: (n) => pct(n) },
  { key: "completion", label: "Ditonton habis", get: (p) => p.completion ?? -1, fmt: (n) => (n < 0 ? "–" : pct(n, 0)) },
  { key: "avgWatch", label: "Rata-rata tonton", get: (p) => p.avgWatchSec ?? -1, fmt: (n) => (n < 0 ? "–" : duration(n)) },
  { key: "followers", label: "Followers baru", get: (p) => p.newFollowers, fmt: num },
  { key: "visits", label: "Kunjungan profil", get: (p) => p.profileVisits, fmt: num },
  { key: "ctr", label: "CTR", get: (p) => p.ctr ?? -1, fmt: (n) => (n < 0 ? "–" : pct(n)), only: "youtube" },
];

const avg = (ps: Post[], f: (p: Post) => number) => (ps.length ? sum(ps, f) / ps.length : 0);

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
  // metrik yang tidak diberikan sumber datanya (mis. simpan & followers baru dari koneksi TikTok) tidak ditampilkan
  const { ds } = useData();
  const { demo } = useAuth();
  const [konten] = useLocal<Konten[]>("konten", demo ? KONTEN : []);
  const tugas = konten.find((k) => k.link && postDariLink([p], k.link));
  const sama = ds.posts.filter((x) => x.platform === p.platform);
  const ada = (f: (x: Post) => boolean) => sama.some(f);
  const metrics: [string, string][] = [["Views", num(p.views)]];
  if (ada((x) => x.reach !== x.views) && !ds.missing?.includes("reach")) metrics.push([p.platform === "tiktok" ? "Penonton unik" : "Jangkauan", num(p.reach)]);
  metrics.push(["Suka", num(p.likes)], ["Komentar", num(p.comments)], ["Bagikan", num(p.shares)]);
  if (ada((x) => x.saves > 0)) metrics.push(["Simpan", num(p.saves)]);
  metrics.push(["Engagement rate", pct(engagement(p))]);
  if (ada((x) => x.profileVisits > 0)) metrics.push(["Kunjungan profil", num(p.profileVisits)]);
  if (ada((x) => x.newFollowers > 0)) metrics.push([p.platform === "youtube" ? "Subscriber baru" : "Followers baru", num(p.newFollowers)]);
  if (p.avgWatchSec !== undefined) metrics.push(["Rata-rata ditonton", duration(p.avgWatchSec)]);
  if (p.completion !== undefined) metrics.push([p.platform === "youtube" ? "% ditonton" : "Ditonton sampai habis", pct(p.completion, 0)]);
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
                <span className="truncate">{tugas.alur === "endorse" ? `Endorse ${tugas.brand}` : "Dari Tugas"} · {tugas.title}</span>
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
        {p.retention && (
          <section className="mt-5">
            <h3 className="mb-1 text-[14px] font-semibold">Retensi penonton</h3>
            <p className="mb-2 text-[12px] text-ink-2">Porsi penonton yang masih menonton di tiap titik video.</p>
            <LineChart
              height={180}
              ariaLabel="Grafik retensi penonton"
              labels={p.retention.map((_, i) => (p.durationSec ? duration((p.durationSec * i) / 20) : `${i * 5}%`))}
              series={[{ key: "ret", label: "Masih menonton", color: PLATFORM_COLOR[p.platform], values: p.retention.map((v) => v * 100) }]}
              format={(n) => `${Math.round(n)}%`}
              yMax={100}
              area
            />
          </section>
        )}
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
  // Kolom yang tidak ada di file mana pun tidak ditampilkan (mis. TikTok Content.csv tanpa jangkauan/simpan/durasi)
  const ALWAYS = new Set(["views", "likes", "comments", "shares", "er"]);
  const cols = COLS.filter((c) => (!c.only || platform === c.only) && (ALWAYS.has(c.key) || (c.key === "reach" ? !ds.missing?.includes("reach") : posts.some((p) => c.get(p) > 0))));
  const videos = posts.filter((p) => p.durationSec && p.format !== "Video panjang");
  const showDur = videos.length >= 3;

  // Kalau formatnya cuma satu (mis. TikTok), bandingkan per topik supaya tidak jadi grafik satu batang.
  const byFormat = new Set(posts.map((p) => p.format)).size > 1;
  const groupKey = (p: Post) => (byFormat ? p.format : p.topic);
  const totalV = sum(posts, (p) => p.views) || 1;
  const groups = Array.from(new Set(posts.map(groupKey))).map((f) => {
    const ps = posts.filter((p) => groupKey(p) === f);
    const tot = sum(ps, (p) => p.views);
    return { label: f, n: ps.length, tot, avg: tot / ps.length, viewShare: tot / totalV, postShare: ps.length / posts.length };
  });
  const maxAvg = Math.max(1, ...groups.map((g) => g.avg));
  const tree = groups.map((g) => ({
    ...g,
    value: g.tot,
    heat: g.avg / maxAvg,
    lift: g.viewShare / g.postShare,
    lines: [`${g.n} postingan`, `${compact(g.tot)} views total`, `rata-rata ${compact(g.avg)} per postingan`],
  }));
  // Tiap postingan dibanding median platformnya sendiri.
  const medPf = new Map(Array.from(new Set(posts.map((p) => p.platform))).map((pf) => [pf, median(posts.filter((p) => p.platform === pf).map((p) => p.views))]));
  const swarm = posts.map((p) => {
    const ratio = p.views / Math.max(1, medPf.get(p.platform) ?? 1);
    return { id: p.id, ratio, color: PLATFORM_COLOR[p.platform], title: p.title, sub: `${compact(p.views)} views · ${ratio.toFixed(1).replace(".", ",")}× median · ${shortDate(dateOf(p.day))}` };
  });
  const hits = swarm.filter((x) => x.ratio >= 2);
  const flops = swarm.filter((x) => x.ratio <= 0.5);
  const buckets: [string, number, number][] = [["≤ 15 dtk", 0, 15], ["16–30 dtk", 16, 30], ["31–60 dtk", 31, 60], ["> 60 dtk", 61, 1e9]];
  const durs = buckets
    .map(([label, lo, hi]) => {
      const ps = videos.filter((p) => p.durationSec! >= lo && p.durationSec! <= hi);
      return { label, value: avg(ps, (p) => p.views), display: ps.length ? compact(avg(ps, (p) => p.views)) : "–", hint: `${label}: ${ps.length} video, ditonton habis ${pct(avg(ps, (p) => p.completion ?? 0), 0)}` };
    });
  const srcMap = new Map<string, number>();
  for (const p of posts) for (const s of p.sources) srcMap.set(s.label, (srcMap.get(s.label) ?? 0) + s.pct * p.views);
  const totalViews = sum(posts, (p) => p.views) || 1;
  const sources = [...srcMap.entries()].map(([label, v]) => ({ label, value: v / totalViews, display: pct(v / totalViews, 0) })).sort((a, b) => b.value - a.value).slice(0, 7);
  const maxStory = Math.max(0, ...DS.stories.map((s) => s.views));
  const maxKeluar = Math.max(0, ...DS.stories.map((s) => s.exits));

  const kpis: { label: string; value: number; format: (n: number) => string }[] =
    platform === "youtube"
      ? [
          { label: "Views", value: totalViews, format: compact },
          { label: "Waktu tonton (jam)", value: sum(posts, (p) => (p.views * (p.avgWatchSec ?? 0)) / 3600), format: (n) => num(n) },
          { label: "CTR impresi", value: avg(posts, (p) => p.ctr ?? 0), format: (n) => pct(n) },
          { label: "Subscriber baru", value: sum(posts, (p) => p.newFollowers), format: (n) => `+${compact(n)}` },
        ]
      : [
          { label: "Views", value: totalViews, format: compact },
          { label: "Rata-rata per post", value: avg(posts, (p) => p.views), format: compact },
          platform === "instagram"
            ? { label: "Simpan", value: sum(posts, (p) => p.saves), format: compact }
            : videos.some((p) => p.completion !== undefined)
              ? { label: "Ditonton habis", value: avg(videos, (p) => p.completion ?? 0), format: (n) => pct(n, 0) }
              : { label: "Engagement", value: avg(posts, engagement), format: (n) => pct(n) },
          { label: "Bagikan", value: sum(posts, (p) => p.shares), format: compact },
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
          <button onClick={() => setPeriod(ds.days > 90 && ds.days !== 365 ? ds.days : ds.days > 30 ? (ds.days > 90 ? 365 : 90) : 30)} className="ml-auto rounded-lg bg-[var(--btn)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--on-btn)]">Tampilkan semua ({semua})</button>
        </div>
      )}
      <KelengkapanBanner />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((x) => (
          <Stat key={x.label} {...x} />
        ))}
      </div>

      <PostGaleri key={k} posts={posts} cols={cols} med={medPf} onOpen={setOpen} />

      <Card className="mt-3">
        <CardHead title="Peta kualitas konten" sub="Views (skala log) vs engagement. Garis putus = median-mu. Besar = simpan + bagikan." />
        <ul className="mb-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-2">
          {ds.platforms.filter((p) => platform === "all" || p === platform).map((p) => (
            <li key={p} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: PLATFORM_COLOR[p] }} />
              {PLATFORM_LABEL[p]}
            </li>
          ))}
        </ul>
        {(() => {
          const vs = posts.map((p) => p.views).filter((v) => v > 0);
          const ers = posts.map(engagement).sort((a, b) => a - b);
          const mV = median(vs);
          const mE = median(ers);
          const yMax = niceCeil(Math.max(0.05, ers[Math.floor(ers.length * 0.97)] ?? 0.1) * 1.1);
          const kw = (p: Post) => (engagement(p) >= mE ? (p.views >= mV ? 1 : 0) : p.views >= mV ? 3 : 2);
          const n = [0, 1, 2, 3].map((q) => posts.filter((p) => kw(p) === q).length);
          const gems = posts.filter((p) => kw(p) === 0).sort((a, b) => engagement(b) - engagement(a));
          return (
            <>
              <Bubble
                animKey={k}
                height={320}
                xLog
                xMin={10 ** Math.floor(Math.log10(Math.max(1, Math.min(...vs))))}
                xMax={10 ** Math.ceil(Math.log10(Math.max(10, ...vs)))}
                yMax={yMax}
                xLabel="Views"
                yLabel="Engagement"
                xFormat={compact}
                yFormat={(v) => pct(v, 0)}
                refX={{ v: mV, label: `median ${compact(mV)}` }}
                refY={{ v: mE, label: `ER ${pct(mE)}` }}
                quadrants={[`Permata (${n[0]})`, `Bintang (${n[1]})`, `Evaluasi (${n[2]})`, `Ramai (${n[3]})`]}
                points={posts.map((p) => ({
                  id: p.id,
                  x: Math.max(p.views, 1),
                  y: Math.min(engagement(p), yMax),
                  size: p.saves + p.shares,
                  color: PLATFORM_COLOR[p.platform],
                  title: p.title,
                  lines: [`${PLATFORM_LABEL[p.platform]} · ${p.format}`, `${compact(p.views)} views · ER ${pct(engagement(p))}`, `${compact(p.saves)} simpan · ${compact(p.shares)} bagikan`],
                }))}
              />
              <div className="mt-3 grid grid-cols-2 gap-2 text-[12px] lg:grid-cols-4">
                {[
                  ["Permata", "ER di atas median, views di bawah. Penonton suka, tapi belum banyak yang lihat: unggah ulang di jam emas."],
                  ["Bintang", "Views dan ER di atas median. Pola yang perlu diulang."],
                  ["Ramai", "Views tinggi tapi jarang direspons. Perkuat ajakan komentar atau simpan."],
                  ["Evaluasi", "Keduanya di bawah median. Cek hook 3 detik pertama dan topiknya."],
                ].map(([t, d]) => (
                  <div key={t} className="rounded-xl border border-line p-2.5">
                    <p className="font-semibold">{t}</p>
                    <p className="text-ink-2">{d}</p>
                  </div>
                ))}
              </div>
              <Insight>
                {gems.length ? (
                  <>
                    <b>{gems.length} permata</b> siap diunggah ulang, misalnya “{gems[0].title.slice(0, 60)}” (ER {pct(engagement(gems[0]))}, {compact(gems[0].views)} views).
                  </>
                ) : (
                  <>Belum ada permata tersembunyi: postingan yang disukai juga sudah banyak ditonton.</>
                )}
              </Insight>
            </>
          );
        })()}
      </Card>

      <Card className="mt-3">
        <CardHead title="Seberapa sering kontenmu tembus?" sub="Tiap titik satu postingan, dibanding median views-mu sendiri. Kanan = di atas biasanya." />
        <ul className="mb-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-2">
          {ds.platforms.filter((p) => platform === "all" || p === platform).map((p) => (
            <li key={p} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: PLATFORM_COLOR[p] }} />
              {PLATFORM_LABEL[p]}
            </li>
          ))}
        </ul>
        <Beeswarm animKey={k} points={swarm} />
        <Insight>
          <b>{pct(hits.length / Math.max(1, swarm.length), 0)}</b> postinganmu tembus 2× median ({hits.length} dari {swarm.length}), {pct(flops.length / Math.max(1, swarm.length), 0)} di bawah setengahnya.{" "}
          {hits.length >= 2 ? (() => {
            const c = new Map<string, number>();
            for (const h of hits) { const pp = posts.find((p) => p.id === h.id); if (pp) c.set(groupKey(pp), (c.get(groupKey(pp)) ?? 0) + 1); }
            const [g, n] = [...c.entries()].sort((x, y) => y[1] - x[1])[0] ?? ["", 0];
            return n >= 2 ? <>Yang tembus paling banyak dari {byFormat ? "format" : "topik"} <b>{g}</b> ({n}).</> : null;
          })() : <>Makin banyak titik di zona kanan, makin konsisten kontenmu.</>}
        </Insight>
      </Card>

      <div className={`mt-3 grid gap-3 md:grid-cols-2 ${["", "md:!grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3"][1 + (showDur ? 1 : 0) + (sources.length ? 1 : 0)]}`}>
        <Card>
          <CardHead title={`Peta ${byFormat ? "format" : "topik"}`} sub="Luas = total views, warna pekat = rata-rata views per postingan" />
          <Treemap animKey={k} height={260} items={tree} />
          {tree.length > 1 && tree[0] && (
            <Insight>
              {(() => {
                const t = [...tree].sort((x, y) => y.lift - x.lift)[0];
                return t.lift > 1.15 ? (
                  <><b>{t.label}</b>: {pct(t.postShare, 0)} postingan, tapi menyumbang {pct(t.viewShare, 0)} views. Perbanyak yang ini.</>
                ) : (
                  <>Views tersebar rata antar {byFormat ? "format" : "topik"}; belum ada yang jauh lebih kuat.</>
                );
              })()}
            </Insight>
          )}
        </Card>
        {showDur && <ChartCard title="Durasi video" sub="Rata-rata views per panjang video" table={{ columns: ["Durasi", "Rata-rata views"], rows: durs.map((f) => [f.label, { v: f.value, t: f.display }]) }}>
          <BarList animKey={k} items={durs} />
          <Insight>Arahkan ke batang untuk melihat berapa persen yang ditonton sampai habis.</Insight>
        </ChartCard>}
        {sources.length > 0 && <ChartCard title="Sumber penonton" sub="Ditimbang dari views" table={{ columns: ["Sumber", "Porsi"], rows: sources.map((s) => [s.label, { v: s.value, t: s.display }]) }}>
          {sources.length ? <BarList animKey={k} items={sources} /> : <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">File ekspor yang kamu impor belum berisi sumber penonton (For You, Explore, Pencarian). Data ini ada di detail per video di aplikasi masing-masing.</p>}
          {sources[0] && (
            <Insight>
              <b>{sources[0].label}</b> membawa {sources[0].display} penonton. {sources.find((s) => s.label.includes("Pencarian")) ? `Pencarian ${sources.find((s) => s.label.includes("Pencarian"))!.display}: pakai kata kunci di caption dan teks layar.` : ""}
            </Insight>
          )}
        </ChartCard>}
      </div>

      {platform === "instagram" && DS.stories.length > 0 && (
        <Card className="mt-3 !p-0">
          <div className="p-4 pb-2 sm:p-5 sm:pb-2">
            <CardHead title="Story" sub="30 hari terakhir" />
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
                {[...DS.stories].reverse().map((s) => (
                  <tr key={s.id}>
                    <td className="pin">
                      <p className="max-w-[220px] truncate font-semibold">{s.title}</p>
                      <p className="text-[11px] text-ink-2">{dateY(dateOf(s.day))}</p>
                    </td>
                    {[s.views, s.reach, s.forward, s.back, s.exits, s.nextStory, s.replies, s.linkClicks, s.stickerTaps].map((v, i) => (
                      <td key={i} className="num">
                        {i === 0 ? <NumBar v={v} max={maxStory} puncak={v === maxStory}>{num(v)}</NumBar> : v ? <span className={i === 4 && v === maxKeluar ? "font-bold text-[#e5484d]" : ""}>{num(v)}</span> : <span className="text-ink-2">–</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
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
                    ["Rata-rata tonton", `${String(l.avgWatchMin).replace(".", ",")} mnt`],
                    ["Followers baru", num(l.newFollowers)],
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
