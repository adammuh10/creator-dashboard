"use client";
import { KelengkapanBanner } from "./Kelengkapan";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BarList } from "../charts/BarList";
import { ChartCard } from "../charts/ChartCard";
import { Gauge } from "../charts/Gauge";
import { Heatmap } from "../charts/Heatmap";
import { RadialClock, jamEmas } from "../charts/RadialClock";
import { Waffle } from "../charts/Waffle";
import { Segmented } from "../ui/Segmented";
import { LineChart } from "../charts/LineChart";
import { Pyramid } from "../charts/Pyramid";
import { SplitBar } from "../charts/SplitBar";
import { WorldMap } from "../charts/WorldMap";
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
const GENDER_COLORS = ["var(--c1)", "var(--c2)", "var(--c3)"];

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

/** Jam aktif followers: jam radial (rata-rata semua hari) atau peta panas hari × jam. */
function JamAktif({ active, posted, animKey }: { active: number[][]; posted: number[]; animKey: string }) {
  const [v, setV] = useState<"jam" | "hari">("jam");
  const perJam = HOURS.map((_, h) => active.reduce((s, r) => s + (r[h] ?? 0), 0) / Math.max(1, active.length));
  const mulai = jamEmas(perJam);
  const jendela = (h: number) => (h - mulai + 24) % 24 < 3;
  const total = posted.reduce((x, y) => x + y, 0);
  const pas = posted.reduce((x, n, h) => x + (jendela(h) || jendela(h + 1) || jendela(h + 2) ? n : 0), 0);
  const jj = (h: number) => `${String(h % 24).padStart(2, "0")}.00`;
  return (
    <Card className="mt-3">
      <CardHead
        title="Jam aktif followers vs jam kamu posting"
        sub="Kapan followers membuka aplikasi, dan apakah postinganmu sudah naik di jam itu"
        right={<Segmented size="sm" label="Tampilan jam aktif" value={v} onChange={setV} options={[{ value: "jam", label: "24 jam" }, { value: "hari", label: "Hari × jam" }]} />}
      />
      {v === "jam" ? (
        <RadialClock values={perJam} posted={total ? posted : undefined} animKey={animKey} />
      ) : (
        <Heatmap animKey={animKey} rows={HARI} cols={HOURS} values={active} colLabelEvery={3} format={(x) => `${pct(x, 0)} dari puncak`} caption={(r, c, x) => `${r} jam ${c}.00: ${x}`} />
      )}
      <Insight>
        Jam emas followers: <b>{jj(mulai)}–{jj(mulai + 3)}</b>.{" "}
        {total > 0
          ? pas / total >= 0.5
            ? <>{pas} dari {total} postinganmu sudah naik di jam itu atau 1–2 jam sebelumnya. Pertahankan.</>
            : <>Baru {pas} dari {total} postinganmu naik di jam itu atau 1–2 jam sebelumnya. Coba jadwalkan sekitar <b>{jj(mulai + 22)}</b>.</>
          : <>Unggah 1–2 jam sebelumnya supaya sudah terdistribusi saat mereka online.</>}
      </Insight>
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
    const posted = Array.from({ length: 24 }, () => 0);
    for (const p of postsIn(period, platform)) posted[p.hour] = (posted[p.hour] ?? 0) + 1;
    return { a, t, prev, fromFollowers, posted, growth: seriesByDay(period, platform, "follows"), followers: followersNow(platform) };
  }, [period, platform, ds]);
  const { a, t, prev, fromFollowers, posted, growth, followers } = d;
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
          {a?.gender.length ? <Waffle animKey={k} parts={a.gender.map((g, i) => ({ label: g.label, pct: g.pct, color: GENDER_COLORS[i] ?? "var(--c4)" }))} /> : <p className="text-[13px] text-ink-2">Belum ada. Impor file audiens jenis gender.</p>}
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

      {a && (a.cities.length > 0 || a.countries.length > 0) && (
        <Card className="mt-3">
          <CardHead title="Peta penonton" sub="Dari mana saja penontonmu. Arahkan atau ketuk negara, kota, atau ranking." />
          <WorldMap key={k} countries={a.countries} cities={a.cities} />
          {(a.countries.length > 0 || a.cities.length >= 3) && (
            <Insight>
              {a.countries.length > 0 && <>{pct(a.countries[0].pct, 0)} penonton dari {a.countries[0].label}. </>}
              {a.cities.length >= 3 && <>{a.cities[0].label}, {a.cities[1].label}, dan {a.cities[2].label} = {pct(a.cities[0].pct + a.cities[1].pct + a.cities[2].pct, 0)} penonton.</>}
            </Insight>
          )}
        </Card>
      )}

      {peak !== null && a && <JamAktif active={a.active} posted={posted} animKey={k} />}

      {(fromFollowers !== null || a?.newViewers !== undefined || tiktokInterests || yt?.languages) && (
        <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {(fromFollowers !== null || a?.newViewers !== undefined) && (
            <Card>
              {fromFollowers !== null && (
                <>
                  <CardHead title="Jangkauan ke luar followers" sub="Porsi views dari orang yang belum follow" />
                  <Gauge animKey={k} value={1 - fromFollowers} label="Bukan followers" sub={`${pct(fromFollowers, 0)} dari followers`} color="var(--c1)" />
                </>
              )}
              {a?.newViewers !== undefined && (
                <div className={fromFollowers !== null ? "mt-5" : ""}>
                  <CardHead title="Penonton baru" sub="Yang baru pertama kali menonton kontenmu" />
                  <Gauge animKey={k} value={a.newViewers} label="Penonton baru" sub={`${pct(1 - a.newViewers, 0)} penonton kembali`} color="var(--c2)" />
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
