"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Bubble } from "../charts/Bubble";
import { CalendarHeat } from "../charts/CalendarHeat";
import { ChartCard } from "../charts/ChartCard";
import { Diverging } from "../charts/Diverging";
import { Funnel } from "../charts/Funnel";
import { GoalRings } from "../charts/GoalRings";
import { Heatmap } from "../charts/Heatmap";
import { LineChart } from "../charts/LineChart";
import { Pyramid } from "../charts/Pyramid";
import { Ring } from "../charts/Ring";
import { Sparkline } from "../charts/Sparkline";
import { SplitBar } from "../charts/SplitBar";
import { StackedArea } from "../charts/StackedArea";
import { Cat } from "../ui/Brand";
import { Card, CardHead } from "../ui/Card";
import { CountUp } from "../ui/CountUp";
import { Delta } from "../ui/Delta";
import { Icon } from "../ui/Icon";
import { Insight } from "../ui/Insight";
import { Segmented } from "../ui/Segmented";
import { Filters, PageHeader } from "./PageHeader";
import { SaranCard } from "./SaranCard";
import {
  ageGender,
  audienceOf,
  bestTimes,
  calendarDays,
  consistency,
  engagement,
  funnel,
  milestones,
  monthGoals,
  peaks,
  platformShare,
  platformsOf,
  postsIn,
  retentionCompare,
  seriesByDay,
  sparkline,
  sum,
  totals,
  vsAverage,
} from "@/lib/data";
import { PROFILE } from "@/lib/demo";
import { dateOf, hasData } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth";
import { useLocal } from "@/lib/store";
import { EmptyData } from "./EmptyData";
import { BULAN_PANJANG as BULAN_ID } from "@/lib/cuan";
import { HARI, HARI_PANJANG, compact, duration, num, pct, shortDate } from "@/lib/format";
import { ringkasanMinggu, saranMingguIni } from "@/lib/insights";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import type { Daily } from "@/lib/types";

type Metric = "views" | "reach" | "interactions";
const METRIC_LABEL: Record<Metric, string> = { views: "Views", reach: "Jangkauan", interactions: "Interaksi" };
const x = (n: number) => `${n.toFixed(1).replace(".", ",")}×`;

function Kpi({ label, value, format, d, spark, k, note }: { label: string; value: number; format: (n: number) => string; d?: number; spark: number[]; k: string; note: string }) {
  return (
    <Card className="!p-4">
      <p className="text-[12.5px] font-medium text-ink-2">{label}</p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <CountUp value={value} format={format} className="whitespace-nowrap text-[22px] font-bold leading-none sm:text-[24px]" />
        {d !== undefined && <Delta value={d} />}
      </div>
      <div className="mt-2.5">
        <Sparkline values={spark} animKey={k} />
      </div>
      <p className="mt-1.5 text-[11.5px] leading-snug text-ink-2">{note}</p>
    </Card>
  );
}

