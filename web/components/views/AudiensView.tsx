"use client";
import { KelengkapanBanner } from "./Kelengkapan";

import Link from "next/link";
import { useMemo } from "react";
import { BarList } from "../charts/BarList";
import { ChartCard } from "../charts/ChartCard";
import { Heatmap } from "../charts/Heatmap";
import { LineChart } from "../charts/LineChart";
import { Pyramid } from "../charts/Pyramid";
import { SplitBar } from "../charts/SplitBar";
import { Card, CardHead } from "../ui/Card";
import { CountUp } from "../ui/CountUp";
import { Delta } from "../ui/Delta";
import { Insight } from "../ui/Insight";
import { EmptyData } from "./EmptyData";
import { Filters, PageHeader } from "./PageHeader";
import { useData } from "@/lib/data-context";
import { ageGender, audienceOf, followersNow, platformsOf, postsIn, seriesByDay, sum, totals } from "@/lib/data";
import { DS, hasData } from "@/lib/dataset";
import { HARI, compact, num, pct, pctSmart, plus } from "@/lib/format";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import type { Share } from "@/lib/types";

const shareItems = (s: Share[]) => s.map((x) => ({ label: x.label, value: x.pct, display: pctSmart(x.pct) }));
const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"));
const GENDER_COLORS = ["var(--d-blue)", "var(--d-ink)", "var(--d-soft)"];

function Kpi({ label, value, format, note, d }: { label: string; value: number | null; format: (n: number) => string; note: string; d?: number }) {
  return (
    <Card className="!p-4">
      <p className="text-[12.5px] text-ink-2">{label}</p>
      <div className="mt-1 flex items-baseline gap-2">
        {value === null ? <span className="text-[24px] font-bold">–</span> : <CountUp value={value} format={format} className="text-[24px] font-bold" />}
        {d !== undefined && value !== null && <Delta value={d} />}
      </div>
      <p className="text-[11.5px] text-ink-2">{note}</p>
    </Card>
  );
}

