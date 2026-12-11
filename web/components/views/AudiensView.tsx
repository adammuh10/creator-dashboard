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
import { MirrorBars, type MirrorBucket } from "../charts/MirrorBars";
import { SplitBar } from "../charts/SplitBar";
import { WorldMap } from "../charts/WorldMap";
import { Card, CardHead } from "../ui/Card";
import { CountUp } from "../ui/CountUp";
import { Delta } from "../ui/Delta";
import { Insight } from "../ui/Insight";
import { EmptyData } from "./EmptyData";
import { Filters, PageHeader } from "./PageHeader";
import { useData } from "@/lib/data-context";
import { audienceOf, banding, followersNow, hariAda, jenisFollow, platformsOf, postsIn, seriesByDay, sum, totals } from "@/lib/data";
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

const jj = (h: number) => `${String(((h % 24) + 24) % 24).padStart(2, "0")}.00`;

/** Per hari: strip 24 jam + jam unggah yang disarankan (1 jam sebelum jendela teramai hari itu). */
function JadwalHarian({ active }: { active: number[][] }) {
  const max = Math.max(...active.flat(), 0.0001);
  // hanya hari yang benar-benar ada datanya (hari lain tidak dikarang)
  const rows = HARI.map((h, d) => {
    const v = active[d] ?? [];
    const s = jamEmas(v);
    return { h, v, s, skor: (v[s] ?? 0) + (v[(s + 1) % 24] ?? 0) + (v[(s + 2) % 24] ?? 0) };
  }).filter((r) => r.v.some((x) => x > 0));
  const top = [...rows].sort((a, b) => b.skor - a.skor)[0];
  return (
    <div>
      <p className="text-[13px] font-semibold">Jam unggah terbaik per hari</p>
      <p className="mb-2 text-[11.5px] text-ink-2">Satu jam sebelum followers paling ramai hari itu</p>
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.h} className="grid grid-cols-[34px_1fr_auto] items-center gap-2">
            <span className={`text-[12px] ${r === top ? "font-bold" : "text-ink-2"}`}>{r.h}</span>
            <span className="flex h-4 gap-px overflow-hidden rounded-[4px]" aria-hidden>
              {Array.from({ length: 24 }, (_, j) => {
                const di = (j - r.s + 24) % 24 < 3;
                return <span key={j} className="flex-1" style={{ background: di ? "var(--c1)" : `color-mix(in oklab, var(--c3) ${Math.round(15 + ((r.v[j] ?? 0) / max) * 70)}%, var(--card))` }} />;
              })}
            </span>
            <span className={`tnum rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold ${r === top ? "bg-[var(--c1)] text-[var(--on-c1)]" : "bg-hl-soft"}`}>{jj(r.s - 1)}</span>
          </li>
        ))}
      </ul>
      <div className="ml-[42px] mr-12 mt-1 flex justify-between text-[10px] text-ink-2"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
    </div>
  );
}