export function RingkasanView() {
  const { period, platform } = usePrefs();
  const { ds } = useData();
  const { demo, session } = useAuth();
  const [profil] = useLocal("profil", { nama: demo ? PROFILE.name : "", email: "" });
  const nama = profil.nama || session?.user.email?.split("@")[0] || "kreator";
  const [metric, setMetric] = useState<Metric>("views");
  const k = `${period}-${platform}`;

  const D = useMemo(() => {
    const cur = totals(period, platform);
    const prev = period < 90 ? totals(period, platform, 1) : null;
    const posts = postsIn(period, platform);
    const posts90 = postsIn(90, platform);
    const bt = bestTimes(posts90);
    const avg90 = sum(posts90, (p) => p.views) / Math.max(1, posts90.length);
    const vids = posts90.filter((p) => p.durationSec && p.format !== "Video panjang");
    const shortV = vids.filter((p) => p.durationSec! <= 45);
    const longV = vids.filter((p) => p.durationSec! > 60);
    const comp = (ps: typeof vids) => sum(ps, (p) => p.completion ?? 0) / Math.max(1, ps.length);
    const target = platform === "all" ? PROFILE.weeklyTarget : Math.ceil(PROFILE.weeklyTarget / 2);
    const a = audienceOf(platform);
    const flat = a?.active.flat() ?? [];
    const peakHour = flat.length && Math.max(...flat) > 0 ? flat.indexOf(Math.max(...flat)) % 24 : null;
    const cal = calendarDays(platform);
    const vs = vsAverage(platform, 10);
    return {
      cur,
      prev,
      posts,
      saves: sum(posts, (p) => p.saves + p.shares),
      prevSaves: prev ? sum(postsIn(period, platform, 1), (p) => p.saves + p.shares) : 0,
      bt,
      btTimes: bt.best.v / Math.max(1, avg90),
      vids,
      shortComp: comp(shortV),
      longComp: comp(longV),
      target,
      cons: consistency(platform, 8, target),
      week: ringkasanMinggu(platform),
      saran: saranMingguIni(platform),
      fun: funnel(period, platform),
      share: platformShare(period),
      goals: monthGoals(platform),
      ret: retentionCompare(platform),
      a,
      peakHour,
      cal,
      postDays: cal.filter((c) => c.posts > 0).length,
      vs,
      above: vs.filter((v) => v.ratio >= 0).length,
      miles: milestones(platform),
      top: [...posts].sort((a, b) => b.views - a.views).slice(0, 6),
    };
  }, [period, platform, ds]);

  const line = useMemo(() => seriesByDay(period, platform, metric as keyof Daily), [period, platform, metric, ds]);
  const pk = useMemo(() => (metric === "views" ? peaks(period, platform) : []), [period, platform, metric, ds]);
  const dd = (a: number, b?: number) => (D.prev && b ? (a - b) / b : undefined);
  const sp = (key: keyof Daily) => sparkline(period, platform, key);
  const { cur, prev, week, goals, fun } = D;
  const lineTotal = line.series.reduce((acc, s) => acc + sum(s.values, (v) => v), 0);
  const leader = [...line.series].sort((a, b) => sum(b.values, (v) => v) - sum(a.values, (v) => v))[0];
  const leaky = fun.slice(1).map((s, i) => ({ s, rate: s.value / Math.max(1, fun[i].value) })).sort((a, b) => a.rate - b.rate)[0];
  const daysLeft = goals.daysInMonth - goals.dayOfMonth;
  const viewsNeed = Math.max(0, goals.views.target - goals.views.value) / Math.max(1, daysLeft);
  const views = D.share[0].parts;
  const fols = D.share[2].parts;
  const tt = (arr: typeof views, p: string) => arr.find((x) => x.platform === p)?.pct ?? 0;

  if (!hasData(platformsOf(platform)))
    return (
      <>
        <PageHeader title={`Halo, ${nama}`} sub="Dashboard-mu masih kosong. Mulai dengan impor data." />
        <Filters />
        <EmptyData platformName={platform === "all" ? undefined : PLATFORM_LABEL[platform]} />
      </>
    );

  return (
    <>
      <PageHeader title={`Halo, ${nama}`} sub="Ringkasan performa semua akunmu. Arahkan atau ketuk grafik untuk melihat angkanya." />
      <Filters />

      {/* ---------- Hero + target ---------- */}
      <div className="grid gap-3 lg:grid-cols-12">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-hero p-5 text-on-hero sm:p-6 lg:col-span-8"
        >
          <motion.span
            aria-hidden
            className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-on-hero/15"
            animate={{ scale: [1, 1.08, 1], rotate: [0, 8, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold uppercase tracking-wide opacity-80">Minggu ini · {shortDate(dateOf(ds.days - 7))} – {shortDate(dateOf(ds.days - 1))}</p>
              <h2 className="font-display mt-1 max-w-xl text-[22px] font-bold leading-snug sm:text-[26px]">{week.kalimat}</h2>
            </div>
            <Cat alive className="hidden h-16 w-20 shrink-0 text-on-hero sm:block" />
          </div>
          <div className="relative mt-4 grid grid-cols-3 gap-2 sm:gap-3">
            {[
              { l: "Views", v: week.cur.views, f: compact, d: week.d },
              { l: "Followers baru", v: week.cur.netFollowers, f: (n: number) => `+${compact(n)}` },
              { l: "Engagement", v: week.er, f: (n: number) => pct(n) },
            ].map((s) => (
              <div key={s.l} className="rounded-2xl bg-card px-3 py-2.5 text-ink">
                <p className="text-[11.5px] text-ink-2">{s.l}</p>
                <CountUp value={s.v} format={s.f} className="block text-[18px] font-bold sm:text-[22px]" />
                {s.d !== undefined && <Delta value={s.d} label="vs minggu lalu" />}
              </div>
            ))}
          </div>
          {D.saran[0] && (
            <Link href="/saran" className="relative mt-3 flex items-center gap-3 rounded-2xl border-2 border-on-hero/30 px-4 py-3 text-on-hero transition hover:bg-on-hero/10">
              <Icon name="spark" className="h-5 w-5 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-[11.5px] opacity-70">Fokus minggu ini</span>
                <span className="block truncate text-[14px] font-semibold">{D.saran[0].judul}</span>
              </span>
              <Icon name="arrow" className="h-4 w-4 shrink-0" />
            </Link>
          )}
        </motion.section>

        <Card className="lg:col-span-4">
          <CardHead title={`Target ${BULAN_ID[dateOf(ds.days - 1).getUTCMonth()]}`} sub={`Hari ke-${goals.dayOfMonth} dari ${goals.daysInMonth}`} />
          <GoalRings
            animKey={k}
            goals={[
              { label: "Views", value: goals.views.value, target: goals.views.target, display: `${compact(goals.views.value)} / ${compact(goals.views.target)}`, color: "var(--d-blue)" },
              { label: "Followers baru", value: goals.followers.value, target: goals.followers.target, display: `${num(goals.followers.value)} / ${num(goals.followers.target)}`, color: "var(--d-soft)" },
              { label: "Postingan", value: goals.posts.value, target: goals.posts.target, display: `${goals.posts.value} / ${goals.posts.target} post`, color: "var(--d-ink)" },
            ]}
          />
          <Insight>
            {viewsNeed > 0 ? (
              <>Butuh sekitar <b>{compact(viewsNeed)} views per hari</b> di {daysLeft} hari terakhir untuk mencapai target views.</>
            ) : (
              <>Target views bulan ini sudah tercapai. Pertahankan ritme posting.</>
            )}
          </Insight>
        </Card>
      </div>

      {/* ---------- KPI ---------- */}
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi k={k} label="Views" value={cur.views} format={compact} d={dd(cur.views, prev?.views)} spark={sp("views")} note={`± ${compact(cur.views / period)} per hari`} />
        <Kpi k={k} label="Jangkauan" value={cur.reach} format={compact} d={dd(cur.reach, prev?.reach)} spark={sp("reach")} note="Akun unik yang melihat" />
        <Kpi k={k} label="Engagement" value={cur.er} format={(n) => pct(n)} d={dd(cur.er, prev?.er)} spark={sp("interactions")} note="Interaksi dibagi views" />
        <Kpi k={k} label="Followers baru" value={cur.netFollowers} format={(n) => `+${compact(n)}`} d={dd(cur.netFollowers, prev?.netFollowers)} spark={sp("follows")} note={`${num(cur.follows)} follow, ${num(cur.unfollows)} unfollow`} />
        <Kpi k={k} label="Simpan & bagikan" value={D.saves} format={compact} d={D.prev ? (D.saves - D.prevSaves) / Math.max(1, D.prevSaves) : undefined} spark={sp("interactions")} note="Tanda konten dianggap berguna" />
        <Kpi k={k} label="Kunjungan profil" value={cur.profileVisits} format={compact} d={dd(cur.profileVisits, prev?.profileVisits)} spark={sp("profileVisits")} note={`${pct(cur.profileVisits / Math.max(1, cur.views), 1)} dari views`} />
      </div>

      {/* ---------- Tren + saran ---------- */}
      <div className="mt-3 grid gap-3 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-8"
          title={`${METRIC_LABEL[metric]} per hari`}
          sub="Tumpukan per platform, total di garis paling atas"
          right={
            <Segmented<Metric>
              size="sm"
              label="Metrik"
              value={metric}
              onChange={setMetric}
              options={[
                { value: "views", label: "Views" },
                { value: "reach", label: "Jangkauan" },
                { value: "interactions", label: "Interaksi" },
              ]}
            />
          }
          table={{ columns: ["Tanggal", ...line.series.map((s) => PLATFORM_LABEL[s.platform])], rows: line.labels.map((l, i) => [l, ...line.series.map((s) => num(s.values[i]))]) }}
        >
          <StackedArea
            animKey={`${k}${metric}`}
            ariaLabel={`Grafik ${METRIC_LABEL[metric]} per hari`}
            labels={line.labels}
            format={num}
            yFormat={compact}
            annotations={pk}
            series={line.series.map((s) => ({ key: s.platform, label: PLATFORM_LABEL[s.platform], color: PLATFORM_COLOR[s.platform], values: s.values }))}
          />
          <Insight>
            {leader && line.series.length > 1 ? (
              <>
                <b>{PLATFORM_LABEL[leader.platform]}</b> menyumbang {pct(sum(leader.values, (v) => v) / Math.max(1, lineTotal), 0)} {METRIC_LABEL[metric].toLowerCase()} periode ini.
                {pk[0] && <> Puncak tertinggi dipicu {pk[0].text}.</>}
              </>
            ) : (
              <>Total {compact(lineTotal)} {METRIC_LABEL[metric].toLowerCase()} dalam {period} hari.{pk[0] && <> Puncak tertinggi dipicu {pk[0].text}.</>}</>
            )}
          </Insight>
        </ChartCard>

        <Card className="lg:col-span-4">
          <CardHead
            title="Saran minggu ini"
            sub="Dihitung dari angka insight-mu"
            right={
              <Link href="/saran" className="flex items-center gap-1 text-[12.5px] font-semibold text-accent">
                Semua {D.saran.length} <Icon name="arrow" className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="space-y-2">
            {D.saran.slice(0, 4).map((s, i) => (
              <SaranCard key={s.id} s={s} i={i} compact />
            ))}
          </div>
        </Card>
      </div>

      {/* ---------- Corong, kontribusi, jam ---------- */}
      <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHead title="Dari views jadi followers" sub="Persen dari langkah sebelumnya" />
          <Funnel animKey={k} steps={fun} />
          <Insight>
            Dari 1.000 penonton, <b>{num((fun[1].value / Math.max(1, fun[0].value)) * 1000)}</b> berinteraksi dan <b>{num((fun[3].value / Math.max(1, fun[0].value)) * 1000)}</b> jadi followers. Paling banyak hilang di langkah <b>{leaky.s.label.toLowerCase()}</b>.
          </Insight>
        </Card>

        <Card>
          <CardHead title="Kontribusi tiap platform" sub={`${period} hari terakhir`} />
          <div className="space-y-4">
            {D.share.map((row) => (
              <div key={row.label}>
                <p className="mb-1.5 text-[12.5px] font-medium">{row.label}</p>
                <SplitBar animKey={k} parts={row.parts.map((p) => ({ label: PLATFORM_LABEL[p.platform], pct: p.pct, color: PLATFORM_COLOR[p.platform] }))} />
              </div>
            ))}
          </div>
          <Insight>
            TikTok memberi {pct(tt(views, "tiktok"), 0)} views tapi {pct(tt(fols, "tiktok"), 0)} follow baru; Instagram {pct(tt(views, "instagram"), 0)} views dan {pct(tt(fols, "instagram"), 0)} follow.
          </Insight>
        </Card>

        <ChartCard
          title="Jam terbaik posting"
          sub="Rata-rata views per hari dan jam unggah"
          table={{ columns: ["Hari", ...D.bt.blocks], rows: D.bt.grid.map((r, i) => [HARI[i], ...r.map((v) => (v ? compact(v) : "–"))]) }}
        >
          <Heatmap animKey={k} rows={HARI} cols={D.bt.blocks} values={D.bt.grid} format={(v) => (v ? `${compact(v)} views` : "belum ada post")} caption={(r, c, v) => `${r} ${c}: ${v}`} />
          <Insight>
            Postingan <b>{HARI_PANJANG[D.bt.best.d]} {D.bt.blocks[D.bt.best.b]}</b> rata-rata {x(D.btTimes)} views biasanya.
          </Insight>
        </ChartCard>
      </div>

      {/* ---------- Durasi vs retensi, vs rata-rata ---------- */}
      <div className="mt-3 grid gap-3 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHead title="Durasi vs ditonton sampai habis" sub="Tiap gelembung satu video, besar = views" />
          <ul className="mb-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-2">
            {platformsOf(platform).map((p) => (
              <li key={p} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: PLATFORM_COLOR[p] }} />
                {PLATFORM_LABEL[p]}
              </li>
            ))}
          </ul>
          <Bubble
            animKey={k}
            xMax={120}
            yMax={0.8}
            xLabel="Durasi"
            yLabel="Ditonton habis"
            xFormat={(v) => `${Math.round(v)} dtk`}
            yFormat={(v) => pct(v, 0)}
            refX={{ v: 45, label: "45 dtk" }}
            zone={{ x0: 0, x1: 45, y0: 0.4, y1: 0.8, label: "Zona emas: pendek & ditonton habis" }}
            points={D.vids.map((p) => ({
              id: p.id,
              x: p.durationSec!,
              y: p.completion ?? 0,
              size: p.views,
              color: PLATFORM_COLOR[p.platform],
              title: p.title,
              lines: [`${PLATFORM_LABEL[p.platform]} · ${duration(p.durationSec!)}`, `${compact(p.views)} views · ${pct(p.completion ?? 0, 0)} habis`],
            }))}
          />
          <Insight>
            Video ≤ 45 detik ditonton habis <b>{pct(D.shortComp, 0)}</b>, video di atas 60 detik hanya <b>{pct(D.longComp, 0)}</b>. Gelembung besar di zona emas = pola yang perlu diulang.
          </Insight>
        </Card>

        <Card className="lg:col-span-5">
          <CardHead title="10 postingan terakhir vs rata-rata" sub="Dibanding rata-rata views platformnya" />
          <Diverging
            animKey={k}
            format={(v) => `${v >= 0 ? "+" : "−"}${pct(Math.abs(v), 0)}`}
            items={D.vs.map((v) => ({ label: v.post.title, sub: `${PLATFORM_LABEL[v.post.platform]} · ${shortDate(dateOf(v.post.day))}`, value: v.ratio }))}
          />
          <Insight>
            <b>{D.above} dari 10</b> postingan terakhir di atas rata-rata. Biru = lebih tinggi, hitam = lebih rendah.
          </Insight>
        </Card>
      </div>

      {/* ---------- Kalender, konsistensi, retensi ---------- */}
      <div className="mt-3 grid gap-3 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHead title="Kalender posting 90 hari" sub="Arahkan ke kotak untuk melihat detail" />
          <CalendarHeat animKey={k} days={D.cal} />
          <Insight>
            Kamu posting di <b>{D.postDays} dari 90 hari</b>, rata-rata {(D.cal.reduce((a, c) => a + c.posts, 0) / 13).toFixed(1).replace(".", ",")} post per minggu.
          </Insight>
        </Card>

        <Card className="lg:col-span-3">
          <CardHead title="Konsistensi" sub={`Target ${D.target} post/minggu`} />
          <div className="flex justify-center">
            <Ring value={D.cons.rate} label={pct(D.cons.rate, 0)} sub={`${D.cons.hit}/8 minggu`} size={120} />
          </div>
          <div className="mt-3 flex h-16 items-end gap-1" role="img" aria-label="Post per minggu">
            {D.cons.weeks.map((w, i) => {
              const mx = Math.max(D.target, ...D.cons.weeks.map((q) => q.posts));
              return (
                <motion.span
                  key={`${w.week}${k}`}
                  title={`Minggu ${w.week}: ${w.posts} post`}
                  className="flex-1 rounded-t-[4px]"
                  style={{ background: w.posts >= D.target ? "var(--accent)" : "color-mix(in oklab, var(--seq) 30%, var(--card))" }}
                  initial={{ height: 0 }}
                  animate={{ height: `${(w.posts / mx) * 100}%` }}
                  transition={{ type: "spring", stiffness: 140, damping: 18, delay: i * 0.05 }}
                />
              );
            })}
          </div>
          <p className="mt-2 text-[11.5px] text-ink-2">Batang pekat = minggu yang mencapai target.</p>
        </Card>

        <ChartCard
          className="lg:col-span-4"
          title="Retensi: pendek vs panjang"
          sub="Rata-rata penonton yang bertahan"
          table={{ columns: ["Titik video", "≤ 30 dtk", "> 60 dtk"], rows: D.ret.short.map((v, i) => [`${i * 5}%`, `${Math.round(v)}%`, `${Math.round(D.ret.long[i])}%`]) }}
        >
          <LineChart
            animKey={k}
            height={200}
            ariaLabel="Retensi video pendek dan panjang"
            labels={D.ret.short.map((_, i) => `${i * 5}%`)}
            yMax={100}
            format={(n) => `${Math.round(n)}%`}
            series={[
              { key: "s", label: `≤ 30 dtk (${D.ret.nShort})`, color: "var(--d-blue)", values: D.ret.short },
              { key: "l", label: `> 60 dtk (${D.ret.nLong})`, color: "var(--d-ink)", values: D.ret.long },
            ]}
          />
          <Insight>
            Di tengah video, <b>{Math.round(D.ret.short[10])}%</b> penonton video pendek masih menonton, video panjang tinggal <b>{Math.round(D.ret.long[10])}%</b>.
          </Insight>
        </ChartCard>
      </div>

      {/* ---------- Audiens singkat, teratas, momen ---------- */}
      <div className="mt-3 grid gap-3 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHead
            title="Siapa penontonmu"
            sub="Umur × gender"
            right={
              <Link href="/audiens" className="flex items-center gap-1 text-[12.5px] font-semibold text-accent">
                Audiens <Icon name="arrow" className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {D.a && D.a.age.length ? <Pyramid animKey={k} rows={ageGender(D.a)} /> : <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Impor file audiens (umur, gender, kota) di menu Impor untuk melihat bagian ini.</p>}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(D.a?.cities ?? []).slice(0, 4).map((c) => (
              <span key={c.label} className="rounded-full bg-hl-soft px-2.5 py-1 text-[11.5px] font-medium text-hl">
                {c.label} {pct(c.pct, 0)}
              </span>
            ))}
          </div>
          {(D.peakHour !== null || D.a?.newViewers !== undefined) && (
            <Insight>
              {D.peakHour !== null && <>Paling aktif sekitar <b>jam {String(D.peakHour).padStart(2, "0")}.00</b>. </>}
              {D.a?.newViewers !== undefined && <>{pct(D.a.newViewers, 0)} penonton adalah orang baru.</>}
            </Insight>
          )}
        </Card>

        <Card className="lg:col-span-5">
          <CardHead
            title="Postingan teratas"
            sub={`${period} hari terakhir`}
            right={
              <Link href="/postingan" className="flex items-center gap-1 text-[12.5px] font-semibold text-accent">
                Semua <Icon name="arrow" className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <ol className="space-y-2">
            {D.top.map((p, i) => {
              const mx = D.top[0].views;
              return (
                <motion.li key={`${p.id}${k}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-3">
                  <span className="font-display w-5 text-center text-[16px] font-bold text-ink-2">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-[13px] font-medium">{p.title}</p>
                      <p className="tnum shrink-0 text-[13px] font-semibold">{compact(p.views)}</p>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-line/60">
                      <motion.div className="h-full rounded-full" style={{ background: PLATFORM_COLOR[p.platform] }} initial={{ width: 0 }} animate={{ width: `${(p.views / mx) * 100}%` }} transition={{ delay: 0.2 + i * 0.05, type: "spring", stiffness: 100, damping: 18 }} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-2">
                      {PLATFORM_LABEL[p.platform]} · {p.format} · ER {pct(engagement(p))} · {compact(p.saves)} simpan
                    </p>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </Card>

        <Card className="lg:col-span-3">
          <CardHead title="Momen penting" sub="90 hari terakhir" />
          <ol className="relative space-y-3 border-l-2 border-line pl-4">
            {D.miles.map((m, i) => (
              <motion.li key={`${m.title}${k}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="relative">
                <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-card bg-accent" />
                <p className="text-[11px] text-ink-2">{shortDate(dateOf(m.day))}</p>
                <p className="text-[13px] font-semibold leading-snug">{m.title}</p>
                <p className="text-[11.5px] text-ink-2">{m.sub}</p>
              </motion.li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}
