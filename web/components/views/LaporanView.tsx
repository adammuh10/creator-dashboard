"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ChartCard } from "../charts/ChartCard";
import { StackedArea } from "../charts/StackedArea";
import { Card, CardHead } from "../ui/Card";
import { CountUp } from "../ui/CountUp";
import { Delta } from "../ui/Delta";
import { Insight } from "../ui/Insight";
import { btnCls } from "../ui/Modal";
import { Sampul } from "../ui/Sampul";
import { Segmented } from "../ui/Segmented";
import { kali } from "../charts/Lollipop";
import { PageHeader } from "./PageHeader";
import { EmptyData } from "./EmptyData";
import { MediaKit } from "./MediaKit";
import { LaporanKampanye } from "./LaporanKampanye";
import { addDays, DEALS, TODAY, tgl, type Deal } from "@/lib/cuan";
import { banding, engagement, peaks, postsIn, range, semuaCatatan, seriesByDay, totals } from "@/lib/data";
import type { Metrik } from "@/lib/dataset";
import { dateOf, hasData } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth";
import { useLocal } from "@/lib/store";
import { cetak } from "@/lib/cetak";
import { compact, num, pct, plusNum, rupiah, shortDate } from "@/lib/format";
import { ATRIBUT, basisPola, cuanPeriode, medianPlatform, nilaiRapor, polaKonten, rasio, terbaikPer, type Nilai, type Temuan } from "@/lib/rapor";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import type { Period } from "@/lib/types";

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
        <button className={btnCls} onClick={() => cetak({ rapor: "Rapor performa", mediakit: "Media kit", kampanye: "Laporan kampanye" }[jenis])}>Unduh PDF</button>
      </PageHeader>
      <div className="scroll-x -mx-1 mb-4 px-1 pb-1">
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
const WARNA_NILAI: Record<Nilai, string> = {
  A: "bg-[var(--c1)] text-[var(--on-c1)]",
  B: "bg-accent-soft text-link ring-2 ring-inset ring-[var(--c1)]",
  C: "bg-hl-soft text-ink",
  D: "bg-ink text-card",
  E: "bg-ink text-card",
};
const ARTI: Record<Nilai, string> = { A: "Luar biasa", B: "Bagus", C: "Cukup", D: "Perlu dorongan", E: "Perlu dibenahi" };