export function AudiensView() {
  const { period, platform } = usePrefs();
  const { ds } = useData();
  const k = `${period}-${platform}`;
  const d = useMemo(() => {
    const a = audienceOf(platform);
    const t = totals(period, platform);
    const prev = period * 2 <= ds.days ? totals(period, platform, 1) : null;
    const withShare = postsIn(period, platform).filter((p) => p.followersShare !== undefined);
    const fromFollowers = withShare.length ? sum(withShare, (p) => p.followersShare! * p.views) / Math.max(1, sum(withShare, (p) => p.views)) : null;
    return { a, t, prev, fromFollowers, growth: seriesByDay(period, platform, "follows"), followers: followersNow(platform) };
  }, [period, platform, ds]);
  const { a, t, prev, fromFollowers, growth, followers } = d;
  const ps = platformsOf(platform);

  if (!hasData(ps) && !a)
    return (
      <>
        <PageHeader title="Audiens" sub="Siapa yang menonton: umur, gender, lokasi, jam aktif, dan pertumbuhan followers." />
        <Filters />
        <EmptyData platformName={platform === "all" ? undefined : PLATFORM_LABEL[platform]} />
      </>
    );

  const flat = a?.active.flat() ?? [];
  const peak = flat.length && Math.max(...flat) > 0 ? flat.indexOf(Math.max(...flat)) % 24 : null;
  const topAge = a?.age.length ? [...a.age].sort((x, y) => y.pct - x.pct)[0] : null;
  const hasFollows = growth.series.some((s) => s.values.some((v) => v > 0));
  const tiktokInterests = ps.includes("tiktok") ? DS.audience.tiktok?.interests : undefined;
  const yt = ps.includes("youtube") ? DS.audience.youtube : undefined;

  return (
    <>
      <PageHeader title="Audiens" sub="Siapa yang menonton: umur, gender, lokasi, jam aktif, dan pertumbuhan followers." />
      <Filters />
      <KelengkapanBanner />

      <div className={`grid grid-cols-2 gap-3 ${fromFollowers === null ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
        <Kpi label="Total followers" value={followers > 0 ? followers : null} format={compact} note={followers > 0 ? "angka terbaru" : "impor file harian berisi total followers"} />
        <Kpi label="Followers baru" value={t.follows > 0 ? t.netFollowers : null} format={plus} d={prev && prev.netFollowers ? (t.netFollowers - prev.netFollowers) / Math.max(1, prev.netFollowers) : undefined} note={t.follows > 0 ? `${num(t.follows)} follow · ${num(t.unfollows)} unfollow` : "butuh file ekspor"} />
        <Kpi label="Penonton baru" value={a?.newViewers ?? null} format={(n) => pct(n, 0)} note={a?.newViewers !== undefined ? "sisanya penonton yang kembali" : "butuh file ekspor"} />
        {fromFollowers !== null && <Kpi label="Views dari non-followers" value={fromFollowers === null ? null : 1 - fromFollowers} format={(n) => pct(n, 0)} note={fromFollowers === null ? "butuh file ekspor" : "jangkauan ke orang baru"} />}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title="Follow baru per hari"
          sub="Jumlah akun yang mulai follow"
          table={{ columns: ["Tanggal", ...growth.series.map((s) => PLATFORM_LABEL[s.platform])], rows: growth.labels.map((l, i) => [l, ...growth.series.map((s) => num(s.values[i]))]) }}
        >
          {hasFollows ? (
            <LineChart
              animKey={k}
              ariaLabel="Grafik follow baru per hari"
              labels={growth.labels}
              format={num}
              yFormat={compact}
              area={growth.series.length === 1}
              series={growth.series.map((s) => ({ key: s.platform, label: PLATFORM_LABEL[s.platform], color: PLATFORM_COLOR[s.platform], values: s.values }))}
            />
          ) : (
            <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Belum ada follow per hari. Koneksi TikTok hanya memberi total followers; dashboard mencatatnya tiap sinkron, jadi grafik ini terisi seiring waktu. Untuk riwayat lama, upload file FollowerHistory dari TikTok Studio.</p>
          )}
        </ChartCard>
        <Card>
          <CardHead title="Gender" />
          {a?.gender.length ? <SplitBar animKey={k} parts={a.gender.map((g, i) => ({ label: g.label, pct: g.pct, color: GENDER_COLORS[i] ?? "var(--d-soft)" }))} /> : <p className="text-[13px] text-ink-2">Belum ada. Impor file audiens jenis gender.</p>}
          {a?.age.length ? (
            <div className="mt-5">
              <CardHead title="Umur × gender" sub={a.gender.length ? "Perkiraan dari porsi umur dan gender" : "Porsi umur"} />
              <Pyramid animKey={k} rows={ageGender(a)} />
            </div>
          ) : (
            <p className="mt-5 text-[12.5px] text-ink-2">Umur penonton belum ada di file yang diimpor. TikTok menyediakannya di tab Penonton (Viewers); Instagram dan YouTube di bagian Audiens.</p>
          )}
          {topAge && (
            <Insight>
              Kelompok terbesar: <b>{topAge.label} tahun</b> ({pct(topAge.pct, 0)}). Pakai contoh dan harga yang dekat dengan mereka.
            </Insight>
          )}
        </Card>
      </div>

      {(a?.cities.length || a?.countries.length) ? <div className={`mt-3 grid gap-3 ${a.cities.length && a.countries.length ? "md:grid-cols-2" : ""}`}>
        {a.cities.length > 0 && <ChartCard title="Kota teratas" table={{ columns: ["Kota", "Porsi"], rows: (a?.cities ?? []).map((c) => [c.label, pct(c.pct, 0)]) }}>
          <BarList animKey={k} items={shareItems(a.cities.slice(0, 10))} />
          {a && a.cities.length >= 3 && (
            <Insight>
              {a.cities[0].label}, {a.cities[1].label}, dan {a.cities[2].label} = {pct(a.cities[0].pct + a.cities[1].pct + a.cities[2].pct, 0)} penonton.
            </Insight>
          )}
        </ChartCard>}
        {a.countries.length > 0 && <ChartCard title="Negara teratas" table={{ columns: ["Negara", "Porsi"], rows: (a?.countries ?? []).map((c) => [c.label, pct(c.pct, 0)]) }}>
          <BarList animKey={k} items={shareItems(a.countries.slice(0, 10))} />
          <Insight>{pct(a.countries[0].pct, 0)} penonton dari {a.countries[0].label}.</Insight>
        </ChartCard>}
      </div> : null}

      {peak !== null && a && (
        <ChartCard className="mt-3" title="Jam aktif followers" sub="Kapan followers paling banyak membuka aplikasi" table={{ columns: ["Hari", ...HOURS], rows: a.active.map((r, i) => [HARI[i], ...r.map((v) => pct(v, 0))]) }}>
          <Heatmap animKey={k} rows={HARI} cols={HOURS} values={a.active} colLabelEvery={3} format={(v) => `${pct(v, 0)} dari puncak`} caption={(r, c, v) => `${r} jam ${c}.00: ${v}`} />
          <Insight>
            Followers paling ramai sekitar <b>jam {String(peak).padStart(2, "0")}.00</b>. Unggah 1–2 jam sebelumnya.
          </Insight>
        </ChartCard>
      )}

      {(fromFollowers !== null || a?.newViewers !== undefined || tiktokInterests || yt?.languages) && (
        <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {(fromFollowers !== null || a?.newViewers !== undefined) && (
            <Card>
              {fromFollowers !== null && (
                <>
                  <CardHead title="Followers vs bukan" sub="Porsi views dari followers" />
                  <SplitBar animKey={k} parts={[{ label: "Followers", pct: fromFollowers, color: "var(--d-blue)" }, { label: "Bukan followers", pct: 1 - fromFollowers, color: "var(--d-ink)" }]} />
                </>
              )}
              {a?.newViewers !== undefined && (
                <div className={fromFollowers !== null ? "mt-5" : ""}>
                  <CardHead title="Penonton baru vs kembali" />
                  <SplitBar animKey={k} parts={[{ label: "Baru", pct: a.newViewers, color: "var(--d-blue)" }, { label: "Kembali", pct: 1 - a.newViewers, color: "var(--d-ink)" }]} />
                </div>
              )}
            </Card>
          )}
          {tiktokInterests && (
            <Card>
              <CardHead title="Minat followers TikTok" sub="Topik yang juga mereka tonton" />
              <ul className="flex flex-wrap gap-2">
                {tiktokInterests.map((x) => (
                  <li key={x} className="rounded-full bg-accent-soft px-3 py-1 text-[12.5px] font-medium text-accent">{x}</li>
                ))}
              </ul>
            </Card>
          )}
          {yt?.languages && (
            <Card>
              <CardHead title="YouTube" sub="Bahasa subtitle dan waktu tonton subscriber" />
              <BarList animKey={k} items={shareItems(yt.languages)} />
              {yt.subscriberWatch !== undefined && (
                <div className="mt-4">
                  <SplitBar animKey={k} parts={[{ label: "Dari subscriber", pct: yt.subscriberWatch, color: "var(--d-blue)" }, { label: "Bukan subscriber", pct: 1 - yt.subscriberWatch, color: "var(--d-ink)" }]} />
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {!a && (
        <Card className="mt-3">
          <CardHead title="Data audiens belum ada" sub="Koneksi TikTok tidak membagikan umur, gender, dan lokasi. Ambil dari file audiens, atau hubungkan Instagram." />
          <p className="text-[13.5px]">Ekspor bagian audiens/penonton dari TikTok Studio, Meta Business Suite, atau YouTube Studio, lalu upload di <Link href="/impor" className="font-semibold text-accent">Impor data</Link>. Jenis file dikenali otomatis.</p>
        </Card>
      )}
    </>
  );
}
