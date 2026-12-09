"use client";

import { IlLaporan } from "../ui/Ilustrasi";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { ChartCard } from "../charts/ChartCard";
import { StackedArea } from "../charts/StackedArea";
import { Card, CardHead } from "../ui/Card";
import { CountUp } from "../ui/CountUp";
import { Delta } from "../ui/Delta";
import { Insight } from "../ui/Insight";
import { btnCls } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { PageHeader } from "./PageHeader";
import { engagement, peaks, postsIn, range, seriesByDay, sum, totals } from "@/lib/data";
import { dateOf, hasData } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { EmptyData } from "./EmptyData";
import { compact, num, pct, shortDate, plusNum } from "@/lib/format";
import { saranMingguIni } from "@/lib/insights";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import type { Period } from "@/lib/types";

export function LaporanView() {
  const { ds } = useData();
  const opts: { value: Period; label: string; name: string }[] = [
    { value: 7, label: "Mingguan", name: "Laporan mingguan" },
    { value: 30, label: "Bulanan", name: "Laporan bulanan" },
    { value: 90, label: "3 bulan", name: "Laporan 3 bulan" },
    ...(ds.days >= 365 ? [{ value: 365, label: "Tahunan", name: "Laporan tahunan" }] : []),
  ];
  // Mulai dari periode terpendek yang ada isinya
  const [period, setPeriod] = useState<Period>(() => opts.find((o) => totals(o.value, "all").views > 0)?.value ?? 7);
  const D = useMemo(() => {
    const cur = totals(period, "all");
    const prev = totals(period, "all", 1);
    const posts = postsIn(period, "all");
    const r = range(period);
    return {
      cur,
      prev,
      posts,
      r,
      top: [...posts].sort((a, b) => b.views - a.views).slice(0, 5),
      line: seriesByDay(period, "all"),
      pk: peaks(period, "all", 1),
      per: ds.platforms.map((p) => ({ p, t: totals(period, p), tp: totals(period, p, 1) })),
      saran: saranMingguIni("all").slice(0, 3),
      er: posts.length ? sum(posts, engagement) / posts.length : 0,
    };
  }, [period, ds]);
  const miss = (m: "reach" | "profileVisits") => !!ds.missing?.includes(m);
  const rows: [string, number, number, (n: number) => string][] = [
    ["Views", D.cur.views, D.prev.views, compact],
    ...(miss("reach") ? [] : [["Jangkauan", D.cur.reach, D.prev.reach, compact] as [string, number, number, (n: number) => string]]),
    ["Interaksi", D.cur.interactions, D.prev.interactions, compact],
    ["Followers baru (bersih)", D.cur.netFollowers, D.prev.netFollowers, plusNum],
    ...(miss("profileVisits") ? [] : [["Kunjungan profil", D.cur.profileVisits, D.prev.profileVisits, num] as [string, number, number, (n: number) => string]]),
    ...(ds.demo ? [["Klik link di bio", D.cur.linkTaps, D.prev.linkTaps, num] as [string, number, number, (n: number) => string]] : []),
    ["Postingan", D.cur.posts, D.prev.posts, num],
  ];
  const label = opts.find((o) => o.value === period)?.name ?? "Laporan";
  const headline =
    D.cur.views === 0
      ? "Belum ada views di periode ini."
      : D.prev.views === 0
        ? `${compact(D.cur.views)} views dari ${D.cur.posts} postingan.`
        : `${compact(D.cur.views)} views, ${D.cur.views >= D.prev.views ? "naik" : "turun"} ${pct(Math.abs((D.cur.views - D.prev.views) / D.prev.views), 0)} dari periode sebelumnya.`;
  if (!hasData(ds.platforms))
    return (
      <>
        <PageHeader title="Laporan" sub="Laporan mingguan dan bulanan dari data impormu." />
        <EmptyData />
      </>
    );

  return (
    <>
      <PageHeader title="Laporan" sub="Ringkasan siap dibagikan ke brand atau disimpan sebagai catatan.">
        <button className={btnCls} onClick={() => window.print()}>Unduh PDF</button>
      </PageHeader>
      <div className="mb-4">
        <Segmented<Period> label="Periode laporan" value={period} onChange={setPeriod} options={opts.map(({ value, label }) => ({ value, label }))} />
      </div>
      <div className="print-area space-y-3">
        <motion.section key={period} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl bg-hero p-5 text-on-hero sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[12.5px] font-semibold opacity-80">{label} · {shortDate(dateOf(D.r.start))} – {shortDate(dateOf(D.r.end))} {dateOf(D.r.end).getUTCFullYear()}</p>
              <h2 className="font-display mt-1 max-w-2xl text-[24px] font-bold leading-snug sm:text-[30px]">
                {headline}
              </h2>
              <p className="mt-2 text-[14px] opacity-85">{D.top[0] ? `Konten terbaik: “${D.top[0].title}” (${compact(D.top[0].views)} views). ` : ""}Engagement rata-rata {pct(D.er)}.</p>
            </div>
            <IlLaporan className="hidden h-20 w-20 shrink-0 sm:block" />
          </div>
        </motion.section>

        <div className="grid gap-3 lg:grid-cols-12">
          <Card className="!p-0 lg:col-span-5">
            <div className="p-4 pb-1 sm:p-5 sm:pb-1">
              <CardHead title="Dibanding periode sebelumnya" />
            </div>
            <table className="w-full text-[13px]">
              <tbody>
                {rows.map(([l, c, p, f], i) => (
                  <motion.tr key={l} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="border-t border-line/70">
                    <td className="px-4 py-2 sm:px-5">{l}</td>
                    <td className="tnum px-2 py-2 text-right font-semibold"><CountUp value={c} format={f} /></td>
                    <td className="px-4 py-2 text-right sm:px-5">{p ? <Delta value={(c - p) / Math.abs(p)} /> : <span className="text-ink-2">–</span>}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </Card>
          <ChartCard className="lg:col-span-7" title="Views per hari" sub="Per platform" table={{ columns: ["Tanggal", ...D.line.series.map((s) => PLATFORM_LABEL[s.platform])], rows: D.line.labels.map((l, i) => [l, ...D.line.series.map((s) => num(s.values[i]))]) }}>
            <StackedArea animKey={`${period}`} ariaLabel="Views per hari" labels={D.line.labels} format={num} yFormat={compact} annotations={D.pk} series={D.line.series.map((s) => ({ key: s.platform, label: PLATFORM_LABEL[s.platform], color: PLATFORM_COLOR[s.platform], values: s.values }))} />
          </ChartCard>
        </div>

        <div className={`grid gap-3 ${D.per.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          {D.per.map(({ p, t, tp }) => (
            <Card key={p}>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ background: PLATFORM_COLOR[p] }} />
                <h3 className="text-[15px] font-semibold">{PLATFORM_LABEL[p]}</h3>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <CountUp value={t.views} format={compact} className="text-[24px] font-bold" />
                {tp.views > 0 && <Delta value={(t.views - tp.views) / tp.views} />}
              </div>
              <p className="text-[12.5px] text-ink-2">{t.posts} post · ER {pct(t.er)} · {plusNum(t.netFollowers)} followers</p>
            </Card>
          ))}
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <CardHead title="5 konten terbaik" />
            {!D.top.length && <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Belum ada postingan di periode ini. Coba periode yang lebih panjang.</p>}
            <ol className="space-y-2">
              {D.top.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3">
                  <span className="font-display w-5 text-[16px] font-bold text-ink-2">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium">{p.title}</p>
                    <p className="text-[11.5px] text-ink-2">{PLATFORM_LABEL[p.platform]} · ER {pct(engagement(p))} · {compact(p.shares)} bagikan</p>
                  </div>
                  <span className="tnum text-[13.5px] font-semibold">{compact(p.views)}</span>
                </li>
              ))}
            </ol>
          </Card>
          <Card>
            <CardHead title="Fokus periode berikutnya" sub="Dari Saran AI" />
            <ol className="space-y-2">
              {D.saran.map((s, i) => (
                <li key={s.id} className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-[12px] font-bold text-on-accent">{i + 1}</span>
                  <div>
                    <p className="text-[13.5px] font-semibold">{s.judul}</p>
                    <p className="text-[12px] text-ink-2">{s.aksi}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Insight>Laporan ini bisa diunduh sebagai PDF dan dikirim ke brand sebagai bukti performa.</Insight>
          </Card>
        </div>
      </div>
    </>
  );
}
