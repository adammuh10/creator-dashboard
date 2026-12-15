"use client";
// Ringkasan bagian bawah: merangkai angka screenshot (TikTok Studio / Insight), file ekspor dan sinkron
// jadi grafik yang tidak ada di aplikasinya. Setiap angka turunan ditulis cara hitungnya, tidak ada yang dikarang.
import Link from "next/link";
import { motion } from "motion/react";
import { BarList } from "../charts/BarList";
import { Funnel } from "../charts/Funnel";
import { Sparkline } from "../charts/Sparkline";
import { SplitBar } from "../charts/SplitBar";
import { Card, CardHead } from "../ui/Card";
import { Insight } from "../ui/Insight";
import { Sampul } from "../ui/Sampul";
import { DS, dateOf } from "@/lib/dataset";
import { dateY, num, pctSmart, singkat } from "@/lib/format";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { rentangPendek, type AkunKey, type Periode } from "@/lib/periode";
import { labelHari, periodeUntuk, tulisNilai, type Angka, type JendelaHari, type Nilai } from "@/lib/ringkas";
import type { Daily, Platform, Post } from "@/lib/types";
import { Pas } from "../ui/Pas";
import { koma } from "@/lib/lokal";

const WARNA = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--seq)", "color-mix(in oklab, var(--c1) 45%, var(--card))"];
const INTERAKSI: [AkunKey, string][] = [
  ["likes", "Suka"],
  ["comments", "Komentar"],
  ["shares", "Bagikan"],
  ["saves", "Simpan"],
  ["reposts", "Repost"],
];
const samaRentang = (a?: Nilai, b?: Nilai) => !!a && !!b && a.start === b.start && a.end === b.end;
const per1000 = (v: number, views: number) => {
  const x = (v / views) * 1000;
  return x >= 10 ? num(x) : x.toFixed(1).replace(".", koma());
};

/** Lebar kartu dalam satu baris: 1 kartu = penuh, 2 = setengah, 3 = sepertiga, 4 = dua per baris. */
const lebar = (n: number) => (n <= 1 ? "lg:col-span-12" : n === 2 ? "lg:col-span-6" : n === 3 ? "lg:col-span-4" : "lg:col-span-6");

function Judul({ children, sub }: { children: string; sub: string }) {
  return (
    <div className="mb-2 mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-1">
      <h2 className="font-display text-[17px] font-bold">{children}</h2>
      <p className="text-[12.5px] text-ink-2">{sub}</p>
    </div>
  );
}

