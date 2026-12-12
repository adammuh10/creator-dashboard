"use client";
// Audiens: hanya data yang ditampilkan TikTok Studio / Instagram Insights, dari sinkron akun, atau dari file ekspor.
// TikTok memisahkan Penonton (yang menonton) dan Pengikut (followers); Instagram hanya punya data followers.
// Persen ditulis seperti di aplikasinya (55% atau 41,4%), tidak dibulatkan ulang dan tidak digabung antar platform.
import Link from "next/link";
import { useMemo } from "react";
import { KelengkapanBanner } from "./Kelengkapan";
import { BarList } from "../charts/BarList";
import { ChartCard } from "../charts/ChartCard";
import { Heatmap } from "../charts/Heatmap";
import { MirrorBars, type MirrorBucket } from "../charts/MirrorBars";
import { SplitBar } from "../charts/SplitBar";
import { WorldMap } from "../charts/WorldMap";
import { GenderSplit } from "../charts/GenderSplit";
import { Card, CardHead } from "../ui/Card";
import { Insight } from "../ui/Insight";
import { EmptyData } from "./EmptyData";
import { Filters, PageHeader } from "./PageHeader";
import { useData } from "@/lib/data-context";
import { followersNow, hariAda, jenisFollow, platformsOf, seriesByDay, sum } from "@/lib/data";
import { DS, dateOf, hasData } from "@/lib/dataset";
import { HARI, num, pctSmart, plusNum, singkat } from "@/lib/format";
import { PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import { angkaPlatform, angkaSemua, jendelaPlatform, periodeCocok, tulisNilai, type Nilai } from "@/lib/ringkas";
import { rentangPendek, type Periode } from "@/lib/periode";
import type { Audience, Platform, Share } from "@/lib/types";
import { Pas } from "../ui/Pas";

type Set = Omit<Audience, "penonton">;
const shareItems = (s: Share[]) => s.map((x) => ({ label: x.label, value: x.pct, display: pctSmart(x.pct) }));
const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"));
const HARI_PANJANG = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const jj = (h: number) => `${String(((h % 24) + 24) % 24).padStart(2, "0")}.00`;

function Kpi({ label, n, teks, note }: { label: string; n?: Nilai; teks?: string; note?: string }) {
  return (
    <Card className="!p-4">
      <p className="text-[12.5px] text-ink-2">{label}</p>
      <Pas className="tnum mt-1 text-[24px] font-bold">{teks ?? (n ? tulisNilai(n) : "–")}</Pas>
      {note && <p className="text-[11.5px] text-ink-2">{note}</p>}
    </Card>
  );
}

/** Jam aktif: hanya hari yang memang ada datanya, tanpa persen karangan. */
function JamAktif({ active, siapa, k }: { active: number[][]; siapa: string; k: string }) {
  const berisi = active.map((r, d) => ({ r, d })).filter((x) => x.r.some((v) => v > 0));
  if (!berisi.length) return null;
  let top = { d: berisi[0].d, h: 0, v: -1 };
  for (const x of berisi) x.r.forEach((v, h) => v > top.v && (top = { d: x.d, h, v }));
  const tingkat = (v: number) => (v >= 0.8 ? "paling ramai" : v >= 0.5 ? "ramai" : v > 0 ? "sepi" : "tidak ada data");
  return (
    <Card className="mt-3">
      <CardHead
        title={`Jam aktif ${siapa}`}
        sub={berisi.length < 7 ? `Baru ada ${berisi.length} hari: ${berisi.map((x) => HARI[x.d]).join(", ")}. Hari lain belum di-screenshot.` : "Warna lebih gelap = lebih banyak yang online"}
      />
      <Heatmap animKey={k} rows={berisi.map((x) => HARI[x.d])} cols={HOURS} values={berisi.map((x) => x.r)} colLabelEvery={3} format={tingkat} caption={(r, c, x) => `${r} jam ${c}.00: ${x}`} />
      <Insight>
        Paling ramai: <b>{HARI_PANJANG[top.d]} sekitar {jj(top.h)}–{jj(top.h + 1)}</b>.
      </Insight>
    </Card>
  );
}

/** Gender, umur, lokasi, jam aktif untuk satu kelompok (pengikut atau penonton). */
function Demografi({ s, judul, siapa, kosong, k }: { s?: Set; judul: string; siapa: string; kosong: string; k: string }) {
  const ada = !!s && (s.gender.length > 0 || s.age.length > 0 || s.countries.length > 0 || s.cities.length > 0 || s.active.flat().some((v) => v > 0));
  return (
    <section className="mt-4">
      <h3 className="font-display text-[16px] font-bold">{judul}</h3>
      {!ada || !s ? (
        <p className="mt-2 rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">{kosong}</p>
      ) : (
        <>
          {(s.gender.length > 0 || s.age.length > 0) && (
            <div className="mt-2 grid gap-3 md:grid-cols-2">
              <Card>
                <CardHead title="Gender" sub="Persen seperti di aplikasinya" />
                {s.gender.length ? <GenderSplit animKey={k} items={s.gender} /> : <p className="text-[13px] text-ink-2">Belum ada.</p>}
              </Card>
              <Card>
                <CardHead title="Umur" sub="Persen seperti di aplikasinya" />
                {s.age.length ? <BarList animKey={k} items={shareItems(s.age)} /> : <p className="text-[13px] text-ink-2">Belum ada.</p>}
              </Card>
            </div>
          )}
          {(s.cities.length > 0 || s.countries.length > 0) && (
            <Card className="mt-3">
              <CardHead title={`Lokasi ${siapa}`} sub="Arahkan atau ketuk negara, kota, atau ranking." />
              <WorldMap key={k} countries={s.countries} cities={s.cities} />
            </Card>
          )}
          <JamAktif active={s.active} siapa={siapa} k={k} />
        </>
      )}
    </section>
  );
}

/** Naik turun followers per hari: hanya dari angka per hari yang benar-benar ada (file ekspor / sinkron). */
function GrafikFollow({ p, period, akhir, k, total, semua = false }: { p: Platform; period: number; akhir: number; k: string; total?: { follows: Nilai; unfollows: Nilai }; semua?: boolean }) {
  const d = useMemo(() => {
    const growth = seriesByDay(period, p, "follows", akhir);
    const unf = seriesByDay(period, p, "unfollows", akhir);
    const tot = (sr: typeof growth.series, a: number, b: number) => sr.reduce((x, q) => x + q.values.slice(a, b).reduce((y, z) => y + z, 0), 0);
    const jf = jenisFollow(p);
    const ada = hariAda(jf === "follow" ? "follows" : "net", period, p, akhir);
    // grafik hanya selebar rentang yang ada datanya: 30 hari data di periode "Semua" tetap tampil per 3 hari, bukan satu batang
    const i0 = Math.max(0, ada.indexOf(true));
    const i1 = ada.lastIndexOf(true) + 1 || growth.labels.length;
    const span = i1 - i0;
    const size = span <= 14 ? 1 : span <= 42 ? 3 : span <= 182 ? 7 : 30;
    const buckets: MirrorBucket[] = [];
    for (let end = i1; end > i0; end -= size) {
      const st = Math.max(i0, end - size);
      const kk = ada.slice(st, end).filter(Boolean).length;
      buckets.unshift({ label: growth.labels[st].split(" ")[0], full: size === 1 ? growth.labels[st] : `${growth.labels[st]} – ${growth.labels[end - 1]}`, up: tot(growth.series, st, end), down: tot(unf.series, st, end), ada: kk > 0, ket: kk && kk < end - st ? `data hanya ${kk} dari ${end - st} hari` : undefined });
    }
    while (buckets.length > 1 && !buckets[0].ada) buckets.shift();
    while (buckets.length > 1 && !buckets[buckets.length - 1].ada) buckets.pop();
    buckets.forEach((b, i) => {
      const bln = b.full.split(" ")[1];
      if (i === 0 || bln !== buckets[i - 1].full.split(" ")[1]) b.label = `${b.label} ${bln}`;
    });
    const naik = sum(buckets, (b) => b.up);
    const turun = sum(buckets, (b) => b.down);
    const isi = [...growth.series, ...unf.series].some((s) => s.values.some((v) => v > 0));
    const nAda = ada.filter(Boolean).length;
    const rentang = span > 0 ? `${growth.labels[i0]} – ${growth.labels[i1 - 1]}` : "";
    // "Semua" = semua data yang ada: dijumlah walau ada hari kosong, dengan rentang dan jumlah harinya ditulis
    return { buckets, naik, turun, jf, isi, lengkap: semua || nAda === ada.length, nAda, nHari: semua ? span : ada.length, rentang, satuan: size === 1 ? "hari" : size === 3 ? "3 hari" : size === 7 ? "minggu" : "bulan" };
  }, [p, period, akhir, semua]);
  if (!d.isi) return null;
  const bersih = d.jf === "bersih";
  const [lNaik, lTurun] = bersih ? ["Naik", "Turun"] : ["Follow", "Unfollow"];
  return (
    <ChartCard
      className="mt-3"
      title={bersih ? `Naik turun pengikut per ${d.satuan}` : d.jf === "follow" ? `Followers baru per ${d.satuan}` : `Follow vs unfollow per ${d.satuan}`}
      sub={bersih ? (p === "tiktok" ? "Dari jumlah pengikut tiap hari (file FollowerHistory). TikTok tidak memberi follow dan unfollow terpisah." : "Dari selisih jumlah followers tiap hari.") : d.jf === "follow" ? "Followers baru per hari dari Instagram. Instagram tidak memberi unfollow per hari, jadi follow vs unfollow dibandingkan untuk satu periode di bawah." : "Atas = mulai follow, bawah = berhenti follow."}
      table={
        d.jf === "follow"
          ? // Instagram hanya memberi follow per hari; unfollow cuma ada totalnya (lihat perbandingan di bawah)
            { columns: [d.satuan === "hari" ? "Tanggal" : "Periode", "Follow"], rows: d.buckets.map((b) => (b.ada === false ? [b.full, "tidak ada data"] : [b.full + (b.ket ? ` (${b.ket})` : ""), { v: b.up, t: num(b.up) }])), total: d.lengkap, warna: [undefined, "var(--c1)"] }
          : { columns: [d.satuan === "hari" ? "Tanggal" : "Periode", lNaik, lTurun, "Bersih"], rows: d.buckets.map((b) => (b.ada === false ? [b.full, "–", "–", "tidak ada data"] : [b.full + (b.ket ? ` (${b.ket})` : ""), { v: b.up, t: num(b.up) }, { v: b.down, t: num(b.down) }, { v: b.up - b.down, t: plusNum(b.up - b.down) }])), total: d.lengkap, warna: [undefined, "var(--c1)", "var(--c2)", "#30a46c"] }
      }
      bawah={
        <>
      {/* Instagram: unfollow hanya ada totalnya, jadi dibandingkan di sini (bukan disebar ke hari) */}
      {d.jf === "follow" && total && total.follows.v + total.unfollows.v > 0 && (
        <div className="mt-3 rounded-xl border border-line/70 p-3">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 text-[12.5px]">
            <span className="font-semibold">Follow vs unfollow · {rentangPendek(total.follows)}</span>
            <span className="tnum text-ink-2">
              bersih <b className="text-ink">{plusNum(total.follows.v - total.unfollows.v)}</b>
            </span>
          </div>
          <SplitBar
            animKey={`${k}fu`}
            parts={[
              { label: `Follow ${num(total.follows.v)}`, pct: total.follows.v / (total.follows.v + total.unfollows.v), color: "var(--c1)" },
              { label: `Unfollow ${num(total.unfollows.v)}`, pct: total.unfollows.v / (total.follows.v + total.unfollows.v), color: "var(--c2)" },
            ]}
          />
        </div>
      )}
      <Insight>
        {!d.lengkap ? <>Angka per hari baru ada untuk <b>{d.nAda} dari {d.nHari} hari</b>, jadi tidak dijumlah. Total periode ada di kotak di atas.</> : d.jf === "follow" ? (
          total && total.follows.v !== d.naik ? (
            <>Batang di grafik dijumlah: <b>{num(d.naik)}</b> follow. Kotak Follows memakai total resmi Instagram, <b>{num(total.follows.v)}</b> ({rentangPendek(total.follows)}). Instagram menghitung angka per hari dan total secara terpisah, jadi bisa beda sedikit.</>
          ) : (
            <>Total <b>{num(d.naik)}</b> followers baru {semua ? <>dari semua data per hari ({d.rentang}{d.nAda < d.nHari ? `, ${d.nAda} dari ${d.nHari} hari ada datanya` : ""})</> : "di periode ini"}.</>
          )
        ) : <>{lNaik} <b>{num(d.naik)}</b>, {lTurun.toLowerCase()} <b>{num(d.turun)}</b>, bersih <b>{plusNum(d.naik - d.turun)}</b> {semua ? `dari semua data per hari (${d.rentang})` : "di periode ini"}.</>}
      </Insight>
        </>
      }
    >
      <MirrorBars animKey={k} buckets={d.buckets} format={num} labels={bersih ? ["naik", "turun"] : undefined} />
    </ChartCard>
  );
}

const followersTerbaru = (list: Periode[], p: Platform) =>
  [...list].filter((x) => x.platform === p && x.akun.followers !== undefined).sort((a, b) => (a.end < b.end ? 1 : -1))[0];

function BagianPlatform({ p, period, periode, judul }: { p: Platform; period: number; periode: Periode[]; judul: boolean }) {
  const k = `${period}-${p}`;
  const w = jendelaPlatform(p, period, periode);
  // "Semua": tiap kotak memakai sumber terpanjang yang ada (rentangnya ditulis), bukan dikosongkan
  const semua = period === DS.days && period > 365;
  const a = semua ? angkaSemua(p, periode) : angkaPlatform(p, periode, w);
  const catat = (n: Nilai) => rentangPendek(n) + (n.ket ? ` · ${n.ket}` : "");
  const cocok = periodeCocok(periode, p, w);
  const fp = cocok?.akun.followers !== undefined ? cocok : followersTerbaru(periode, p);
  const fSync = followersNow(p);
  const total = fp?.akun.followers !== undefined ? { teks: fp.bulat?.includes("followers") ? singkat(fp.akun.followers) : num(fp.akun.followers), note: `per ${rentangPendek(fp)}` } : fSync > 0 ? { teks: num(fSync), note: "dari sinkron / file terbaru" } : null;
  const aud = DS.audience[p];
  const tt = p === "tiktok";
  const nm = PLATFORM_LABEL[p];
  // TikTok tidak memisah follow dan unfollow: naik/turun dari selisih jumlah pengikut tiap hari (sama dengan grafik di bawah).
  // Dipakai di kotak 3-4 kalau angka penonton (dari screenshot tab Penonton) belum ada.
  const naikTurun = (() => {
    const sb = DS.sumber?.[p]?.net;
    if (!tt || a.viewers || a.newViewers || sb?.jenis !== "harian") return null;
    const rows = DS.daily.filter((d) => d.platform === p && d.day >= w.s && d.day <= w.e && sb.hari.has(d.day));
    if (!rows.length) return null;
    const r0 = { start: dateOf(rows[0].day).toISOString().slice(0, 10), end: dateOf(rows[rows.length - 1].day).toISOString().slice(0, 10) };
    const note = semua ? `${rentangPendek(r0)} · semua data` : rentangPendek(w) + (rows.length < w.days ? ` · data ${rows.length} dari ${w.days} hari` : "");
    return { naik: sum(rows, (d) => d.follows), turun: sum(rows, (d) => d.unfollows), note };
  })();
  return (
    <section className={judul ? "mt-6 first:mt-0" : ""}>
      {judul && <h2 className="font-display mb-2 text-[20px] font-bold">{nm}</h2>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={tt ? "Jumlah pengikut" : "Followers"} teks={total?.teks ?? "–"} note={total?.note ?? "upload screenshot tab Pengikut/Audience"} />
        <Kpi label={tt ? "Pengikut neto" : "Net followers"} n={a.netFollowers} teks={a.netFollowers ? (a.netFollowers.bulat ? (a.netFollowers.v > 0 ? "+" : "") + singkat(a.netFollowers.v) : plusNum(a.netFollowers.v)) : undefined} note={a.netFollowers ? catat(a.netFollowers) : "belum ada untuk periode ini"} />
        {naikTurun ? (
          <>
            <Kpi label="Pengikut naik" teks={plusNum(naikTurun.naik)} note={naikTurun.note} />
            <Kpi label="Pengikut turun" teks={naikTurun.turun ? `−${num(naikTurun.turun)}` : "0"} note={naikTurun.note} />
          </>
        ) : tt ? (
          <>
            <Kpi label="Total penonton" n={a.viewers} note={a.viewers ? catat(a.viewers) : "dari screenshot tab Penonton"} />
            <Kpi label="Penonton baru" n={a.newViewers} note={a.newViewers ? catat(a.newViewers) : "dari screenshot tab Penonton"} />
          </>
        ) : (
          <>
            <Kpi label="Follows" n={a.follows} note={a.follows ? catat(a.follows) : "sinkronkan Instagram, atau screenshot tab Audience"} />
            <Kpi label="Unfollows" n={a.unfollows} note={a.unfollows ? catat(a.unfollows) : "sinkronkan Instagram, atau screenshot tab Audience"} />
          </>
        )}
      </div>
      <GrafikFollow p={p} period={period} akhir={w.e} k={k} semua={semua} total={a.follows && a.unfollows && a.follows.start === a.unfollows.start && a.follows.end === a.unfollows.end ? { follows: a.follows, unfollows: a.unfollows } : undefined} />
      <Demografi
        s={aud}
        k={`${k}-f`}
        judul={tt ? "Pengikut" : "Followers"}
        siapa={tt ? "pengikut" : "followers"}
        kosong={tt ? "Belum ada. Upload screenshot TikTok Studio → Analisis → Pengikut, atau file FollowerGender / FollowerTopTerritories / FollowerActivity." : "Belum ada. Upload screenshot Insights → Audience, atau hubungkan akun Instagram di menu Impor."}
      />
      {tt && (
        <Demografi
          s={aud?.penonton}
          k={`${k}-p`}
          judul="Penonton"
          siapa="penonton"
          kosong="Belum ada. Upload screenshot TikTok Studio → Analisis (Analytics) → Penonton (Viewers), bukan Pengikut (Followers): gender, umur, lokasi, jam aktif penonton. Data ini tidak ada di file ekspor maupun sinkron akun."
        />
      )}
    </section>
  );
}

export function AudiensView() {
  const { period, platform } = usePrefs();
  const { periode } = useData();
  const ps = platformsOf(platform);
  const adaAud = ps.some((p) => DS.audience[p]);

  if (!hasData(ps) && !adaAud)
    return (
      <>
        <PageHeader title="Audiens" sub="Siapa yang menonton dan mengikutimu: gender, umur, lokasi, jam aktif, dan pertumbuhan followers." />
        <Filters />
        <EmptyData platformName={platform === "all" ? undefined : PLATFORM_LABEL[platform]} />
      </>
    );

  return (
    <>
      <PageHeader title="Audiens" sub="Siapa yang menonton dan mengikutimu. Semua angka sama dengan yang ditampilkan TikTok Studio dan Instagram Insights." />
      <Filters />
      <KelengkapanBanner />
      {ps.map((p) => (
        <BagianPlatform key={p} p={p} period={period} periode={periode} judul={ps.length > 1} />
      ))}
      {!adaAud && (
        <Card className="mt-3">
          <CardHead title="Data audiens belum ada" sub="Koneksi TikTok tidak membagikan umur, gender, dan lokasi." />
          <p className="text-[13.5px]">Upload screenshot tab Penonton dan Pengikut (TikTok) atau Audience (Instagram) di <Link href="/impor" className="font-semibold text-link">Impor data</Link>.</p>
        </Card>
      )}
    </>
  );
}