function RaporView() {
  const { ds } = useData();
  const { demo } = useAuth();
  const [deals] = useLocal<Deal[]>("deals", demo ? DEALS : []);
  const opts: { value: Period; label: string; name: string }[] = [
    { value: 7, label: "Mingguan", name: "Rapor mingguan" },
    { value: 30, label: "Bulanan", name: "Rapor bulanan" },
    { value: 90, label: "3 bulan", name: "Rapor 3 bulan" },
    ...(ds.days >= 365 ? [{ value: 365, label: "Tahunan", name: "Rapor tahunan" }] : []),
  ];
  const [period, setPeriod] = useState<Period>(() => (totals(30, "all").views > 0 ? 30 : (opts.find((o) => totals(o.value, "all").views > 0)?.value ?? 7)));
  const D = useMemo(() => {
    const cur = totals(period, "all");
    const prev = totals(period, "all", 1);
    const posts = postsIn(period, "all");
    const med = medianPlatform();
    const basis = basisPola(period);
    const pola = polaKonten(basis.posts, med);
    const best = (i: number) => terbaikPer(basis.posts, med, ATRIBUT[i].of)[0];
    return {
      cur,
      prev,
      posts,
      med,
      r: range(period),
      top: [...posts].sort((a, b) => rasio(b, med) - rasio(a, med)).slice(0, 5),
      line: seriesByDay(period, "all"),
      pk: peaks(period, "all", 1),
      per: ds.platforms.map((p) => ({ p, t: totals(period, p), tp: totals(period, p, 1) })),
      nilai: nilaiRapor(period),
      basis,
      pola,
      pola4: [
        { k: "Hari", b: best(4) },
        { k: "Jam unggah", b: best(1) },
        { k: "Format", b: best(0) },
        { k: "Durasi", b: best(2) },
      ],
      topik: best(3),
    };
  }, [period, ds]);
  const cuan = useMemo(() => cuanPeriode(deals, period), [deals, period]);
  const miss = (m: "reach" | "profileVisits" | "follows") => !!ds.missing?.includes(m);
  type Row = [string, number, number, (n: number) => string, Metrik?];
  const rows: Row[] = [
    ["Views", D.cur.views, D.prev.views, compact, "views"],
    ...(miss("reach") ? [] : [["Jangkauan", D.cur.reach, D.prev.reach, compact, "reach"] as Row]),
    ["Interaksi", D.cur.interactions, D.prev.interactions, compact, "interactions"],
    ...(miss("follows") ? [] : [["Followers baru (bersih)", D.cur.netFollowers, D.prev.netFollowers, plusNum, "net"] as Row]),
    ...(miss("profileVisits") ? [] : [["Kunjungan profil", D.cur.profileVisits, D.prev.profileVisits, num, "profileVisits"] as Row]),
    ...(ds.demo ? [["Klik link di bio", D.cur.linkTaps, D.prev.linkTaps, num] as Row] : []),
    ["Postingan", D.cur.posts, D.prev.posts, num],
  ];
  // Kenapa sebagian angka tidak dibandingkan: sumbernya beda atau datanya tidak lengkap
  const metrikTabel = rows.flatMap((r) => (r[4] ? [r[4]] : []));
  const ketSekarang = semuaCatatan(...metrikTabel.map((m) => D.cur.cov[m]));
  const ketSebelum = semuaCatatan(...metrikTabel.map((m) => D.prev.cov[m])).filter((c) => !ketSekarang.includes(c));
  const gViews = banding(D.cur.views, D.prev.views, D.cur.cov.views, D.prev.cov.views);
  const label = opts.find((o) => o.value === period)?.name ?? "Rapor";
  const headline =
    D.cur.cov.views.status === "kosong" || D.cur.views === 0
      ? "Belum ada angka views di periode ini."
      : gViews === undefined
        ? `${compact(D.cur.views)} views dari ${D.cur.posts} postingan${D.cur.cov.views.status === "sebagian" ? " (data periode ini belum lengkap)" : ""}.`
        : Math.abs(gViews) < 0.01
          ? `${compact(D.cur.views)} views, stabil dibanding periode sebelumnya.`
          : `${compact(D.cur.views)} views, ${gViews >= 0 ? "naik" : "turun"} ${pct(Math.abs(gViews), 0)} dari periode sebelumnya.`;
  const rata = D.nilai.rata;

  // Target & rencana periode depan
  const hitRate = D.posts.length ? D.nilai.hits / D.posts.length : 0;
  const tViews = Math.round((Math.max(D.cur.views, D.prev.views) * 1.1) / 1000) * 1000;
  const [bHari, bJam, bFormat, bDur] = D.pola4.map((x) => x.b);
  const kurang = D.pola.kurang[0];
  const top1 = D.top[0];
  const lain = top1 ? ds.platforms.find((p) => p !== top1.platform) : undefined;
  const perMinggu = Math.max(1, Math.round(D.nilai.target / Math.max(1, period / 7)));
  const mulai = addDays(TODAY, 1);
  const rencana = [
    {
      j: "Ulangi yang berhasil",
      t: `Buat ${perMinggu} konten${bFormat ? ` ${bFormat.v}` : ""}${D.topik ? ` tentang ${D.topik.v.toLowerCase()}` : ""}${bHari ? `, unggah hari ${bHari.v}` : ""}${bJam ? ` ${bJam.v.split(" (")[0]}` : ""}.`,
    },
    {
      j: "Uji satu hal baru",
      t: kurang
        ? `Kurangi ${frasa(kurang.attr, kurang.v)}: muncul di ${kurang.n} dari ${kurang.of} postingan terlemahmu. Ganti dengan ${kurang.attr === "Durasi" && bDur ? bDur.v : kurang.attr === "Format" && bFormat ? bFormat.v : kurang.attr === "Jam unggah" && bJam ? bJam.v : kurang.attr === "Hari" && bHari ? `hari ${bHari.v}` : "pilihan yang paling berhasil"} dan bandingkan hasilnya.`
        : `Coba satu hook baru di 3 detik pertama untuk ${perMinggu} postingan, lalu bandingkan dengan median views-mu.`,
    },
    {
      j: "Daur ulang konten terbaik",
      t: top1 ? `Potong ulang “${top1.title}” (${kali(rasio(top1, D.med))} median)${lain ? ` untuk ${PLATFORM_LABEL[lain]}` : " dengan hook berbeda"}, atau buat bagian 2-nya.` : "Pilih satu konten lama dengan simpan terbanyak, lalu buat versi barunya.",
    },
    {
      j: "Evaluasi",
      t: `Kejar ${D.nilai.target} post dan ${compact(tViews)} views, lalu buka rapor ini lagi tanggal ${tgl(addDays(TODAY, 28))}.`,
    },
  ];

  return (
    <>
      <div className="mb-4">
        <Segmented<Period> label="Periode rapor" value={period} onChange={setPeriod} options={opts.map(({ value, label }) => ({ value, label }))} />
      </div>
      <div className="print-area space-y-3">
        <motion.section key={period} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl bg-hero p-5 text-on-hero sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold opacity-80">
                {label} · {shortDate(dateOf(D.r.start))} – {shortDate(dateOf(D.r.end))} {dateOf(D.r.end).getUTCFullYear()}
              </p>
              <h2 className="font-display mt-1 max-w-2xl text-[22px] font-bold leading-snug sm:text-[30px]">{headline}</h2>
              <p className="mt-2 max-w-2xl text-[14px] opacity-85">
                {top1 ? `Paling melesat: “${top1.title}” (${kali(rasio(top1, D.med))} median). ` : ""}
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
        </motion.section>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {D.nilai.list.map((n, i) => (
            <motion.div key={n.key + period} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-2xl bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,.05)]">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-ink-2">{n.label}</p>
                  <p className="tnum mt-1 text-[18px] font-bold leading-tight">{n.angka}</p>
                </div>
                <span className={`font-display grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[24px] font-bold ${n.nilai ? WARNA_NILAI[n.nilai] : "bg-hl-soft text-ink-2"}`}>{n.nilai ?? "–"}</span>
              </div>
              <p className="mt-2 text-[12px] text-ink-2">{n.ket}</p>
              <p className="mt-1 text-[12px] font-semibold">{n.nilai ? ARTI[n.nilai] : "Belum bisa dinilai"}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid gap-3 lg:grid-cols-12">
          <Card className="!p-0 lg:col-span-5">
            <div className="p-4 pb-1 sm:p-5 sm:pb-1">
              <CardHead title="Dibanding periode sebelumnya" />
            </div>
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
                {rows.map(([l, c, p, f, m], i) => {
                  const kc = m && D.cur.cov[m].status === "kosong";
                  const kp = m && D.prev.cov[m].status === "kosong";
                  const g = m ? banding(c, p, D.cur.cov[m], D.prev.cov[m]) : p ? (c - p) / Math.abs(p) : undefined;
                  const tanda = m && D.cur.cov[m].status !== "penuh" && !kc ? "*" : "";
                  return (
                    <motion.tr key={l} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                      <td className="font-medium">{l}{tanda && <span className="text-ink-2" title={D.cur.cov[m!].singkat}> *</span>}</td>
                      <td className="num text-[13.5px] font-bold">{kc ? <span className="text-ink-2">–</span> : <CountUp value={c} format={f} />}</td>
                      <td className="num hidden text-ink-2 sm:table-cell">{kp || !p ? "–" : f(p)}</td>
                      <td className="num">{g !== undefined ? <Delta value={g} label="" /> : <span className="text-ink-2">–</span>}</td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
            {(ketSekarang.length > 0 || ketSebelum.length > 0) && (
              <div className="space-y-1 px-4 pb-4 pt-2 text-[12px] leading-snug text-ink-2 sm:px-5">
                <p className="font-semibold text-ink">* Kenapa ada angka yang tidak dibandingkan</p>
                {ketSekarang.map((c) => <p key={"s" + c}>Periode ini: {c}</p>)}
                {ketSebelum.map((c) => <p key={"p" + c}>Periode sebelumnya: {c}</p>)}
              </div>
            )}
          </Card>
          <ChartCard className="lg:col-span-7" title="Views per hari" sub={D.line.series.length < ds.platforms.length ? `Hanya ${D.line.series.map((s) => PLATFORM_LABEL[s.platform]).join(", ")}: platform lain belum punya angka per hari` : "Per platform"} table={{ columns: ["Tanggal", ...D.line.series.map((s) => PLATFORM_LABEL[s.platform])], rows: D.line.labels.map((l, i) => [l, ...D.line.series.map((s) => ({ v: s.values[i], t: num(s.values[i]) }))]), total: true, warna: [undefined, ...D.line.series.map((s) => PLATFORM_COLOR[s.platform])] }}>
            <StackedArea animKey={`${period}`} ariaLabel="Views per hari" labels={D.line.labels} format={num} yFormat={compact} annotations={D.pk} series={D.line.series.map((s) => ({ key: s.platform, label: PLATFORM_LABEL[s.platform], color: PLATFORM_COLOR[s.platform], values: s.values }))} />
          </ChartCard>
        </div>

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
            {D.basis.catatan && <p className="mt-3 text-[12px] text-ink-2">{D.basis.catatan}</p>}
          </Card>
          <div className="grid content-start gap-3 lg:col-span-5">
            <Card>
              <CardHead title="Resep unggahmu" sub="Kombinasi dengan median views tertinggi" />
              <div className="grid grid-cols-2 gap-2">
                {D.pola4.map(({ k, b }, i) => (
                  <div key={k} className={`rounded-xl p-3 ${i === 0 ? "bg-[var(--c1)] text-[var(--on-c1)]" : "bg-hl-soft"}`}>
                    <p className={`text-[11.5px] font-semibold ${i === 0 ? "opacity-80" : "text-ink-2"}`}>{k}</p>
                    <p className="mt-0.5 text-[15px] font-bold leading-tight first-letter:uppercase">{b ? b.v : "–"}</p>
                    <p className={`mt-1 text-[11.5px] ${i === 0 ? "opacity-85" : "text-ink-2"}`}>{b ? `${kali(b.r)} median · ${b.n} post` : "Belum cukup data"}</p>
                  </div>
                ))}
              </div>
              {D.topik && (
                <p className="mt-3 rounded-xl border border-line p-3 text-[13px]">
                  Topik paling kuat: <b>{D.topik.v}</b> <span className="text-ink-2">({kali(D.topik.r)} median dari {D.topik.n} post)</span>
                </p>
              )}
            </Card>
            <Card>
              <CardHead title="Cuan periode ini" sub="Dari catatan kerja sama di menu Cuan" />
              {deals.length ? (
                <>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      ["Sudah cair", rupiah(cuan.cair), `${cuan.nCair} deal`],
                      ["Belum dibayar", rupiah(cuan.nunggak), cuan.telat ? `${cuan.telat} telat` : `${cuan.nNunggak} deal`],
                      ["Tayang", String(cuan.tayang), "kerja sama"],
                    ].map(([a, b, c], i) => (
                      <div key={a} className={`rounded-xl p-2.5 ${i === 1 && cuan.telat ? "bg-ink text-card" : "bg-hl-soft"}`}>
                        <p className="tnum text-[14px] font-bold leading-tight sm:text-[15px]">{b}</p>
                        <p className="mt-0.5 text-[11px] opacity-75">{a} · {c}</p>
                      </div>
                    ))}
                  </div>
                  {D.cur.views > 0 && cuan.cair > 0 && <Insight>Setara {rupiah((cuan.cair / D.cur.views) * 1000)} per 1.000 views organikmu di periode ini.</Insight>}
                  {cuan.telat > 0 && (
                    <Link href="/cuan" className="mt-2 inline-block text-[13px] font-semibold text-link">Tagih yang telat di menu Cuan →</Link>
                  )}
                </>
              ) : (
                <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">
                  Catat kerja sama dan invoice di <Link href="/cuan" className="font-semibold text-link">menu Cuan</Link>, nanti pemasukan dan tagihan yang belum dibayar ikut masuk rapor.
                </p>
              )}
            </Card>
          </div>
        </div>

        <Card>
          <CardHead title="Paling melesat periode ini" sub="Diurutkan dari kelipatan median views platformnya, bukan views mentah" />
          {!D.top.length && <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Belum ada postingan di periode ini. Coba periode yang lebih panjang.</p>}
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {D.top.map((p, i) => (
              <li key={p.id} className="min-w-0">
                <Sampul p={p} className="aspect-[4/5] w-full rounded-xl" fs={11}>
                  <span className="absolute bottom-2 right-2 rounded-full bg-ink px-2 py-0.5 text-[11.5px] font-bold text-card">{kali(rasio(p, D.med))}</span>
                </Sampul>
                <p className="mt-1.5 line-clamp-2 text-[12.5px] font-medium leading-snug"><b className="mr-1 text-link">#{i + 1}</b>{p.title}</p>
                <p className="tnum text-[11.5px] text-ink-2">{PLATFORM_LABEL[p.platform]} · {compact(p.views)} views · ER {pct(engagement(p))}</p>
              </li>
            ))}
          </ol>
        </Card>

        <div className={`grid gap-3 ${D.per.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          {D.per.map(({ p, t, tp }) => (
            <Card key={p}>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ background: PLATFORM_COLOR[p] }} />
                <h3 className="text-[14px] font-semibold">{PLATFORM_LABEL[p]}</h3>
              </div>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
                {t.cov.views.status === "kosong" ? <span className="text-[22px] font-bold">–</span> : <CountUp value={t.views} format={compact} className="text-[22px] font-bold" />}
                {banding(t.views, tp.views, t.cov.views, tp.cov.views) !== undefined && <Delta value={banding(t.views, tp.views, t.cov.views, tp.cov.views)!} />}
              </div>
              <p className="text-[12px] text-ink-2">{t.posts} post · ER {pct(t.er)}{t.cov.net.status !== "kosong" ? ` · ${plusNum(t.netFollowers)} followers` : ""}</p>
              {t.cov.views.singkat && <p className="mt-1 text-[11.5px] text-ink-2">{t.cov.views.singkat}</p>}
            </Card>
          ))}
        </div>

        <section className="rounded-3xl bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,.05)] sm:p-5">
          <CardHead title="Target & rencana 4 minggu ke depan" sub={`Mulai ${tgl(mulai)}, disusun dari pola di atas`} />
          <div className="mb-3 flex flex-wrap gap-2">
            {[
              [`${D.nilai.target} post`, `${perMinggu}/minggu`],
              [`${compact(tViews)} views`, "+10% dari periode terbaik"],
              [`Hit rate ${pct(Math.min(0.5, hitRate + 0.05), 0)}`, `sekarang ${pct(hitRate, 0)}`],
            ].map(([a, b]) => (
              <span key={a} className="rounded-full border border-line px-3 py-1.5 text-[12.5px]">
                <b>{a}</b> <span className="text-ink-2">· {b}</span>
              </span>
            ))}
          </div>
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {rencana.map((r, i) => (
              <li key={r.j} className="rounded-2xl border-t-4 bg-hl-soft p-3" style={{ borderColor: `var(--c${(i % 4) + 1})` }}>
                <p className="text-[11.5px] font-semibold text-ink-2">Minggu {i + 1} · {shortDate(new Date(addDays(mulai, i * 7) + "T00:00:00Z"))}</p>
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

const frasa = (attr: string, v: string) =>
  attr === "Jam unggah" ? `unggah ${v}` : attr === "Hari" ? `unggah hari ${v}` : attr === "Format" ? `format ${v}` : attr === "Durasi" ? `durasi ${v}` : attr === "Topik" ? `topik ${v.toLowerCase()}` : v;

function BarisTemuan({ t, kind }: { t: Temuan; kind: "top" | "bot" }) {
  const grupLbl = kind === "top" ? "postingan terbaik" : "postingan terlemah";
  return (
    <li>
      <p className="text-[13px] leading-snug">
        <span className="rounded-md bg-hl-soft px-1.5 py-0.5 text-[11px] font-semibold text-ink-2">{t.attr}</span>{" "}
        <b className="first-letter:uppercase">{t.v}</b>: {t.n} dari {t.of} {grupLbl} ({pct(t.grup, 0)}), padahal cuma {pct(t.semua, 0)} dari semua postinganmu.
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