export function RingkasanRangkai({ satu, ps, a, cocok, periode, period, w, posts, k, akhirGrafik }: {
  satu: Platform | null;
  ps: Platform[];
  a: Angka;
  cocok?: Periode;
  periode: Periode[];
  period: number;
  w: JendelaHari;
  posts: Post[];
  k: string;
  akhirGrafik: number;
}) {
  const hari = labelHari(period);
  const ig = satu === "instagram";

  // ---------- 1. Interaksi dirinci ----------
  const ints = INTERAKSI.filter(([key]) => a[key] && a[key]!.v > 0).map(([key, label], i) => ({ key, label, n: a[key]!, color: WARNA[i] }));
  const totInt = ints.reduce((s, x) => s + x.n.v, 0);
  const rentangInt = ints.length && ints.every((x) => samaRentang(x.n, ints[0].n));
  const bisaPer1000 = !!a.views && ints.length > 0 && ints.every((x) => samaRentang(x.n, a.views));
  const jagoInt = [...ints].sort((x, y) => y.n.v - x.n.v)[0];

  // ---------- 2. Penonton: baru vs kembali, sumber lalu lintas, kueri ----------
  const viewers = a.viewers;
  const baru = a.newViewers;
  const kembali = viewers && baru && samaRentang(viewers, baru) && viewers.v >= baru.v ? viewers.v - baru.v : undefined;
  const tontonPerOrang = viewers && a.views && samaRentang(viewers, a.views) && viewers.v ? a.views.v / viewers.v : undefined;
  const trafik = cocok?.trafik?.filter((x) => x.pct > 0) ?? [];
  const kueri = cocok?.kueri?.filter((x) => x.pct > 0) ?? [];
  const fyp = trafik.find((x) => /untuk anda|for you/i.test(x.label));
  const cari = trafik.find((x) => /^cari|search/i.test(x.label));

  // ---------- 3. Corong: views → kunjungan profil → follow ----------
  const ikut = ig ? a.follows : a.netFollowers;
  const corong = satu && a.views && a.profileVisits && ikut && ikut.v > 0 && samaRentang(a.views, a.profileVisits) && samaRentang(a.views, ikut) ? { v: a.views.v, pv: a.profileVisits.v, f: ikut.v } : undefined;

  // ---------- 4. Perbandingan rentang (semua angka screenshot yang tersimpan untuk platform ini) ----------
  const rentang = satu
    ? periodeUntuk(satu as "tiktok" | "instagram")
        .map((d) => periode.filter((p) => p.platform === satu && p.days === d && p.akun.views).sort((x, y) => y.end.localeCompare(x.end))[0])
        .filter((p): p is Periode => !!p)
        .map((p) => ({ p, perHari: p.akun.views! / p.days, netHari: p.akun.netFollowers !== undefined ? p.akun.netFollowers / p.days : undefined }))
    : [];
  const maksHari = Math.max(1, ...rentang.map((r) => r.perHari));
  const pendek = rentang[0];
  const panjang = rentang.at(-1);

  // ---------- 5. Per hari (file ekspor / sinkron): hanya metrik yang SEMUA harinya ada ----------
  const hariList = Array.from({ length: Math.min(period, akhirGrafik + 1) }, (_, i) => akhirGrafik - Math.min(period, akhirGrafik + 1) + 1 + i);
  // views per hari sudah ada di grafik atas, jadi tidak diulang di sini
  const METRIK_HARI: { key: keyof Daily; label: string; m?: "profileVisits" | "follows" }[] = [
    { key: "profileVisits", label: "Kunjungan profil", m: "profileVisits" },
    { key: "likes", label: "Suka" },
    { key: "comments", label: "Komentar" },
    { key: "shares", label: "Bagikan" },
    ...(ps.includes("instagram") ? [{ key: "saves" as keyof Daily, label: "Simpan" }] : []),
    { key: "follows", label: "Follow", m: "follows" },
  ];
  const kecil = period <= 90 && akhirGrafik >= 0
    ? METRIK_HARI.map((mt) => {
        const ikutP = ps.filter((p) => {
          const rows = new Map(DS.daily.filter((d) => d.platform === p && d.day >= hariList[0] && d.day <= akhirGrafik).map((d) => [d.day, d]));
          if (mt.m && DS.sumber) {
            const sb = DS.sumber[p]?.[mt.m];
            if (sb?.jenis !== "harian" || !hariList.every((d) => sb.hari.has(d))) return false;
            if (mt.key === "follows" && DS.sumber[p]?.net?.jenis === "harian" && (DS.sumber[p]!.net as { bersih?: boolean }).bersih) return false;
          }
          return hariList.every((d) => typeof rows.get(d)?.[mt.key] === "number");
        });
        if (!ikutP.length) return null;
        const values = hariList.map((d) => DS.daily.filter((x) => ikutP.includes(x.platform) && x.day === d).reduce((s, x) => s + ((x[mt.key] as number) ?? 0), 0));
        const total = values.reduce((s, v) => s + v, 0);
        if (!total) return null;
        const iMax = values.indexOf(Math.max(...values));
        return { ...mt, values, total, ikutP, puncak: { v: values[iMax], day: hariList[iMax] } };
      }).filter((x): x is NonNullable<typeof x> => !!x)
    : [];

  // ---------- 6. Juara per kategori ----------
  const KAT: { key: "views" | "likes" | "comments" | "shares" | "saves"; label: string; satuan: string; judul: string }[] = [
    { key: "views", label: "Paling banyak ditonton", satuan: "views", judul: "Views" },
    { key: "likes", label: "Paling disukai", satuan: "suka", judul: "Suka" },
    { key: "comments", label: "Paling ramai komentar", satuan: "komentar", judul: "Komentar" },
    { key: "shares", label: "Paling banyak dibagikan", satuan: "bagikan", judul: "Bagikan" },
    { key: "saves", label: "Paling banyak disimpan", satuan: "simpan", judul: "Simpan" },
  ];
  const KAT_ADA = KAT.filter((kt) => posts.some((p) => (p[kt.key] ?? 0) > 0));
  // satu kartu per postingan pemenang, dengan semua kategori yang dimenanginya
  const menang = new Map<string, { p: Post; kat: { label: string; v: number; satuan: string }[] }>();
  for (const kt of KAT_ADA) {
    const top = [...posts].sort((x, y) => (y[kt.key] ?? 0) - (x[kt.key] ?? 0))[0];
    const m = menang.get(top.id) ?? { p: top, kat: [] };
    m.kat.push({ label: kt.label, v: top[kt.key] ?? 0, satuan: kt.satuan });
    menang.set(top.id, m);
  }
  const juara = [...menang.values()];
  // papan skor: 8 postingan teratas menurut views, angka terbaik tiap kolom ditandai
  const papan = [...posts].sort((x, y) => y.views - x.views).slice(0, 8);
  const terbaik = Object.fromEntries(KAT_ADA.map((kt) => [kt.key, Math.max(...papan.map((p) => p[kt.key] ?? 0))]));

  const kartuPenonton = [viewers && baru && kembali !== undefined, trafik.length > 0 && !!cocok, kueri.length > 0 && !!cocok, !!corong].filter(Boolean).length;
  const lp = lebar(kartuPenonton);
  const adaPenonton = kartuPenonton > 0;
  const adaInteraksi = ints.length >= 2 || kecil.length > 0;
  const adaKonten = juara.length > 0 || rentang.length >= 2;
  if (!adaPenonton && !adaInteraksi && !adaKonten) return null;

  return (
    <>
      {adaPenonton && (
        <>
          <Judul sub={`Siapa yang menonton dan dari mana mereka datang · ${hari}`}>Penonton</Judul>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            {viewers && baru && kembali !== undefined && (
              <Card className={lp}>
                <CardHead title="Penonton baru vs kembali" sub={`${PLATFORM_LABEL[satu ?? "tiktok"]} · ${rentangPendek(viewers)}`} />
                <Pas className="font-display text-[30px] font-bold leading-none tnum">{tulisNilai(viewers)}</Pas>
                <p className="mb-3 mt-1 text-[12px] text-ink-2">{ig ? "akun yang dijangkau" : "total penonton"}</p>
                <SplitBar
                  animKey={k}
                  parts={[
                    { label: `Baru ${singkat(baru.v)}`, pct: baru.v / viewers.v, color: "var(--c1)" },
                    { label: `Kembali ${singkat(kembali)}`, pct: kembali / viewers.v, color: "var(--c3)" },
                  ]}
                />
                <Insight>
                  {baru.v / viewers.v >= 0.6 ? "Sebagian besar penontonmu orang baru: kontenmu sedang menjangkau keluar." : "Banyak penonton yang kembali: kamu punya penonton setia."}
                  {tontonPerOrang && tontonPerOrang >= 1 ? ` Rata-rata tiap penonton menonton ${tontonPerOrang.toFixed(1).replace(".", koma())} kali (views ÷ penonton).` : ""}
                </Insight>
              </Card>
            )}
            {trafik.length > 0 && cocok && (
              <Card className={lp}>
                <CardHead title="Sumber lalu lintas" sub={`Dari mana views datang · ${rentangPendek(cocok)}`} />
                <BarList animKey={k} color="var(--seq)" items={[...trafik].sort((x, y) => y.pct - x.pct).map((x) => ({ label: x.label, value: x.pct, display: pctSmart(x.pct) }))} max={1} />
                <Insight>
                  {fyp ? `${pctSmart(fyp.pct)} views datang dari FYP (Untuk Anda).` : `Sumber terbesar: ${[...trafik].sort((x, y) => y.pct - x.pct)[0].label}.`}
                  {cari ? ` ${pctSmart(cari.pct)} dari pencarian: ${cari.pct >= 0.1 ? "orang sengaja mencari kontenmu, pakai kata kunci yang sama di judul berikutnya." : "tambahkan kata kunci yang dicari orang di judul dan caption supaya bisa naik."}` : ""}
                </Insight>
              </Card>
            )}
            {kueri.length > 0 && cocok && (
              <Card className={lp}>
                <CardHead title="Kata yang dicari penonton" sub={`Kueri pencarian · ${rentangPendek(cocok)}`} />
                <ol className="space-y-1.5">
                  {kueri.map((q, i) => (
                    <li key={q.label} className="flex items-center gap-2 text-[13px]">
                      <span className="w-4 text-right text-[11.5px] font-semibold text-ink-2">{i + 1}</span>
                      <Link href={`/ide?q=${encodeURIComponent(q.label)}`} className="min-w-0 flex-1 [overflow-wrap:anywhere] font-medium hover:text-link hover:underline">
                        {q.label}
                      </Link>
                      <span className="tnum text-[12px] font-semibold">{pctSmart(q.pct)}</span>
                    </li>
                  ))}
                </ol>
                <Insight>Klik kata kuncinya untuk cari ide dan judul dari kata itu di Ide &amp; Tren.</Insight>
              </Card>
            )}
            {corong && (
              <Card className={kartuPenonton === 4 ? "lg:col-span-12" : lp}>
                <CardHead title="Dari nonton sampai follow" sub={`${PLATFORM_LABEL[satu!]} · ${rentangPendek(a.views!)}`} />
                <div className={kartuPenonton === 1 || kartuPenonton === 4 ? "grid items-center gap-4 lg:grid-cols-12" : ""}>
                  <div className={kartuPenonton === 1 || kartuPenonton === 4 ? "lg:col-span-7" : ""}>
                    <Funnel
                      animKey={k}
                      steps={[
                        { label: "Views", value: corong.v, hint: "ditonton" },
                        { label: "Kunjungan profil", value: corong.pv, hint: "penasaran" },
                        { label: ig ? "Follow" : "Followers bersih", value: corong.f, hint: "jadi followers" },
                      ]}
                    />
                  </div>
                  {(kartuPenonton === 1 || kartuPenonton === 4) && (
                    <dl className="grid grid-cols-3 gap-2 lg:col-span-5 lg:grid-cols-1">
                      {[
                        { v: per1000(corong.pv, corong.v), l: "buka profil dari tiap 1.000 views" },
                        { v: per1000(corong.f, corong.v), l: "jadi followers dari tiap 1.000 views" },
                        { v: pctSmart(corong.f / corong.pv), l: "pengunjung profil yang follow" },
                      ].map((x) => (
                        <div key={x.l} className="flex flex-col-reverse rounded-xl bg-hl-soft px-3 py-2">
                          <dt className="text-[11.5px] leading-snug text-ink-2">{x.l}</dt>
                          <dd><Pas className="font-display tnum text-[20px] font-bold leading-tight">{x.v}</Pas></dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
                <Insight>
                  Dari setiap 1.000 views, {per1000(corong.pv, corong.v)} orang membuka profilmu dan {per1000(corong.f, corong.v)} jadi followers. {corong.f / corong.pv < 0.2 ? "Banyak yang mampir ke profil tapi tidak follow: rapikan bio dan 3 postingan teratas di profil." : "Profilmu meyakinkan: yang mampir banyak yang follow."}
                </Insight>
              </Card>
            )}
          </div>
        </>
      )}

      {adaInteraksi && (
        <>
          <Judul sub={`Apa yang orang lakukan setelah menonton · ${hari}`}>Interaksi</Judul>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            {ints.length >= 2 && (
              <Card className={!kecil.length ? "lg:col-span-12" : kecil.length <= 2 ? "lg:col-span-8" : "lg:col-span-6"}>
                <CardHead title="Interaksi dirinci" sub={rentangInt ? rentangPendek(ints[0].n) : `${hari} terakhir`} />
                <SplitBar animKey={k} parts={ints.map((x) => ({ label: x.label, pct: x.n.v / totInt, color: x.color }))} />
                <div className={!kecil.length || kecil.length <= 2 ? "grid gap-x-6 lg:grid-cols-2 lg:items-start" : ""}>
                <table className="tbl dalam mt-3">
                  <thead>
                    <tr>
                      <th>Jenis</th>
                      <th className="num">Jumlah</th>
                      {bisaPer1000 && <th className="num">Per 1.000 views</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {ints.map((x) => (
                      <tr key={x.key}>
                        <td>
                          <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: x.color }} />
                          {x.label}
                        </td>
                        <td className="num font-semibold">{tulisNilai(x.n)}</td>
                        {bisaPer1000 && <td className="num">{per1000(x.n.v, a.views!.v)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Insight>
                  {jagoInt.label} paling banyak ({pctSmart(jagoInt.n.v / totInt)} dari semua interaksi).
                  {a.shares && a.likes && a.shares.v / a.likes.v >= 0.1 ? " Kontenmu sering dibagikan: tanda topiknya relevan untuk orang lain, ulangi topik itu." : ""}
                  {a.saves && a.likes && a.saves.v / a.likes.v >= 0.1 ? " Banyak yang menyimpan: konten tips/tutorial-mu dianggap berguna." : ""}
                  {bisaPer1000 ? "" : " Kolom per 1.000 views muncul kalau rentangnya sama dengan angka views."}
                </Insight>
                </div>
              </Card>
            )}
            {kecil.length > 0 && (
              <Card className={`flex flex-col ${ints.length < 2 ? "lg:col-span-12" : kecil.length <= 2 ? "lg:col-span-4" : "lg:col-span-6"}`}>
                <CardHead title="Setiap angka, per hari" sub={`File ekspor / sinkron · ${dateY(dateOf(hariList[0]))} – ${dateY(dateOf(akhirGrafik))}`} />
                <div className={`grid flex-1 auto-rows-fr gap-2 ${ints.length >= 2 && kecil.length <= 2 ? "grid-cols-1" : "grid-cols-2 sm:grid-cols-3"}`}>
                  {kecil.map((x, i) => (
                    <div key={String(x.key)} className="flex flex-col rounded-xl border border-line/70 p-2.5">
                      <p className="text-[11.5px] font-semibold text-ink-2">{x.label}</p>
                      <Pas className="font-display text-[19px] font-bold leading-tight tnum">{num(x.total)}</Pas>
                      {ints.length >= 2 && kecil.length <= 2 && (
                        <p className="text-[11px] text-ink-2">rata-rata {num(Math.round(x.total / x.values.length))}/hari</p>
                      )}
                      <div className={ints.length >= 2 && kecil.length <= 2 ? "relative mt-2 min-h-[56px] flex-1" : "mt-auto"}>
                        <Sparkline animKey={`${k}${String(x.key)}`} values={x.values} color={WARNA[i % WARNA.length]} height={ints.length >= 2 && kecil.length === 1 ? 110 : ints.length >= 2 && kecil.length === 2 ? 48 : 30} className={ints.length >= 2 && kecil.length <= 2 ? "absolute inset-0 h-full" : "h-8"} />
                      </div>
                      <p className="mt-0.5 [overflow-wrap:anywhere] text-[10.5px] text-ink-2">
                        puncak {num(x.puncak.v)} · {dateY(dateOf(x.puncak.day))}
                        {ps.length > 1 && x.ikutP.length < ps.length ? ` · hanya ${x.ikutP.map((p) => PLATFORM_LABEL[p]).join(", ")}` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </>
      )}

      {adaKonten && (
        <>
          <Judul sub={`Konten mana yang menang, dan apakah kamu sedang naik`}>Konten &amp; momentum</Judul>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            {juara.length > 0 && (
              <Card className="lg:col-span-12">
                <CardHead title="Juara per kategori" sub={`Postingan yang diunggah dalam ${hari} terakhir · angka terbaik tiap kolom ditebalkan`} />
                {/* pemenang: kartu mendatar, lebarnya mengikuti jumlah pemenang */}
                <div className={`grid gap-2.5 ${juara.length === 1 ? "" : juara.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
                  {juara.slice(0, 3).map((j, i) => (
                    <motion.div key={`${j.p.id}${k}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="flex gap-3 rounded-2xl border border-line/70 p-2.5">
                      <Sampul p={j.p} className="aspect-[4/5] w-[72px] shrink-0 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap gap-1">
                          {j.kat.map((c) => (
                            <span key={c.label} className="rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-semibold">
                              {c.label} · {num(c.v)}
                            </span>
                          ))}
                        </div>
                        <p className="mt-1 line-clamp-2 text-[12.5px] font-medium leading-snug">{j.p.title}</p>
                        <p className="mt-0.5 text-[10.5px] text-ink-2">
                          <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: PLATFORM_COLOR[j.p.platform] }} />
                          {PLATFORM_LABEL[j.p.platform]} · {j.p.format} · {dateY(dateOf(j.p.day))}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
                {/* papan skor: semua postingan teratas, angka terbaik tiap kolom ditebalkan */}
                {papan.length > 1 && (
                  <ol className="mt-3 space-y-2 sm:hidden">
                    {papan.map((p, i) => (
                      <li key={p.id} className="rounded-xl border border-line p-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="tnum w-5 shrink-0 text-center text-[13px] font-bold text-ink-2">{i + 1}</span>
                          <Sampul p={p} className="aspect-[4/5] w-9 shrink-0 rounded-md" />
                          <div className="min-w-0">
                            <p className="line-clamp-2 text-[13.5px] font-medium leading-snug">{p.title}</p>
                            <p className="text-[12px] text-ink-2">{PLATFORM_LABEL[p.platform]} · {p.format} · {dateY(dateOf(p.day))}</p>
                          </div>
                        </div>
                        <dl className="mt-2 grid grid-cols-3 gap-1.5">
                          {KAT_ADA.map((kt) => {
                            const v = p[kt.key] ?? 0;
                            const top = v > 0 && v === terbaik[kt.key];
                            return (
                              <div key={kt.key} className="min-w-0 rounded-lg bg-hl-soft px-2 py-1.5">
                                <dt className="truncate text-[12px] text-ink-2">{kt.judul}</dt>
                                <dd className={`tnum text-[14px] ${top ? "font-bold text-link" : "font-semibold"}`}>{num(v)}</dd>
                              </div>
                            );
                          })}
                        </dl>
                      </li>
                    ))}
                  </ol>
                )}
                {papan.length > 1 && (
                  <div className="-mx-1 mt-3 hidden overflow-x-auto px-1 sm:block">
                    <table className="tbl dalam min-w-[520px]">
                      <thead>
                        <tr>
                          <th className="w-8">#</th>
                          <th>Postingan</th>
                          {KAT_ADA.map((kt) => (
                            <th key={kt.key} className="num w-[88px]">
                              {kt.judul}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {papan.map((p, i) => (
                          <tr key={p.id}>
                            <td className="tnum text-ink-2">{i + 1}</td>
                            <td>
                              <div className="flex items-center gap-2.5">
                                <Sampul p={p} className="aspect-[4/5] w-8 shrink-0 rounded-md" />
                                <div className="min-w-0">
                                  <p className="line-clamp-1 font-medium">{p.title}</p>
                                  <p className="text-[10.5px] text-ink-2">
                                    {PLATFORM_LABEL[p.platform]} · {p.format} · {dateY(dateOf(p.day))}
                                  </p>
                                </div>
                              </div>
                            </td>
                            {KAT_ADA.map((kt) => {
                              const v = p[kt.key] ?? 0;
                              const top = v > 0 && v === terbaik[kt.key];
                              return (
                                <td key={kt.key} className={`num ${top ? "font-bold text-link" : ""}`}>
                                  {num(v)}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {juara.length === 1 && KAT_ADA.length > 1 && <Insight>Satu postingan menang di semua kategori: buat versi lanjutan dari topik itu selagi masih hangat.</Insight>}
              </Card>
            )}
            {rentang.length >= 2 && pendek && panjang && (
              <Card className="lg:col-span-12">
                <CardHead title="Rata-rata views per hari, tiap rentang" sub={`${PLATFORM_LABEL[satu!]} · dari angka screenshot yang tersimpan`} />
                <ul className="space-y-2">
                  {rentang.map((r, i) => (
                    <li key={r.p.id}>
                      <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                        <span className="font-medium">
                          {labelHari(r.p.days)} <span className="text-ink-2">· {rentangPendek(r.p)}</span>
                        </span>
                        <span className="tnum">
                          <b>{num(r.perHari)}</b>/hari
                          {r.netHari !== undefined && <span className="text-ink-2"> · followers {r.netHari >= 0 ? "+" : "−"}{num(Math.abs(r.netHari))}/hari</span>}
                        </span>
                      </div>
                      <div className="mt-0.5 h-2 rounded-full bg-line/60">
                        <motion.div key={`${r.p.id}${k}`} className="h-full rounded-full" style={{ background: i === 0 ? "var(--c1)" : "var(--seq)" }} initial={{ width: 0 }} animate={{ width: `${(r.perHari / maksHari) * 100}%` }} transition={{ delay: i * 0.08 }} />
                      </div>
                    </li>
                  ))}
                </ul>
                <Insight>
                  {labelHari(pendek.p.days)} terakhir rata-rata {num(pendek.perHari)} views/hari,{" "}
                  {pendek.perHari >= panjang.perHari * 1.05
                    ? `di atas rata-rata ${labelHari(panjang.p.days)} (${num(panjang.perHari)}/hari): kamu sedang naik, pertahankan ritme postingnya.`
                    : pendek.perHari <= panjang.perHari * 0.95
                      ? `di bawah rata-rata ${labelHari(panjang.p.days)} (${num(panjang.perHari)}/hari): coba ulangi format dari postingan teratasmu.`
                      : `sama dengan rata-rata ${labelHari(panjang.p.days)}: stabil.`}{" "}
                  (Views ÷ jumlah hari tiap rentang.)
                </Insight>
              </Card>
            )}
          </div>
        </>
      )}
    </>
  );
}
