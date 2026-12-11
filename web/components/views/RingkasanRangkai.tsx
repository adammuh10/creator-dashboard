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

const WARNA = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--seq)", "color-mix(in oklab, var(--c1) 45%, var(--card))"];
const INTERAKSI: [AkunKey, string][] = [
  ["likes", "Suka"],
  ["comments", "Komentar"],
  ["shares", "Bagikan"],
  ["saves", "Simpan"],
  ["reposts", "Repost"],
  ["replies", "Balasan story"],
];
const samaRentang = (a?: Nilai, b?: Nilai) => !!a && !!b && a.start === b.start && a.end === b.end;
const per1000 = (v: number, views: number) => {
  const x = (v / views) * 1000;
  return x >= 10 ? num(x) : x.toFixed(1).replace(".", ",");
};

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
  const METRIK_HARI: { key: keyof Daily; label: string; m?: "views" | "profileVisits" | "net" }[] = [
    { key: "views", label: "Views", m: "views" },
    { key: "profileVisits", label: "Kunjungan profil", m: "profileVisits" },
    { key: "likes", label: "Suka" },
    { key: "comments", label: "Komentar" },
    { key: "shares", label: "Bagikan" },
    ...(ps.includes("instagram") ? [{ key: "saves" as keyof Daily, label: "Simpan" }] : []),
    { key: "follows", label: "Follow", m: "net" },
  ];
  const kecil = period <= 90 && akhirGrafik >= 0
    ? METRIK_HARI.map((mt) => {
        const ikutP = ps.filter((p) => {
          const rows = new Map(DS.daily.filter((d) => d.platform === p && d.day >= hariList[0] && d.day <= akhirGrafik).map((d) => [d.day, d]));
          if (mt.m && DS.sumber) {
            const sb = DS.sumber[p]?.[mt.m];
            if (sb?.jenis !== "harian" || !hariList.every((d) => sb.hari.has(d))) return false;
            if (mt.key === "follows" && sb.bersih) return false;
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
  const KAT: { key: "views" | "likes" | "comments" | "shares" | "saves"; label: string; satuan: string }[] = [
    { key: "views", label: "Paling banyak ditonton", satuan: "views" },
    { key: "likes", label: "Paling disukai", satuan: "suka" },
    { key: "comments", label: "Paling ramai komentar", satuan: "komentar" },
    { key: "shares", label: "Paling banyak dibagikan", satuan: "bagikan" },
    { key: "saves", label: "Paling banyak disimpan", satuan: "simpan" },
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

  // ---------- 7. Story Instagram ----------
  const stories = ps.includes("instagram") ? DS.stories.filter((s) => s.day >= w.s && s.day <= w.e) : [];
  const stView = stories.reduce((s, x) => s + x.views, 0);
  const stTop = [...stories].sort((x, y) => y.views - x.views)[0];

  const adaPenonton = (viewers && baru && kembali !== undefined) || trafik.length > 0 || kueri.length > 0 || !!corong;
  const adaInteraksi = ints.length >= 2 || kecil.length > 0;
  const adaKonten = juara.length > 0 || rentang.length >= 2 || stories.length > 0;
  if (!adaPenonton && !adaInteraksi && !adaKonten) return null;

  return (
    <>
      {adaPenonton && (
        <>
          <Judul sub={`Siapa yang menonton dan dari mana mereka datang · ${hari}`}>Penonton</Judul>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            {viewers && baru && kembali !== undefined && (
              <Card className="lg:col-span-4">
                <CardHead title="Penonton baru vs kembali" sub={`${PLATFORM_LABEL[satu ?? "tiktok"]} · ${rentangPendek(viewers)}`} />
                <p className="font-display text-[30px] font-bold leading-none tnum">{tulisNilai(viewers)}</p>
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
                  {tontonPerOrang && tontonPerOrang >= 1 ? ` Rata-rata tiap penonton menonton ${tontonPerOrang.toFixed(1).replace(".", ",")} kali (views ÷ penonton).` : ""}
                </Insight>
              </Card>
            )}
            {trafik.length > 0 && cocok && (
              <Card className="lg:col-span-4">
                <CardHead title="Sumber lalu lintas" sub={`Dari mana views datang · ${rentangPendek(cocok)}`} />
                <BarList animKey={k} color="var(--seq)" items={[...trafik].sort((x, y) => y.pct - x.pct).map((x) => ({ label: x.label, value: x.pct, display: pctSmart(x.pct) }))} max={1} />
                <Insight>
                  {fyp ? `${pctSmart(fyp.pct)} views datang dari FYP (Untuk Anda).` : `Sumber terbesar: ${[...trafik].sort((x, y) => y.pct - x.pct)[0].label}.`}
                  {cari ? ` ${pctSmart(cari.pct)} dari pencarian: ${cari.pct >= 0.1 ? "orang sengaja mencari kontenmu, pakai kata kunci yang sama di judul berikutnya." : "tambahkan kata kunci yang dicari orang di judul dan caption supaya bisa naik."}` : ""}
                </Insight>
              </Card>
            )}
            {kueri.length > 0 && cocok && (
              <Card className="lg:col-span-4">
                <CardHead title="Kata yang dicari penonton" sub={`Kueri pencarian · ${rentangPendek(cocok)}`} />
                <ol className="space-y-1.5">
                  {kueri.map((q, i) => (
                    <li key={q.label} className="flex items-center gap-2 text-[13px]">
                      <span className="w-4 text-right text-[11.5px] font-semibold text-ink-2">{i + 1}</span>
                      <Link href={`/ide?q=${encodeURIComponent(q.label)}`} className="min-w-0 flex-1 truncate font-medium hover:text-link hover:underline">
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
              <Card className={viewers && trafik.length && kueri.length ? "lg:col-span-12" : "lg:col-span-4"}>
                <CardHead title="Dari nonton sampai follow" sub={`${PLATFORM_LABEL[satu!]} · ${rentangPendek(a.views!)}`} />
                <Funnel
                  animKey={k}
                  steps={[
                    { label: "Views", value: corong.v, hint: "ditonton" },
                    { label: "Kunjungan profil", value: corong.pv, hint: "penasaran" },
                    { label: ig ? "Follow" : "Followers bersih", value: corong.f, hint: "jadi followers" },
                  ]}
                />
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
              <Card className="lg:col-span-5">
                <CardHead title="Interaksi dirinci" sub={rentangInt ? rentangPendek(ints[0].n) : `${hari} terakhir`} />
                <SplitBar animKey={k} parts={ints.map((x) => ({ label: x.label, pct: x.n.v / totInt, color: x.color }))} />
                <table className="mt-3 w-full text-[12.5px]">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wide text-ink-2">
                      <th className="py-1 font-semibold">Jenis</th>
                      <th className="py-1 text-right font-semibold">Jumlah</th>
                      {bisaPer1000 && <th className="py-1 text-right font-semibold">per 1.000 views</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {ints.map((x) => (
                      <tr key={x.key} className="border-t border-line/60">
                        <td className="py-1.5">
                          <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: x.color }} />
                          {x.label}
                        </td>
                        <td className="tnum py-1.5 text-right font-semibold">{tulisNilai(x.n)}</td>
                        {bisaPer1000 && <td className="tnum py-1.5 text-right">{per1000(x.n.v, a.views!.v)}</td>}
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
              </Card>
            )}
            {kecil.length > 0 && (
              <Card className={ints.length >= 2 ? "lg:col-span-7" : "lg:col-span-12"}>
                <CardHead title="Setiap angka, per hari" sub={`File ekspor / sinkron · ${dateY(dateOf(hariList[0]))} – ${dateY(dateOf(akhirGrafik))}`} />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {kecil.map((x, i) => (
                    <div key={String(x.key)} className="rounded-xl border border-line/70 p-2.5">
                      <p className="text-[11.5px] font-semibold text-ink-2">{x.label}</p>
                      <p className="font-display text-[19px] font-bold leading-tight tnum">{num(x.total)}</p>
                      <Sparkline animKey={`${k}${String(x.key)}`} values={x.values} color={WARNA[i % WARNA.length]} height={30} />
                      <p className="mt-0.5 truncate text-[10.5px] text-ink-2">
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
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className={`grid gap-3 lg:col-span-5 ${juara.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
                    {juara.slice(0, 4).map((j, i) => (
                      <motion.div key={`${j.p.id}${k}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className={juara.length === 1 ? "flex gap-3" : ""}>
                        <Sampul p={j.p} className={juara.length === 1 ? "aspect-[4/5] w-32 shrink-0 rounded-xl" : "aspect-[4/5] w-full rounded-xl"} />
                        <div className="min-w-0">
                          <div className="mt-1.5 flex flex-wrap gap-1">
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
                  <div className="-mx-1 overflow-x-auto px-1 lg:col-span-7">
                    <table className="w-full min-w-[480px] text-[12.5px]">
                      <thead>
                        <tr className="text-left text-[11px] uppercase tracking-wide text-ink-2">
                          <th className="py-1 font-semibold">Postingan</th>
                          {KAT_ADA.map((kt) => (
                            <th key={kt.key} className="py-1 text-right font-semibold">
                              {kt.satuan}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {papan.map((p) => (
                          <tr key={p.id} className="border-t border-line/60">
                            <td className="max-w-[180px] truncate py-1.5 pr-2">
                              <span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: PLATFORM_COLOR[p.platform] }} />
                              {p.title}
                            </td>
                            {KAT_ADA.map((kt) => {
                              const v = p[kt.key] ?? 0;
                              const top = v > 0 && v === terbaik[kt.key];
                              return (
                                <td key={kt.key} className={`tnum py-1.5 text-right ${top ? "font-bold text-link" : ""}`}>
                                  {num(v)}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                {juara.length === 1 && KAT_ADA.length > 1 && <Insight>Satu postingan menang di semua kategori: buat versi lanjutan dari topik itu selagi masih hangat.</Insight>}
              </Card>
            )}
            {rentang.length >= 2 && pendek && panjang && (
              <Card className={stories.length ? "lg:col-span-7" : "lg:col-span-12"}>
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
            {stories.length > 0 && (
              <Card className={rentang.length >= 2 ? "lg:col-span-5" : "lg:col-span-12"}>
                <CardHead
                  title="Story Instagram"
                  sub={`${stories.length} story · ${hari} terakhir`}
                  right={
                    <Link href="/postingan?jenis=story" className="text-[12.5px] font-semibold text-link">
                      Semua story →
                    </Link>
                  }
                />
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { l: "Total views", v: num(stView) },
                    { l: "Rata-rata", v: num(stView / stories.length) },
                    { l: "Balasan", v: num(stories.reduce((s, x) => s + x.replies, 0)) },
                  ].map((x) => (
                    <div key={x.l} className="rounded-xl bg-hl-soft p-2">
                      <p className="font-display text-[18px] font-bold tnum">{x.v}</p>
                      <p className="text-[11px] text-ink-2">{x.l}</p>
                    </div>
                  ))}
                </div>
                {stTop && (
                  <Insight>
                    Story paling banyak dilihat: <b>{stTop.title}</b> ({num(stTop.views)} views, {dateY(dateOf(stTop.day))}).
                    {stories.some((s) => s.linkClicks > 0) ? ` ${num(stories.reduce((s, x) => s + x.linkClicks, 0))} klik link dari story.` : ""}
                  </Insight>
                )}
              </Card>
            )}
          </div>
        </>
      )}
    </>
  );
}
