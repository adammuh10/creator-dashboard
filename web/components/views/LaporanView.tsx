"use client";

// Rapor: angka akun persis seperti TikTok Studio / Instagram Insights (screenshot, sinkron, file ekspor),
// dibanding periode sebelumnya, ditambah nilai rapor, pola konten, galeri, cuan dan rencana 4 minggu.
import { Icon } from "../ui/Icon";
import { motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { bahasaAktif } from "@/lib/lokal";
import { ChartCard } from "../charts/ChartCard";
import { StackedArea } from "../charts/StackedArea";
import { Card, CardHead } from "../ui/Card";
import { Delta } from "../ui/Delta";
import { Insight } from "../ui/Insight";
import { kali } from "../charts/Lollipop";
import { btnCls } from "../ui/Modal";
import { Sampul } from "../ui/Sampul";
import { Segmented } from "../ui/Segmented";
import { Filters, PageHeader } from "./PageHeader";
import { EmptyData } from "./EmptyData";
import { MediaKit } from "./MediaKit";
import { LaporanKampanye } from "./LaporanKampanye";
import { BARIS } from "./DataPeriode";
import { addDays, DEALS, TODAY, tgl, type Deal } from "@/lib/cuan";
import { cakupan, goalTargets, peaks, platformsOf, postsIn, seriesByDay, weeklyTarget } from "@/lib/data";
import { DS, dateOf, hasData } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth";
import { useLocal } from "@/lib/store";
import { cetak } from "@/lib/cetak";
import { compact, dateY, num, pct, plusNum, rupiah, shortDate, singkat } from "@/lib/format";
import { ATRIBUT, cuanPeriode, medianPlatform, polaKonten, rasio, terbaikPer, type Nilai as Grade, type Temuan } from "@/lib/rapor";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import { rentangPendek } from "@/lib/periode";
import { angkaGabungan, angkaPlatform, angkaSebelum, jendelaPlatform, labelHari, type Angka, type JendelaHari, type Nilai } from "@/lib/ringkas";
import type { Platform } from "@/lib/types";
import { Pas } from "../ui/Pas";

type Jenis = "rapor" | "mediakit" | "kampanye";

export function LaporanView() {
  const { ds } = useData();
  const [jenis, setJenis] = useState<Jenis>("rapor");
  if (!hasData(ds.platforms))
    return (
      <>
        <PageHeader title="Laporan" sub="Rapor performa, media kit, dan laporan kampanye dari data impormu." />
        <EmptyData />
      </>
    );
  return (
    <>
      <PageHeader title="Laporan" sub="Rapor untuk dirimu sendiri, media kit untuk calon brand, dan laporan hasil untuk brand yang sudah bayar.">
        <button className={btnCls} onClick={() => cetak({ rapor: "Rapor performa", mediakit: "Media kit", kampanye: "Laporan kampanye" }[jenis])}><Icon name="download" className="h-4 w-4 shrink-0" />Unduh PDF</button>
      </PageHeader>
      <div className="mb-4">
        <Segmented<Jenis>
          label="Jenis laporan"
          value={jenis}
          onChange={setJenis}
          options={[
            { value: "rapor", label: "Rapor performa" },
            { value: "mediakit", label: "Media kit" },
            { value: "kampanye", label: "Laporan kampanye" },
          ]}
        />
      </div>
      {jenis === "rapor" && <RaporView />}
      {jenis === "mediakit" && <MediaKit />}
      {jenis === "kampanye" && <LaporanKampanye />}
    </>
  );
}

/* ---------------- Rapor ---------------- */
const tulis = (n: Nilai, minus?: boolean) => (n.bulat ? (minus && n.v > 0 ? "+" : "") + singkat(n.v) : minus ? plusNum(n.v) : num(n.v));
const sebanding = (a: Nilai, b: Nilai) => !a.bulat && !b.bulat && (a.ikut ?? []).join() === (b.ikut ?? []).join();

function TabelPlatform({ p, period }: { p: Platform; period: number }) {
  const { periode } = useData();
  const w = jendelaPlatform(p, period, periode);
  const a = angkaPlatform(p, periode, w);
  const prev = angkaSebelum(p, periode, w, a);
  const baris = p === "tiktok" || p === "instagram" ? BARIS[p] : [];
  const ada = baris.filter((b) => a[b.k]);
  const nPost = postsIn(period, p, 0, w.e).length;
  return (
    <Card className="!p-0">
      <div className="flex items-center gap-2 p-4 pb-1 sm:p-5 sm:pb-1">
        <span className="h-3 w-3 rounded-full" style={{ background: PLATFORM_COLOR[p] }} />
        <h3 className="text-[15px] font-semibold">{PLATFORM_LABEL[p]}</h3>
        <span className="text-[12px] text-ink-2">{rentangPendek(w)}</span>
      </div>
      {ada.length ? (
        <table className="tbl">
          <thead>
            <tr>
              <th>Metrik</th>
              <th className="num">Sekarang</th>
              <th className="num hidden sm:table-cell">Sebelumnya</th>
              <th className="num">Perubahan</th>
            </tr>
          </thead>
          <tbody>
            {ada.map((b) => {
              const n = a[b.k]!;
              const q = prev[b.k];
              const bisa = !!q && sebanding(n, q);
              // angka yang bisa minus (pengikut neto): tulis selisihnya, persen dari angka minus membingungkan
              const g = bisa && !b.minus && q!.v ? (n.v - q!.v) / Math.abs(q!.v) : undefined;
              return (
                <tr key={b.k}>
                  <td className="font-medium">{b.label}</td>
                  <td className="num text-[13.5px] font-bold">{tulis(n, b.minus)}</td>
                  <td className="num hidden text-ink-2 sm:table-cell">{q ? tulis(q, b.minus) : "–"}</td>
                  <td className="num">{g !== undefined ? <Delta value={g} label="" /> : bisa && b.minus ? <span className="tnum font-semibold">{plusNum(n.v - q!.v)}</span> : <span className="text-ink-2">–</span>}</td>
                </tr>
              );
            })}
            <tr>
              <td className="font-medium">Postingan diunggah</td>
              <td className="num text-[13.5px] font-bold">{num(nPost)}</td>
              <td className="num hidden text-ink-2 sm:table-cell">{num(postsIn(period, p, 1, w.e).length)}</td>
              <td className="num text-ink-2">–</td>
            </tr>
          </tbody>
        </table>
      ) : (
        <p className="m-4 rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2 sm:m-5">
          Belum ada angka {PLATFORM_LABEL[p]} untuk {labelHari(period)} ini.{" "}
          {p === "instagram" ? (
            <>Kalau Instagram sudah terhubung, tekan <b>Sinkronkan</b> di <Link href="/impor" className="font-semibold text-link">Impor</Link>; angka 7 sampai 90 hari terisi sendiri.</>
          ) : (
            <>Upload screenshot periode yang sama di <Link href="/impor" className="font-semibold text-link">Impor</Link>.</>
          )}
        </p>
      )}
      <p className="px-4 pb-4 text-[11.5px] text-ink-2 sm:px-5">Angka ditulis seperti di aplikasinya. Perubahan hanya dihitung kalau kedua angka ditulis lengkap (bukan &quot;rb&quot;).</p>
    </Card>
  );
}

const WARNA_NILAI: Record<Grade, string> = {
  A: "bg-[var(--c1)] text-[var(--on-c1)]",
  B: "bg-accent-soft text-link ring-2 ring-inset ring-[var(--c1)]",
  C: "bg-hl-soft text-ink",
  D: "bg-ink text-card",
  E: "bg-ink text-card",
};
const ARTI: Record<Grade, string> = { A: "Luar biasa", B: "Bagus", C: "Cukup", D: "Perlu dorongan", E: "Perlu dibenahi" };
const POIN: Record<Grade, number> = { A: 4, B: 3, C: 2, D: 1, E: 0 };
const grade = (x: number, cuts: [number, number, number, number]): Grade => (["A", "B", "C", "D"] as Grade[]).find((_, i) => x >= cuts[i]) ?? "E";
const persen = (g: number) => `${g >= 0 ? "+" : "−"}${pct(Math.abs(g), Math.abs(g) < 0.1 ? 1 : 0)}`;
const frasa = (attr: string, v: string) =>
  attr === "Jam unggah" ? `unggah ${v}` : attr === "Hari" ? `unggah hari ${v}` : attr === "Format" ? `format ${v}` : attr === "Durasi" ? `durasi ${v}` : attr === "Topik" ? `topik ${v.toLowerCase()}` : v;

function RaporView() {
  const { ds, periode } = useData();
  const { demo } = useAuth();
  const { period, platform } = usePrefs();
  const [deals] = useLocal<Deal[]>("deals", demo ? DEALS : []);
  const ps = platformsOf(platform);
  const satu = platform === "all" ? null : (platform as Platform);
  const hari = labelHari(period);
  const D = useMemo(() => {
    // angka akun: sumber yang sama dengan Ringkasan dan tabel "Data per periode"
    const ws = Object.fromEntries(ps.map((p) => [p, jendelaPlatform(p, period, periode)])) as Record<Platform, JendelaHari>;
    const per = Object.fromEntries(ps.map((p) => [p, angkaPlatform(p, periode, ws[p])])) as Record<Platform, Angka>;
    const prevPer = Object.fromEntries(ps.map((p) => [p, angkaSebelum(p, periode, ws[p], per[p])])) as Record<Platform, Angka>;
    const a = satu ? per[satu] : angkaGabungan(per);
    const prev = satu ? prevPer[satu] : angkaGabungan(prevPer);
    // akhir = tanggal akhir periode yang dipakai tabel, supaya grafik dan tabel sama rentangnya
    const akhir = Math.min(ds.days - 1, Math.max(...ps.map((p) => ws[p].e)));
    const w = ws[satu ?? ps.map((p) => p).sort((x, y) => ws[y].e - ws[x].e)[0]];
    const posts = postsIn(period, platform, 0, akhir);
    const prevPosts = postsIn(period, platform, 1, akhir);
    const cov = cakupan("views", period, platform, 0, akhir);
    const med = medianPlatform();
    // pola dari postingan periode ini (kalau terlalu sedikit: 30 postingan terakhir platform ini)
    const semua = [...DS.posts].filter((p) => ps.includes(p.platform)).sort((x, y) => x.day - y.day || x.hour - y.hour);
    const basis = posts.length >= 8 ? posts : semua.slice(-30);
    const catatanBasis = posts.length >= 8 ? null : `Periode ini baru ${posts.length} postingan, jadi pola dihitung dari ${basis.length} postingan terakhir.`;
    const pola = polaKonten(basis, med);
    const best = (i: number) => terbaikPer(basis, med, ATRIBUT[i].of)[0];
    return {
      a,
      prev,
      w,
      akhir,
      posts,
      prevPosts,
      med,
      top: [...posts].sort((x, y) => rasio(y, med) - rasio(x, med)).slice(0, 5),
      line: cov.status === "kosong" ? null : seriesByDay(period, platform, "views", akhir),
      pk: cov.status === "kosong" ? [] : peaks(period, platform, 1, akhir),
      pola,
      catatanBasis,
      pola4: [
        { k: "Hari", b: best(4) },
        { k: "Jam unggah", b: best(1) },
        { k: "Format", b: best(0) },
        { k: "Durasi", b: best(2) },
      ],
      topik: best(3),
    };
  }, [period, platform, ds, periode]);
  const cuan = useMemo(() => cuanPeriode(deals, period), [deals, period]);
  const { a, prev } = D;
  const banding2 = (k: "views" | "netFollowers" | "interactions" | "likes" | "profileVisits") => {
    const n = a[k], q = prev[k];
    if (!n || !q || !q.v || n.bulat || q.bulat || (n.ikut ?? []).join() !== (q.ikut ?? []).join()) return undefined;
    return (n.v - q.v) / Math.abs(q.v);
  };

  // ---------- nilai rapor: dibanding dirimu sendiri, dari angka yang sama dengan tabel ----------
  const target = Math.max(1, Math.round((weeklyTarget(platform) * period) / 7));
  const tgt = goalTargets(platform);
  const skala = period === 365 ? 12 : period / 30;
  const tFol = Math.max(1, Math.round(tgt.followers * skala));
  // tanpa angka bersih (Instagram hanya mengirim followers baru per hari) pakai followers baru, dan katakan begitu
  const fol = a.netFollowers ?? a.follows;
  const folKet = !a.netFollowers && a.follows ? " (follow baru, unfollow belum ada)" : "";
  const gViews = banding2("views");
  const kInt = a.interactions ? "interactions" : "likes";
  const gInt = banding2(kInt);
  const nilai: { key: string; label: string; nilai: Grade | null; angka: string; ket: string }[] = [
    { key: "tumbuh", label: "Pertumbuhan views", nilai: gViews === undefined ? null : grade(gViews, [0.2, 0.05, -0.05, -0.2]), angka: gViews === undefined ? "–" : persen(gViews), ket: gViews === undefined ? `Angka views ${hari} sebelumnya belum ada` : `Views vs ${hari} sebelumnya` },
    { key: "konsisten", label: "Konsistensi", nilai: grade(D.posts.length / target, [1, 0.8, 0.6, 0.4]), angka: `${D.posts.length}/${target} post`, ket: `Target ${weeklyTarget(platform)} post per minggu` },
    { key: "followers", label: "Followers baru", nilai: fol ? grade(fol.v / tFol, [1, 0.75, 0.5, 0.25]) : null, angka: fol ? `${plusNum(fol.v)} / ${num(tFol)}` : "–", ket: fol ? `Target ${hari}: ${num(tFol)} followers${folKet}` : "Angka followers baru belum ada" },
    { key: "interaksi", label: kInt === "interactions" ? "Interaksi" : "Suka", nilai: gInt === undefined ? null : grade(gInt, [0.2, 0.05, -0.05, -0.2]), angka: gInt === undefined ? (a[kInt] ? tulis(a[kInt]!) : "–") : persen(gInt), ket: gInt === undefined ? `Belum bisa dibanding ${hari} sebelumnya` : `${kInt === "interactions" ? "Interaksi" : "Suka"} vs ${hari} sebelumnya` },
  ];
  const ada = nilai.filter((n) => n.nilai);
  const ipk = ada.length ? ada.reduce((s, n) => s + POIN[n.nilai!], 0) / ada.length : null;
  const rata: Grade | null = ipk == null ? null : ipk >= 3.5 ? "A" : ipk >= 2.5 ? "B" : ipk >= 1.5 ? "C" : ipk >= 0.5 ? "D" : "E";

  const nm = satu ? PLATFORM_LABEL[satu] : ps.map((p) => PLATFORM_LABEL[p]).join(" + ");
  const headline = !a.views
    ? `Angka views ${hari} ini belum ada.`
    : gViews === undefined
      ? `${tulis(a.views)} views dari ${D.posts.length} postingan.`
      : Math.abs(gViews) < 0.01
        ? `${tulis(a.views)} views, stabil dibanding ${hari} sebelumnya.`
        : `${tulis(a.views)} views, ${gViews >= 0 ? "naik" : "turun"} ${pct(Math.abs(gViews), 0)} dari ${hari} sebelumnya.`;
  const top1 = D.top[0];

  // ---------- rencana 4 minggu ----------
  const [bHari, bJam, bFormat, bDur] = D.pola4.map((x) => x.b);
  const kurang = D.pola.kurang[0];
  const lain = top1 ? ds.platforms.find((p) => p !== top1.platform) : undefined;
  const perMinggu = Math.max(1, weeklyTarget(platform));
  const tViews = a.views ? Math.round((Math.max(a.views.v, prev.views?.v ?? 0) * 1.1 * (28 / period)) / 1000) * 1000 : 0;
  const mulai = addDays(TODAY, 1);
  // English: kalimat disusun dalam bahasa Inggris, nilai (hari, format, topik) di <span> sendiri supaya ikut diterjemahkan
  const en = bahasaAktif() === "en";
  const isiEn = (x: string) => <span>{x}</span>;
  const rencana: { j: string; t: ReactNode }[] = [
    { j: "Ulangi yang berhasil", t: en ? <>Make {perMinggu} {bFormat ? <>{isiEn(bFormat.v)} </> : null}post{perMinggu > 1 ? "s" : ""}{D.topik ? <> about {isiEn(D.topik.v.toLowerCase())}</> : null}{bHari ? <>, posted on {isiEn(bHari.v)}</> : null}{bJam ? <> {isiEn(bJam.v.split(" (")[0])}</> : null}.</> : `Buat ${perMinggu} konten${bFormat ? ` ${bFormat.v}` : ""}${D.topik ? ` tentang ${D.topik.v.toLowerCase()}` : ""}${bHari ? `, unggah hari ${bHari.v}` : ""}${bJam ? ` ${bJam.v.split(" (")[0]}` : ""}.` },
    {
      j: "Uji satu hal baru",
      t: kurang
        ? `Kurangi ${frasa(kurang.attr, kurang.v)}: muncul di ${kurang.n} dari ${kurang.of} postingan terlemahmu. Ganti dengan ${kurang.attr === "Durasi" && bDur ? bDur.v : kurang.attr === "Format" && bFormat ? bFormat.v : kurang.attr === "Jam unggah" && bJam ? bJam.v : kurang.attr === "Hari" && bHari ? `hari ${bHari.v}` : "pilihan yang paling berhasil"} lalu bandingkan hasilnya.`
        : `Coba satu hook baru di 3 detik pertama untuk ${perMinggu} postingan, lalu bandingkan views-nya.`,
    },
    { j: "Daur ulang konten terbaik", t: top1 ? (en ? `Re-cut “${top1.title}” (${num(top1.views)} views)${lain ? ` for ${PLATFORM_LABEL[lain]}` : " with a different hook"}, or make a part 2.` : `Potong ulang “${top1.title}” (${num(top1.views)} views)${lain ? ` untuk ${PLATFORM_LABEL[lain]}` : " dengan hook berbeda"}, atau buat bagian 2-nya.`) : "Pilih satu konten lama dengan simpan terbanyak, lalu buat versi barunya." },
    { j: "Evaluasi", t: `Kejar ${perMinggu * 4} post${tViews ? ` dan ${compact(tViews)} views dalam 4 minggu` : ""}, lalu buka rapor ini lagi tanggal ${tgl(addDays(TODAY, 28))}.` },
  ];

  return (
    <>
      <Filters ringkasan />
      <div className="print-area space-y-3">
        {/* ---------- Hero + nilai ---------- */}
        <motion.section key={`${period}${platform}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl bg-hero p-5 text-on-hero sm:p-7">
          <motion.span aria-hidden className="absolute -right-12 -top-16 h-56 w-56 rounded-full bg-on-hero/15" animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold uppercase tracking-wide opacity-80">
                Rapor {hari} · {nm} · {rentangPendek(a.views ?? D.w)}
              </p>
              <h2 className="font-display mt-1 max-w-2xl text-[22px] font-bold leading-snug sm:text-[30px]">{headline}</h2>
              <p className="mt-2 max-w-2xl text-[14px] opacity-85">
                {top1 ? `Paling melesat: “${top1.title}” (${num(top1.views)} views). ` : ""}
                Nilai dihitung dibanding dirimu sendiri, bukan dibanding kreator lain.
              </p>
            </div>
            {rata && (
              <div className="grid shrink-0 place-items-center text-center">
                <span className="font-display grid h-16 w-16 place-items-center rounded-full border-2 border-current text-[34px] font-bold sm:h-24 sm:w-24 sm:text-[52px]">{rata}</span>
                <span className="mt-1 text-[11.5px] font-semibold opacity-85">Nilai rata-rata</span>
              </div>
            )}
          </div>
          <div className="relative mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { l: "Views", n: a.views },
              { l: "Followers baru", n: fol, minus: true },
              { l: a.interactions ? "Interaksi" : "Suka", n: a.interactions ?? a.likes },
              { l: "Kunjungan profil", n: a.profileVisits },
            ].map((x) => (
              <div key={x.l} className="rounded-2xl bg-on-hero/10 px-3 py-2.5">
                <p className="text-[11.5px] font-semibold opacity-75">{x.l}</p>
                <Pas className="font-display tnum text-[20px] font-bold leading-tight sm:text-[24px]">{x.n ? tulis(x.n, x.minus) : "–"}</Pas>
              </div>
            ))}
          </div>
        </motion.section>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {nilai.map((n, i) => (
            <motion.div key={n.key + period + platform} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-2xl bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,.05)]">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-ink-2">{n.label}</p>
                  <Pas className="tnum mt-1 text-[18px] font-bold leading-tight">{n.angka}</Pas>
                </div>
                <span className={`font-display grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[24px] font-bold ${n.nilai ? WARNA_NILAI[n.nilai] : "bg-hl-soft text-ink-2"}`}>{n.nilai ?? "–"}</span>
              </div>
              <p className="mt-2 text-[12px] text-ink-2">{n.ket}</p>
              <p className="mt-1 text-[12px] font-semibold">{n.nilai ? ARTI[n.nilai] : "Belum bisa dinilai"}</p>
            </motion.div>
          ))}
        </div>

        {/* ---------- Tabel per platform + grafik ---------- */}
        <div className="grid gap-3 lg:grid-cols-12">
          {ps.map((p) => (
            <div key={p} className={satu ? "lg:col-span-5" : "lg:col-span-6"}>
              <TabelPlatform p={p} period={period} />
            </div>
          ))}
          {D.line && D.line.series.length > 0 && (
            <ChartCard className={satu ? "lg:col-span-7" : "lg:col-span-12"} title="Views per hari" sub="Dari file ekspor atau sinkron akun · titik = hari tertinggi" table={{ columns: ["Tanggal", ...D.line.series.map((s) => PLATFORM_LABEL[s.platform])], rows: D.line.labels.map((l, i) => [l, ...D.line!.series.map((s) => ({ v: s.values[i], t: num(s.values[i]) }))]), total: true, warna: [undefined, ...D.line.series.map((s) => PLATFORM_COLOR[s.platform])] }}>
              <StackedArea animKey={`${period}${platform}`} ariaLabel="Views per hari" labels={D.line.labels} format={num} yFormat={compact} annotations={D.pk} series={D.line.series.map((s) => ({ key: s.platform, label: PLATFORM_LABEL[s.platform], color: PLATFORM_COLOR[s.platform], values: s.values }))} />
            </ChartCard>
          )}
        </div>

        {/* ---------- Pola + resep + cuan ---------- */}
        <div className="grid gap-3 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHead title="Apa yang berhasil, dan kenapa" sub={`Ciri yang paling sering muncul di ${D.pola.top.length} postingan terbaikmu, dibanding semua postingan`} />
            {D.pola.berhasil.length ? (
              <ul className="space-y-3">
                {D.pola.berhasil.map((t) => (
                  <BarisTemuan key={t.attr} t={t} kind="top" />
                ))}
              </ul>
            ) : (
              <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Postingan terbaikmu belum punya ciri yang menonjol. Tambah variasi format, jam, atau topik supaya polanya kelihatan.</p>
            )}
            {D.pola.kurang.length > 0 && (
              <>
                <h4 className="mb-2 mt-5 text-[13px] font-semibold">Yang kurang jalan</h4>
                <ul className="space-y-3">
                  {D.pola.kurang.map((t) => (
                    <BarisTemuan key={t.attr} t={t} kind="bot" />
                  ))}
                </ul>
              </>
            )}
            {D.catatanBasis && <p className="mt-3 text-[12px] text-ink-2">{D.catatanBasis}</p>}
          </Card>
          <div className="grid content-start gap-3 lg:col-span-5">
            <Card>
              <CardHead title="Resep unggahmu" sub="Pilihan dengan views tengah (median) tertinggi, minimal 2 postingan" />
              <div className="grid grid-cols-2 gap-2">
                {D.pola4.map(({ k, b }, i) => (
                  <div key={k} className={`rounded-xl p-3 ${i === 0 ? "bg-[var(--c1)] text-[var(--on-c1)]" : "bg-hl-soft"}`}>
                    <p className={`text-[11.5px] font-semibold ${i === 0 ? "opacity-80" : "text-ink-2"}`}>{k}</p>
                    <p className="mt-0.5 text-[15px] font-bold leading-tight first-letter:uppercase">{b ? b.v : "–"}</p>
                    <p className={`mt-1 text-[11.5px] ${i === 0 ? "opacity-85" : "text-ink-2"}`}>{b ? `${kali(b.r)} views biasanya · ${b.n} post` : "Belum cukup data"}</p>
                  </div>
                ))}
              </div>
              {D.topik && (
                <p className="mt-3 rounded-xl border border-line p-3 text-[13px]">
                  Topik paling kuat: <b>{D.topik.v}</b> <span className="text-ink-2">({kali(D.topik.r)} views biasanya, {D.topik.n} post)</span>
                </p>
              )}
              <p className="mt-2 text-[11.5px] text-ink-2">“Views biasanya” = median views semua postingan di platform yang sama.</p>
            </Card>
            <Card>
              <CardHead title="Pemasukan endorsement periode ini" sub="Dari catatan kerja sama di menu Endorsement" />
              {deals.length ? (
                <>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      ["Sudah cair", rupiah(cuan.cair), `${cuan.nCair} deal`],
                      ["Belum dibayar", rupiah(cuan.nunggak), cuan.telat ? `${cuan.telat} telat` : `${cuan.nNunggak} deal`],
                      ["Tayang", String(cuan.tayang), cuan.nBarter ? `kerja sama, ${cuan.nBarter} barter` : "kerja sama"],
                    ].map(([x, y, z], i) => (
                      <div key={x} className={`rounded-xl p-2.5 ${i === 1 && cuan.telat ? "bg-ink text-card" : "bg-hl-soft"}`}>
                        <Pas className="tnum text-[15px] font-bold leading-tight">{y}</Pas>
                        <p className="mt-0.5 text-[11px] opacity-75">{x} · {z}</p>
                      </div>
                    ))}
                  </div>
                  {a.views && cuan.cair > 0 && <Insight>Setara {rupiah((cuan.cair / a.views.v) * 1000)} per 1.000 views di periode ini (cair ÷ views × 1.000).</Insight>}
                  {cuan.telat > 0 && <Link href="/cuan" className="no-pdf mt-2 inline-block text-[13px] font-semibold text-link">Tagih yang telat di menu Endorsement →</Link>}
                </>
              ) : (
                <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">
                  Catat kerja sama dan invoice di <Link href="/cuan" className="font-semibold text-link">menu Endorsement</Link>, nanti pemasukan dan tagihan yang belum dibayar ikut masuk rapor.
                </p>
              )}
            </Card>
          </div>
        </div>

        {/* ---------- Galeri ---------- */}
        <Card>
          <CardHead title="Paling melesat periode ini" sub={`Diurutkan dari views dibanding views biasanya di platformnya · diunggah dalam ${hari} terakhir`} />
          {!D.top.length && <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Belum ada postingan di periode ini. Coba periode yang lebih panjang.</p>}
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {D.top.map((p, i) => (
              <li key={p.id} className="min-w-0">
                <Sampul p={p} className="aspect-[4/5] w-full rounded-xl" fs={11}>
                  <span className="absolute bottom-2 right-2 rounded-full bg-ink px-2 py-0.5 text-[11.5px] font-bold text-card">{kali(rasio(p, D.med))}</span>
                </Sampul>
                <p className="mt-1.5 text-[12.5px] font-medium leading-snug"><b className="mr-1 text-link">#{i + 1}</b>{p.title}</p>
                <p className="tnum text-[11.5px] text-ink-2">{PLATFORM_LABEL[p.platform]} · {dateY(dateOf(p.day))}</p>
                <p className="tnum text-[11.5px] text-ink-2">{num(p.views)} views · {num(p.likes)} suka · {num(p.comments)} komentar</p>
              </li>
            ))}
          </ol>
        </Card>

        {/* ---------- Rencana ---------- */}
        <section className="rounded-3xl bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,.05)] sm:p-5">
          <CardHead title="Target & rencana 4 minggu ke depan" sub={`Mulai ${tgl(mulai)}, disusun dari pola di atas`} />
          <div className="mb-3 flex flex-wrap gap-2">
            {[
              [`${perMinggu * 4} post`, `${perMinggu}/minggu`],
              ...(tViews ? [[`${compact(tViews)} views`, "+10% dari periode terbaik"]] : []),
              [`${num(Math.round(tgt.followers * (28 / 30)))} followers`, "target bulananmu"],
            ].map(([x, y]) => (
              <span key={x} className="rounded-full border border-line px-3 py-1.5 text-[12.5px]">
                <b>{x}</b> <span className="text-ink-2">· {y}</span>
              </span>
            ))}
          </div>
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {rencana.map((r, i) => (
              <li key={r.j} className="rounded-2xl border-t-4 bg-hl-soft p-3" style={{ borderColor: `var(--c${(i % 4) + 1})` }}>
                <p className="text-[11.5px] font-semibold text-ink-2">{`Minggu ${i + 1}`} · {shortDate(new Date(addDays(mulai, i * 7) + "T00:00:00Z"))}</p>
                <p className="mt-0.5 text-[14px] font-bold">{r.j}</p>
                <p className="mt-1 text-[12.5px] leading-snug">{r.t}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}

function BarisTemuan({ t, kind }: { t: Temuan; kind: "top" | "bot" }) {
  const grupLbl = kind === "top" ? "postingan terbaik" : "postingan terlemah";
  return (
    <li>
      <p className="text-[13px] leading-snug">
        <span className="rounded-md bg-hl-soft px-1.5 py-0.5 text-[11px] font-semibold text-ink-2">{t.attr}</span> <b className="first-letter:uppercase">{t.v}</b>: {t.n} dari {t.of} {grupLbl} ({pct(t.grup, 0)}), padahal cuma {pct(t.semua, 0)} dari semua postinganmu.
      </p>
      <div className="mt-1.5 grid grid-cols-[64px_1fr] items-center gap-x-2 gap-y-1 text-[11px] text-ink-2">
        <span>{kind === "top" ? "Terbaik" : "Terlemah"}</span>
        <span className="h-2 rounded-full bg-hl-soft">
          <motion.span initial={{ width: 0 }} animate={{ width: `${t.grup * 100}%` }} className={`block h-2 rounded-full ${kind === "top" ? "bg-[var(--c1)]" : "bg-ink"}`} />
        </span>
        <span>Semua</span>
        <span className="h-2 rounded-full bg-hl-soft">
          <motion.span initial={{ width: 0 }} animate={{ width: `${t.semua * 100}%` }} className="block h-2 rounded-full bg-[var(--axis)]" />
        </span>
      </div>
    </li>
  );
}