/** Jam aktif followers: jam radial + jadwal per hari + ringkasan postinganmu, atau peta panas hari × jam. */
function JamAktif({ active, posted, animKey }: { active: number[][]; posted: number[]; animKey: string }) {
  const [v, setV] = useState<"jam" | "hari">("jam");
  const berisi = active.map((r, d) => ({ r, d })).filter((x) => x.r.some((v) => v > 0));
  const perJam = HOURS.map((_, h) => berisi.reduce((s, x) => s + (x.r[h] ?? 0), 0) / Math.max(1, berisi.length));
  const mulai = jamEmas(perJam);
  const jendela = (h: number) => (h - mulai + 24) % 24 < 3;
  const total = posted.reduce((x, y) => x + y, 0);
  const pas = posted.reduce((x, n, h) => x + (jendela(h) || jendela(h + 1) || jendela(h + 2) ? n : 0), 0);
  const seringJam = total ? posted.indexOf(Math.max(...posted)) : null;
  const maxJ = Math.max(...perJam, 0.0001);
  const top3 = perJam.map((x, h) => ({ h, x })).sort((a, b) => b.x - a.x).slice(0, 3);
  const sepi = perJam.map((x, h) => ({ h, x })).sort((a, b) => a.x - b.x)[0];
  return (
    <Card className="mt-3">
      <CardHead
        title="Jam aktif followers vs jam kamu posting"
        sub={berisi.length < 7 ? `Dari ${berisi.length} hari yang ada datanya: ${berisi.map((x) => HARI[x.d]).join(", ")}` : "Kapan followers membuka aplikasi, dan apakah postinganmu sudah naik di jam itu"}
        right={<Segmented size="sm" label="Tampilan jam aktif" value={v} onChange={setV} options={[{ value: "jam", label: "24 jam" }, { value: "hari", label: "Hari × jam" }]} />}
      />
      {v === "jam" ? (
        <div className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-[minmax(240px,280px)_1fr_minmax(220px,0.85fr)]">
          <RadialClock values={perJam} posted={total ? posted : undefined} animKey={animKey} />
          <JadwalHarian active={active} />
          <div className="space-y-4 md:col-span-2 xl:col-span-1">
            <div className="rounded-2xl bg-[var(--c1)] p-4 text-[var(--on-c1)]">
              <p className="text-[11.5px] font-semibold uppercase tracking-wide opacity-80">Jam emas followers</p>
              <p className="font-display text-[30px] font-bold leading-tight">{jj(mulai)}–{jj(mulai + 3)}</p>
              <p className="text-[12.5px] opacity-90">Unggah sekitar <b>{jj(mulai - 1)}</b> supaya sudah tersebar saat mereka online.</p>
            </div>
            {total > 0 && (
              <div>
                <div className="flex items-baseline justify-between text-[12.5px]">
                  <span className="font-semibold">Postinganmu yang pas waktunya</span>
                  <span className="tnum font-bold">{pas}/{total}</span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[var(--grid)]">
                  <div className="h-full rounded-full bg-[var(--c2)]" style={{ width: `${(pas / total) * 100}%` }} />
                </div>
                {seringJam !== null && <p className="mt-1 text-[11.5px] text-ink-2">Paling sering kamu posting jam {jj(seringJam)}.</p>}
              </div>
            )}
            <div>
              <p className="mb-1.5 text-[12.5px] font-semibold">Jam teramai</p>
              <ul className="space-y-1">
                {top3.map((t, i) => (
                  <li key={t.h} className="grid grid-cols-[18px_44px_1fr] items-center gap-2 text-[12px]">
                    <span className="font-bold text-ink-2">{i + 1}</span>
                    <span className="tnum font-semibold">{jj(t.h)}</span>
                    <span className="h-2 rounded-full bg-[var(--c3)]" style={{ width: `${(t.x / maxJ) * 100}%` }} />
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-[11.5px] text-ink-2">Paling sepi sekitar {jj(sepi.h)}: hindari unggah di jam ini.</p>
            </div>
          </div>
        </div>
      ) : (
        <Heatmap animKey={animKey} rows={berisi.map((x) => HARI[x.d])} cols={HOURS} values={berisi.map((x) => x.r)} colLabelEvery={3} format={(x) => `${pct(x, 0)} dari puncak`} caption={(r, c, x) => `${r} jam ${c}.00: ${x}`} />
      )}
      <Insight>
        {total > 0
          ? pas / total >= 0.5
            ? <>{pas} dari {total} postinganmu sudah naik di jam emas atau 1–2 jam sebelumnya. Pertahankan.</>
            : <>Baru {pas} dari {total} postinganmu naik di jam emas atau 1–2 jam sebelumnya. Coba jadwalkan sekitar <b>{jj(mulai - 1)}</b>, atau pakai jam per hari di atas.</>
          : <>Unggah 1–2 jam sebelum jam emas supaya sudah terdistribusi saat mereka online.</>}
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
    const growth = seriesByDay(period, platform, "follows");
    const unf = seriesByDay(period, platform, "unfollows");
    const n = growth.labels.length;
    // paling banyak ±26 batang supaya tidak meluber: harian → 3 hari → mingguan → bulanan
    const size = n <= 14 ? 1 : n <= 42 ? 3 : n <= 182 ? 7 : 30;
    const tot = (sr: typeof growth.series, a: number, b: number) => sr.reduce((x, q) => x + q.values.slice(a, b).reduce((y, z) => y + z, 0), 0);
    const jf = jenisFollow(platform);
    const ada = hariAda(jf === "follow" ? "follows" : "net", period, platform);
    const buckets: MirrorBucket[] = [];
    for (let end = n; end > 0; end -= size) {
      const st = Math.max(0, end - size);
      buckets.unshift({ label: growth.labels[st].split(" ")[0], full: size === 1 ? growth.labels[st] : `${growth.labels[st]} – ${growth.labels[end - 1]}`, up: tot(growth.series, st, end), down: tot(unf.series, st, end), ...(() => {
        const k = ada.slice(st, end).filter(Boolean).length;
        return { ada: k > 0, ket: k && k < end - st ? `data hanya ${k} dari ${end - st} hari` : undefined };
      })() });
    }
    // buang periode di awal/akhir yang tidak punya data sama sekali (bukan nol, tapi tidak tercatat)
    while (buckets.length > 1 && !buckets[0].ada) buckets.shift();
    while (buckets.length > 1 && !buckets[buckets.length - 1].ada) buckets.pop();
    // buang periode awal yang belum punya data follow
    while (buckets.length > 1 && !buckets[0].up && !buckets[0].down) buckets.shift();
    // tampilkan nama bulan di batang pertama dan saat bulan berganti
    buckets.forEach((b, i) => {
      const bln = b.full.split(" ")[1];
      if (i === 0 || bln !== buckets[i - 1].full.split(" ")[1]) b.label = `${b.label} ${bln}`;
    });
    return { a, t, prev, fromFollowers, posted, growth, unf, buckets, satuan: size === 1 ? "hari" : size === 3 ? "3 hari" : size === 7 ? "minggu" : "bulan", followers: followersNow(platform), jf };
  }, [period, platform, ds]);
  const { a, t, prev, fromFollowers, posted, growth, unf, buckets, satuan, followers, jf } = d;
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
  const hasFollows = [...growth.series, ...unf.series].some((s) => s.values.some((v) => v > 0));
  // FollowerHistory TikTok hanya berisi selisih total followers per hari, jadi ditampilkan sebagai naik/turun, bukan follow/unfollow
  const bersih = jf === "bersih";
  const [lNaik, lTurun] = bersih ? ["Naik", "Turun"] : ["Follow", "Unfollow"];
  const tiktokInterests = ps.includes("tiktok") ? DS.audience.tiktok?.interests : undefined;
  const yt = ps.includes("youtube") ? DS.audience.youtube : undefined;

  return (
    <>
      <PageHeader title="Audiens" sub="Siapa yang menonton: umur, gender, lokasi, jam aktif, dan pertumbuhan followers." />
      <Filters />
      <KelengkapanBanner />

      <div className={`grid grid-cols-2 gap-3 ${fromFollowers === null ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
        <Kpi label="Total followers" value={followers > 0 ? followers : null} format={num} note={followers > 0 ? "angka terbaru" : "impor file harian berisi total followers"} />
        <Kpi label="Pertambahan followers" value={t.cov.net.status !== "kosong" ? t.netFollowers : null} format={plus} d={prev ? banding(t.netFollowers, prev.netFollowers, t.cov.net, prev.cov.net) : undefined} note={t.cov.net.singkat ?? (t.cov.net.status === "kosong" ? "butuh file ekspor" : jf === "bersih" ? "selisih total followers" : `${num(t.follows)} follow · ${num(t.unfollows)} unfollow`)} />
        <Kpi label="Penonton baru" value={a?.newViewers ?? null} format={(n) => pct(n, 0)} note={a?.newViewers !== undefined ? "sisanya penonton yang kembali" : "butuh file ekspor"} />
        {fromFollowers !== null && <Kpi label="Views dari non-followers" value={fromFollowers === null ? null : 1 - fromFollowers} format={(n) => pct(n, 0)} note={fromFollowers === null ? "butuh file ekspor" : "menjangkau orang baru"} />}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title={bersih ? `Naik turun followers per ${satuan}` : `Follow vs unfollow per ${satuan}`}
          sub={
            bersih
              ? "Dari selisih total followers tiap hari. TikTok hanya memberi angka bersih, bukan jumlah follow dan unfollow terpisah."
              : jf === "follow"
                ? "Atas = akun yang mulai follow. Angka unfollow tidak tersedia dari platform ini."
                : "Atas = akun yang mulai follow, bawah = yang berhenti. Titik = pertambahan bersih."
          }
          table={{ columns: [satuan === "hari" ? "Tanggal" : "Periode", lNaik, lTurun, "Bersih"], rows: buckets.map((b) => (b.ada === false ? [b.full, "–", "–", "tidak ada data"] : [b.full + (b.ket ? ` (${b.ket})` : ""), { v: b.up, t: num(b.up) }, { v: b.down, t: num(b.down) }, { v: b.up - b.down, t: `${b.up - b.down > 0 ? "+" : ""}${num(b.up - b.down)}` }])), total: true, warna: [undefined, "var(--c1)", "var(--c2)", "#30a46c"] }}
        >
          {hasFollows ? (
            <>
              <div className="mb-3 grid grid-cols-3 gap-2">
                {[
                  { l: lNaik, v: `+${compact(t.follows)}`, c: "var(--c1)" },
                  { l: lTurun, v: jf === "follow" ? "–" : `−${compact(t.unfollows)}`, c: "var(--c2)" },
                  bersih || jf === "follow"
                    ? { l: "Bersih", v: jf === "follow" ? "–" : plus(t.netFollowers), c: "var(--ink)" }
                    : { l: "Bertahan", v: t.follows ? pct(1 - t.unfollows / t.follows, 0) : "–", c: "var(--ink)" },
                ].map((x) => (
                  <div key={x.l} className="rounded-xl border border-line px-3 py-2">
                    <p className="flex items-center gap-1.5 text-[11.5px] text-ink-2"><span className="h-2 w-2 rounded-full" style={{ background: x.c }} />{x.l}</p>
                    <p className="tnum text-[18px] font-bold">{x.v}</p>
                  </div>
                ))}
              </div>
              <MirrorBars animKey={k} buckets={buckets} format={compact} labels={bersih ? ["naik", "turun"] : undefined} />
              {bersih ? (
                <Insight>
                  Followers {t.netFollowers < 0 ? <>turun <b>{num(-t.netFollowers)}</b></> : <>naik <b>{num(t.netFollowers)}</b></>} di periode ini.{t.cov.net.singkat ? ` ${t.cov.net.singkat}.` : ""}
                </Insight>
              ) : t.follows > 0 && (
                <Insight>
                  {t.unfollows > 0 && jf !== "follow" ? (
                    <>Setiap 100 follow baru, <b>{Math.round((t.unfollows / t.follows) * 100)}</b> akun lain berhenti follow. {t.unfollows / t.follows > 0.3 ? "Cukup tinggi: cek konten yang naik sebelum minggu dengan unfollow terbanyak." : "Masih sehat."}</>
                  ) : (
                    <>Rata-rata <b>{compact(t.follows / Math.max(1, buckets.length))}</b> follow baru per {satuan}.</>
                  )}
                </Insight>
              )}
            </>
          ) : (
            <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Belum ada follow per hari. Koneksi TikTok hanya memberi total followers; dashboard mencatatnya tiap sinkron, jadi grafik ini terisi seiring waktu. Untuk riwayat lama, upload file FollowerHistory dari TikTok Studio.</p>
          )}
        </ChartCard>
        <Card>
          <CardHead title="Gender" />
          {a?.gender.length ? <Waffle animKey={k} parts={a.gender.map((g, i) => ({ label: g.label, pct: g.pct, color: GENDER_COLORS[i] ?? "var(--c4)" }))} /> : <p className="text-[13px] text-ink-2">Belum ada. Impor file audiens jenis gender.</p>}
          {a?.age.length ? (
            <div className="mt-5">
              <CardHead title="Umur" sub="Persen seperti di aplikasinya" />
              <BarList animKey={k} items={shareItems(a.age)} />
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
                  <CardHead title="Views dari luar followers" sub="Porsi views dari orang yang belum follow" />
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
                  <li key={x} className="rounded-full bg-accent-soft px-3 py-1 text-[12.5px] font-medium text-link">{x}</li>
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
          <p className="text-[13.5px]">Ekspor bagian audiens/penonton dari TikTok Studio, Meta Business Suite, atau YouTube Studio, lalu upload di <Link href="/impor" className="font-semibold text-link">Impor data</Link>. Jenis file dikenali otomatis.</p>
        </Card>
      )}
    </>
  );
}
