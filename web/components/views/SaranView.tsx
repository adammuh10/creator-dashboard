"use client";
import { Icon } from "../ui/Icon";
import { motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { Toast, btnCls } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { kali } from "../charts/Lollipop";
import { Filters, PageHeader } from "./PageHeader";
import { SaranCard } from "./SaranCard";
import { EmptyData } from "./EmptyData";
import { addDays, DEALS, TODAY, type Deal } from "@/lib/cuan";
import { platformsOf } from "@/lib/data";
import { DS, hasData } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth";
import { PROFILE } from "@/lib/demo";
import { compact, num } from "@/lib/format";
import { saranBasis, saranMingguIni, type Kategori } from "@/lib/insights";
import { hindari, jadwalJurus, jurusMingguIni, LABEL_JURUS, type JenisJurus, type Jurus } from "@/lib/jurus";
import { uid, useLocal } from "@/lib/store";
import { PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import { medianPlatform, rasio, terbaikPer } from "@/lib/rapor";
import { BUKAN_TOPIK, eksperimen, formatTujuan, polaJudul, rumusHook, seriKonten, topikHookSemua } from "@/lib/strategi";
import { Sampul } from "../ui/Sampul";
import { KONTEN, VERSI_ALUR, type Konten } from "@/lib/tugas";
import type { Format, Platform } from "@/lib/types";

type Tab = "judul" | "eks" | "prioritas" | "seri";
type EksStatus = "belum" | "jalan" | "selesai";
const WARNA_JURUS: Record<JenisJurus, string> = { sekuel: "var(--c1)", dicari: "var(--c2)", pindah: "var(--c3)", pemikat: "var(--c4)", komentar: "var(--c2)", tidur: "var(--c3)", momen: "var(--c1)", simpan: "var(--c4)" };
const HARI3 = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const hariTgl = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${HARI3[d.getUTCDay()]}, ${d.getUTCDate()} ${BULAN[d.getUTCMonth()]}`;
};
const kecilUtama = "inline-flex items-center gap-1 rounded-lg bg-[var(--btn)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--on-btn)] transition active:scale-95 disabled:opacity-50";
const kecilKedua = "rounded-lg border border-line bg-card px-3 py-1.5 text-[12.5px] font-semibold hover:bg-hl-soft";

export function SaranView() {
  const { platform } = usePrefs();
  const { ds, periode } = useData();
  const { demo } = useAuth();
  const [tab, setTab] = useState<Tab>("judul");
  const [kat, setKat] = useState<Kategori | "Semua">("Semua");
  const [done, setDone] = useLocal<Record<string, boolean>>("saran-done", {});
  const [konten, setKonten] = useLocal<Konten[]>("konten", demo ? KONTEN : []);
  const [deals] = useLocal<Deal[]>("deals", demo ? DEALS : []);
  const [nc] = useLocal<{ nama: string; kata: string[] } | null>("niche", null);
  const [mk] = useLocal<{ niche?: string }>("mediakit", demo ? { niche: PROFILE.niche } : {});
  const [eksSt, setEksSt] = useLocal<Record<string, EksStatus>>("eksperimen", {});
  const [toast, setToast] = useState<string | null>(null);
  const [salin, setSalin] = useState<string | null>(null);
  const [buka, setBuka] = useState<string | null>(null);
  const [pilihJudul, setPilihJudul] = useState<Record<string, string>>({});
  const [topikPilih, setTopikPilih] = useState<string | null>(null);

  const nicheTeks = nc ? `${nc.nama} ${nc.kata.join(" ")}` : `${mk.niche ?? ""}${demo ? " kreator konten endorse rate card" : ""}`;
  const merek = Array.from(new Set([...deals.map((d) => d.brand), ...konten.filter((k) => k.alur === "endorse" && k.brand).map((k) => k.brand!)]));
  const kunciMerek = merek.join("|");

  const S = useMemo(() => {
    const med = medianPlatform();
    const posts = DS.posts.filter((p) => platformsOf(platform).includes(p.platform));
    const judul = polaJudul(platform);
    // topik hook: kata khas di judulmu yang terbukti naik, lalu hashtag terkuat; "Tanpa hashtag" bukan topik
    const bukanTopik = (t?: string) => !t || /^tanpa hashtag$/i.test(t);
    // pilihan topik: kata khas yang terbukti naik, kata niche, lalu topik postingan terkuat (bukan kata pengisi seperti "beberapa")
    const topikList = Array.from(
      new Set(
        [
          ...topikHookSemua(judul).slice(0, 2),
          ...(nc?.kata ?? []).slice(0, 3),
          terbaikPer(posts.slice(-60), med, (p) => (!bukanTopik(p.topic) && !p.topic.startsWith("#") ? p.topic : null))[0]?.v,
          terbaikPer(posts.slice(-60), med, (p) => (bukanTopik(p.topic) ? null : p.topic))[0]?.v?.replace(/^#/, ""),
          ...(mk.niche ?? "").split(/\s*(?:&|,|\/|\bdan\b)\s*/),
        ]
          .filter((x): x is string => !!x && x.trim().length >= 3 && !x.toLowerCase().split(/\s+/).some((w) => BUKAN_TOPIK.has(w)))
          .map((x) => x.trim().toLowerCase()),
      ),
    ).slice(0, 5);
    const topik = topikList[0] ?? null;
    const js = jurusMingguIni(platform, periode, nicheTeks, merek);
    return {
      med,
      all: saranMingguIni(platform),
      basis: saranBasis(platform),
      seri: seriKonten(platform),
      eks: eksperimen(platform),
      judul,
      topikList,
      // judul yang isinya cuma tagar bukan hook: tidak dihitung
      topHook: [...posts].filter((p) => p.title.replace(/#[\p{L}\p{N}_]+/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter((w) => w.length > 1).length >= 3).sort((a, b) => rasio(b, med) - rasio(a, med)).slice(0, 5),
      js,
      jadwal: jadwalJurus(platform, js),
      hindari: hindari(platform),
    };
  }, [platform, ds, periode, nicheTeks, kunciMerek]); // eslint-disable-line react-hooks/exhaustive-deps
  const topikAktif = topikPilih && S.topikList.includes(topikPilih) ? topikPilih : S.topikList[0] ?? null;
  const hook = topikAktif ? rumusHook(topikAktif, S.judul) : [];

  const cats = ["Semua", ...Array.from(new Set(S.all.map((s) => s.kategori)))] as (Kategori | "Semua")[];
  const list = kat === "Semua" ? S.all : S.all.filter((s) => s.kategori === kat);

  const diTugas = (title: string) => konten.some((k) => k.title === title);
  const kabari = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2600);
  };
  type ItemTugas = { title: string; platform: Platform; format: Format; date: string; jam?: string; pilar?: string; deskripsi?: string; hook?: string; asal?: string };
  const keTugas = (items: ItemTugas[]) => {
    const baru = items.filter((i) => !diTugas(i.title));
    if (!baru.length) return kabari("Sudah ada di To-do list");
    setKonten((l) => [...l, ...baru.map((i): Konten => ({ id: uid(), title: i.title, platform: i.platform, date: i.date, stage: 0, v: VERSI_ALUR, format: i.format, jam: i.jam, prioritas: "sedang", deskripsi: i.deskripsi, asal: i.asal ?? "Saran" }))]);
    kabari(`${baru.length} konten masuk ke To-do list`);
  };
  const tglNanti = (n: number) => addDays(TODAY, n);
  const judulOf = (j: Jurus) => pilihJudul[j.id] ?? j.judul;
  const slotOf = (j: Jurus) => S.jadwal.find((x) => x.j.id === j.id);
  const itemJurus = (j: Jurus): ItemTugas => {
    const s = slotOf(j);
    return {
      title: judulOf(j),
      platform: j.platform,
      format: j.format,
      date: s?.date ?? (j.sebelum && j.sebelum > TODAY ? j.sebelum : tglNanti(2)),
      jam: s?.jam,
      pilar: j.pilar,
      hook: j.hook,
      asal: `Saran · ${LABEL_JURUS[j.jenis]}`,
      deskripsi: `Hook: ${j.hook}\n${j.isi.map((x, i) => `${i + 1}. ${x}`).join("\n")}\nAjakan: ${j.cta}\n\nKenapa: ${j.kenapa}`,
    };
  };

  if (!hasData(platformsOf(platform)))
    return (
      <>
        <PageHeader title="Saran" sub="Saran dihitung dari data impormu." />
        <Filters period={false} />
        <EmptyData />
      </>
    );

  const tabs: { value: Tab; label: string }[] = [
    { value: "judul", label: "Judul & hook" },
    { value: "eks", label: `Eksperimen (${S.eks.length})` },
    { value: "prioritas", label: `Saran cepat (${S.all.length})` },
    ...(S.seri.length ? [{ value: "seri" as Tab, label: `Seri (${S.seri.length})` }] : []),
  ];
  const utama = S.js[0];
  const sisa = S.js.slice(1);
  const sUtama = utama ? slotOf(utama) : undefined;
  const nDiTugas = S.jadwal.filter((x) => diTugas(judulOf(x.j))).length;
  const jamJadwal = S.jadwal[0]?.jam.replace(":", ".");

  return (
    <>
      <PageHeader title="Saran" sub={`Jurus konten dari ${S.basis.posts.length} postingan terakhirmu. Tiap angka bisa dicek.`} />
      <Filters period={false} />

      {!utama && <Kosong>Belum ada jurus yang cukup kuat. Jurus muncul setelah ada minimal 3 postingan dan satu konten yang jelas di atas rata-ratamu.</Kosong>}

      {utama && (
        <motion.section key={`${platform}-${utama.id}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl bg-hero p-5 text-on-hero sm:p-7">
          <motion.span aria-hidden className="absolute -right-12 -top-16 h-56 w-56 rounded-full bg-on-hero/15" animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
          <div className="relative grid gap-5 lg:grid-cols-[1fr_220px]">
            <div className="min-w-0">
              <p className="text-[12px] font-semibold uppercase tracking-wide opacity-80">Jurus utama minggu ini · {LABEL_JURUS[utama.jenis]}</p>
              <h2 className="font-display mt-2 text-[24px] font-bold leading-tight sm:text-[30px]">{judulOf(utama)}</h2>
              <p className="mt-2 max-w-[62ch] text-[13.5px] leading-relaxed opacity-90">{utama.kenapa}</p>
              {utama.opsi.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] opacity-80">Judul lain:</span>
                  {[utama.judul, ...utama.opsi].filter((t) => t !== judulOf(utama)).map((t) => (
                    <button key={t} type="button" onClick={() => setPilihJudul({ ...pilihJudul, [utama.id]: t })} className="rounded-full border border-on-hero/30 px-2.5 py-1 text-left text-[12px] font-semibold hover:bg-on-hero/10">{t}</button>
                  ))}
                </div>
              )}
            </div>
            <div className="self-start rounded-2xl bg-on-hero/10 p-4">
              <p className="font-display tnum text-[40px] font-bold leading-none">{utama.angka}</p>
              <p className="mt-1 text-[12px] opacity-80">{utama.angkaKet}</p>
              <p className="mt-3 text-[12.5px] leading-snug">
                {PLATFORM_LABEL[utama.platform]} · {utama.format}
                {sUtama && <><br />Tayang <b>{hariTgl(sUtama.date)}</b>, jam <b>{sUtama.jam.replace(":", ".")}</b></>}
              </p>
            </div>
          </div>
          <ol className="relative mt-5 grid gap-2 sm:grid-cols-3">
            {[["Hook 3 detik", utama.hook], ["Isi", utama.isi.join(" → ")], ["Ajakan di akhir", utama.cta]].map(([l, t], i) => (
              <li key={l} className="rounded-2xl bg-on-hero/10 p-3">
                <p className="text-[11.5px] font-semibold uppercase tracking-wide opacity-75">{i + 1}. {l}</p>
                <p className="mt-1 text-[13px] leading-snug">{t}</p>
              </li>
            ))}
          </ol>
          <div className="relative mt-4 flex flex-wrap items-center gap-2">
            <button type="button" disabled={diTugas(judulOf(utama))} onClick={() => keTugas([itemJurus(utama)])} className="inline-flex items-center gap-1.5 rounded-xl bg-on-hero px-4 py-2.5 text-[13.5px] font-semibold text-hero transition active:scale-[0.97] disabled:opacity-60">
              <Icon name={diTugas(judulOf(utama)) ? "check" : "plus"} className="h-4 w-4 shrink-0" />
              {diTugas(judulOf(utama)) ? "Sudah di To-do list" : "Masukkan ke To-do list"}
            </button>
            <span className="text-[12px] opacity-80">Brief, hook, dan jadwalnya ikut tersimpan.</span>
          </div>
        </motion.section>
      )}

      {sisa.length > 0 && (
        <>
          <h2 className="font-display mb-2 mt-6 text-[18px] font-bold text-on-page">Jurus lain dari datamu</h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {sisa.map((j, i) => {
              const s = slotOf(j);
              const ada = diTugas(judulOf(j));
              const terbuka = buka === j.id;
              return (
                <motion.div key={j.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <Card className="flex h-full flex-col" >
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: WARNA_JURUS[j.jenis] }} />{LABEL_JURUS[j.jenis]}</p>
                        <h3 className="mt-1 text-[15.5px] font-bold leading-snug">{judulOf(j)}</h3>
                      </div>
                      <div className="shrink-0 rounded-xl bg-hl-soft px-2.5 py-1.5 text-right">
                        <p className="tnum text-[18px] font-bold leading-none">{j.angka}</p>
                        <p className="mt-0.5 max-w-[92px] text-[10.5px] leading-tight text-ink-2">{j.angkaKet}</p>
                      </div>
                    </div>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-ink-2">{j.kenapa}</p>
                    {terbuka && <Brief j={j} judul={judulOf(j)} pilih={(t) => setPilihJudul({ ...pilihJudul, [j.id]: t })} />}
                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                      <span className="mr-auto text-[11.5px] text-ink-2">{PLATFORM_LABEL[j.platform]} · {j.format}{s ? ` · ${hariTgl(s.date)} ${s.jam.replace(":", ".")}` : ""}</span>
                      <button type="button" className={kecilKedua} onClick={() => setBuka(terbuka ? null : j.id)} aria-expanded={terbuka}>{terbuka ? "Tutup" : "Lihat brief"}</button>
                      <button type="button" className={kecilUtama} disabled={ada} onClick={() => keTugas([itemJurus(j)])}>
                        <Icon name={ada ? "check" : "plus"} className="h-3.5 w-3.5 shrink-0" />{ada ? "Di To-do" : "To-do"}
                      </button>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </>
      )}

      {S.jadwal.length > 0 && (
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          <Card className={S.hindari.length ? "lg:col-span-2" : "lg:col-span-3"}>
            <CardHead
              title="Jadwal 7 hari dari jurus"
              sub={`${S.jadwal.length} konten di jam terbaikmu${jamJadwal ? ` (${jamJadwal})` : ""}. ${nDiTugas ? `${nDiTugas} sudah di To-do list.` : "Hari kosong dipakai untuk produksi."}`}
              right={<button className={btnCls} disabled={nDiTugas === S.jadwal.length} onClick={() => keTugas(S.jadwal.map((x) => itemJurus(x.j)))}><Icon name="send" className="h-4 w-4 shrink-0" />Kirim semua ke To-do</button>}
            />
            <ol className="grid gap-1.5 sm:grid-cols-7">
              {Array.from({ length: 7 }, (_, i) => tglNanti(i + 1)).map((date) => {
                const x = S.jadwal.find((v) => v.date === date);
                const d = new Date(`${date}T00:00:00Z`);
                return (
                  <li key={date} className={`${x ? "" : "hidden sm:block"} rounded-xl border p-2 ${x ? "border-transparent bg-hl-soft" : "border-dashed border-line"}`}>
                    <p className="text-[11px] font-semibold text-ink-2">{HARI3[d.getUTCDay()]} {d.getUTCDate()}{x && <span className="sm:hidden"> · {x.jam.replace(":", ".")}</span>}</p>
                    {x ? (
                      <>
                        <p className="mt-1 flex items-center gap-1 text-[10.5px] font-semibold text-ink-2"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: WARNA_JURUS[x.j.jenis] }} /><span className="[overflow-wrap:anywhere]">{LABEL_JURUS[x.j.jenis]}</span></p>
                        <p className="mt-0.5 text-[12px] font-semibold leading-snug">{judulOf(x.j)}</p>
                        <p className="mt-1 hidden text-[10.5px] text-ink-2 sm:block">{x.jam.replace(":", ".")} · {PLATFORM_LABEL[x.j.platform]}</p>
                      </>
                    ) : (
                      <p className="mt-1 text-[11px] text-ink-2">Produksi & balas komentar</p>
                    )}
                  </li>
                );
              })}
            </ol>
            <p className="mt-2 text-[11.5px] text-ink-2 sm:hidden">Hari lain dipakai untuk produksi dan membalas komentar.</p>
          </Card>
          {S.hindari.length > 0 && (
            <Card>
              <CardHead title="Yang sebaiknya dikurangi" sub="Dari datamu sendiri, bukan aturan umum" />
              <ul className="space-y-2.5">
                {S.hindari.map((h) => (
                  <li key={h.judul} className="rounded-xl border border-line p-2.5">
                    <p className="flex items-baseline justify-between gap-2 text-[13px] font-semibold">{h.judul}<span className="tnum shrink-0 rounded-full bg-hl-soft px-2 py-0.5 text-[11px]">{kali(h.r)}</span></p>
                    <p className="mt-0.5 text-[12px] leading-snug text-ink-2">{h.ket}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}

      <h2 className="font-display mb-2 mt-6 text-[18px] font-bold text-on-page">Lebih dalam</h2>
      <div className="scroll-x -mx-1 px-1 pb-1">
        <Segmented<Tab> label="Jenis saran" value={tab} onChange={setTab} options={tabs} />
      </div>

      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
        {tab === "prioritas" && (
          <>
            {cats.length > 2 && (
              <div className="scroll-x -mx-4 mb-3 flex gap-2 px-4 sm:mx-0 sm:px-0">
                {cats.map((c) => (
                  <button key={c} onClick={() => setKat(c)} aria-pressed={kat === c} className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-[12.5px] font-medium ${kat === c ? "border-accent bg-accent text-on-accent" : "border-line bg-card text-ink-2 hover:text-ink"}`}>
                    {c}
                  </button>
                ))}
              </div>
            )}
            {!S.all.length && <p className="rounded-2xl border border-line bg-card p-4 text-[14px]">Belum ada pola yang cukup kuat. Saran butuh minimal 3 postingan; impor file Content terbaru.</p>}
            <div className="grid gap-3 md:grid-cols-2">
              {list.map((s, i) => (
                <SaranCard key={s.id} s={s} i={i} done={!!done[s.id]} onDone={() => setDone({ ...done, [s.id]: !done[s.id] })} />
              ))}
            </div>
          </>
        )}

        {tab === "seri" && (
          <>
            {!S.seri.length && <Kosong>Belum ada seri. Judul yang mirip (misal “Hair oil part 1”, “part 2”) otomatis dikelompokkan jadi seri.</Kosong>}
            <div className="grid gap-3 md:grid-cols-2">
              {S.seri.map((s) => {
                const max = Math.max(2, ...s.r);
                const judul = `${s.nama} part ${s.posts.length + 1}`;
                return (
                  <Card key={s.nama}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="[overflow-wrap:anywhere] text-[15px] font-semibold first-letter:uppercase">{s.nama}</h3>
                        <p className="text-[12px] text-ink-2">{s.posts.length} bagian · median {kali(s.medR)} · terakhir {s.jeda} hari lalu · garis putus = median-mu</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-bold ${s.status === "Naik" ? "bg-[var(--c1)] text-[var(--on-c1)]" : s.status === "Turun" ? "bg-ink text-card" : "bg-hl-soft"}`}>
                        {s.status === "Naik" ? "↑ Naik" : s.status === "Turun" ? "↓ Turun" : "→ Stabil"}
                      </span>
                    </div>
                    <div className="relative mt-3 flex h-24 items-end gap-1.5" role="img" aria-label={`Views tiap bagian: ${s.r.map((x) => kali(x)).join(", ")}`}>
                      <span className="absolute inset-x-0 border-t border-dashed border-[var(--axis)]" style={{ bottom: `${(1 / max) * 100}%` }} />
                      {s.posts.map((p, i) => (
                        <div key={p.id} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                          <span className="tnum text-[10px] font-semibold">{kali(s.r[i])}</span>
                          <motion.span initial={{ height: 0 }} animate={{ height: `${(s.r[i] / max) * 78}%` }} transition={{ delay: i * 0.05 }} className={`w-full max-w-[34px] rounded-t-md ${s.r[i] >= 1 ? "bg-[var(--c1)]" : "bg-[var(--c3)]"}`} />
                        </div>
                      ))}
                    </div>
                    <div className="mt-1 flex gap-1.5 text-center text-[10px] text-ink-2">
                      {s.posts.map((p, i) => (
                        <span key={p.id} className="min-w-0 flex-1 truncate">{i + 1} · {PLATFORM_LABEL[p.platform].slice(0, 2)}</span>
                      ))}
                    </div>
                    <p className="mt-3 rounded-xl bg-hl-soft p-2.5 text-[12.5px]">{s.saran}</p>
                    {s.status !== "Turun" && (
                      <button onClick={() => keTugas([{ title: judul, platform: s.platform, format: s.posts.at(-1)!.format, date: tglNanti(2), pilar: s.posts.at(-1)!.topic, deskripsi: s.saran }])} disabled={diTugas(judul)} className="mt-2 text-[12.5px] font-semibold text-link disabled:text-ink-2">
                        {diTugas(judul) ? "✓ Bagian berikutnya ada di To-do list" : `Bagian ${s.posts.length + 1} ke To-do list`}
                      </button>
                    )}
                  </Card>
                );
              })}
            </div>
          </>
        )}

        {tab === "judul" && (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-start">
            <Card className="min-w-0 lg:col-span-7">
              <CardHead title="Ciri judul yang menaikkan views" sub="Dari judulmu sendiri: kata yang sering kamu pakai, plus ciri umum. Angkanya median views (× median-mu) judul dengan ciri ini dibanding tanpa." />
              {!S.judul.length && <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Butuh lebih banyak variasi judul untuk dibandingkan.</p>}
              <ul className="space-y-3.5">
                {S.judul.map((c) => {
                  const max = Math.max(...S.judul.flatMap((x) => [x.dengan, x.tanpa]), 1);
                  const naik = c.lift >= 1.05;
                  const setara = !naik && c.lift > 0.95;
                  return (
                    <li key={c.nama}>
                      <div className="flex min-w-0 items-baseline justify-between gap-2">
                        <p className="min-w-0 text-[13px] [overflow-wrap:anywhere]">
                          {c.khas && <span className="mr-1.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-link">khas kamu</span>}
                          <b>{c.nama}</b> <span className="text-ink-2">· {c.khas ? c.ket : `${c.ket} · ${c.n} post`}</span>
                        </p>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-bold ${naik ? "bg-[var(--c1)] text-[var(--on-c1)]" : "bg-hl-soft text-ink-2"}`}>{naik ? `${kali(c.lift)} lebih tinggi` : setara ? "setara" : `${kali(c.lift)}, lebih rendah`}</span>
                      </div>
                      <div className="mt-1.5 grid grid-cols-[52px_1fr_40px] items-center gap-x-2 gap-y-1 text-[11px] text-ink-2">
                        <span>Dengan</span>
                        <span className="h-2.5 rounded-full bg-hl-soft"><motion.span initial={{ width: 0 }} animate={{ width: `${(c.dengan / max) * 100}%` }} className="block h-2.5 rounded-full bg-[var(--c1)]" /></span>
                        <span className="tnum text-right font-semibold text-ink">{kali(c.dengan)}</span>
                        <span>Tanpa</span>
                        <span className="h-2.5 rounded-full bg-hl-soft"><motion.span initial={{ width: 0 }} animate={{ width: `${(c.tanpa / max) * 100}%` }} className="block h-2.5 rounded-full bg-[var(--axis)]" /></span>
                        <span className="tnum text-right">{kali(c.tanpa)}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
            <div className="grid min-w-0 grid-cols-1 content-start gap-3 lg:col-span-5">
              <Card>
                <CardHead title="Rumus hook" sub="Pilih topik, lalu salin. Pola yang terbukti naik di datamu ada di atas." />
                {S.topikList.length > 1 && (
                  <div className="mb-2.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Topik hook">
                    {S.topikList.map((x) => (
                      <button key={x} type="button" role="radio" aria-checked={x === topikAktif} onClick={() => setTopikPilih(x)} className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold ${x === topikAktif ? "border-accent bg-accent-soft" : "border-line hover:bg-hl-soft"}`}>
                        {x}
                      </button>
                    ))}
                  </div>
                )}
                {!S.topikList.length && <p className="mb-2 text-[12.5px] text-ink-2">Isi niche-mu di Ide & Tren supaya rumusnya terisi topikmu.</p>}
                <ul className="space-y-2">
                  {hook.map((h) => (
                    <li key={h.h} className="flex items-start gap-2 rounded-xl border border-line p-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-semibold leading-snug">{h.h}</p>
                        <p className="mt-0.5 text-[11px] text-ink-2">Rumus: {h.r}{h.naik ? " · terbukti naik" : ""}</p>
                      </div>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(h.h).catch(() => {});
                          setSalin(h.h);
                          setTimeout(() => setSalin(null), 1500);
                        }}
                        className="shrink-0 rounded-lg border border-line px-2 py-1 text-[11.5px] font-semibold hover:bg-hl-soft"
                      >
                        {salin === h.h ? "Tersalin" : "Salin"}
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
              <Card>
                <CardHead title="3 hook terbaikmu sejauh ini" sub="× = berapa kali views biasanya di platform itu" />
                <ol className="space-y-2">
                  {S.topHook.slice(0, 3).map((p, i) => (
                    <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-line/70 p-2 pr-3">
                      <div className="relative shrink-0">
                        <Sampul p={p} className="aspect-[4/5] w-12 rounded-lg" />
                        <span className="absolute -left-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-[var(--btn)] text-[10.5px] font-bold text-[var(--on-btn)] ring-2 ring-[var(--card)]">{i + 1}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-[13px] font-medium leading-snug">{p.title.replace(/(\s#[\p{L}\p{N}_]+)+\s*$/u, "")}</p>
                        <p className="mt-0.5 text-[11px] text-ink-2">
                          {PLATFORM_LABEL[p.platform]} · {p.format} · {num(p.views)} views
                        </p>
                      </div>
                      <span className="tnum shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[12.5px] font-bold text-link">{kali(rasio(p, S.med))}</span>
                    </li>
                  ))}
                </ol>
              </Card>
            </div>
          </div>
        )}

        {tab === "eks" && (
          <>
            {!S.eks.length && <Kosong>Butuh minimal 5 postingan untuk menyusun eksperimen.</Kosong>}
            <p className="mb-3 text-[13px] text-on-page-2">Ubah satu hal saja per eksperimen supaya hasilnya bisa dibaca. Tandai statusnya, nanti bandingkan dengan target.</p>
            <div className="grid gap-3 md:grid-cols-2">
              {S.eks.map((e, i) => {
                const st = eksSt[e.id] ?? "belum";
                const judul = `Eksperimen: ${e.judul.toLowerCase()}`;
                return (
                  <Card key={e.id} className={st === "selesai" ? "opacity-70" : ""}>
                    <div className="flex items-start gap-3">
                      <span className="font-display grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--c1)] text-[18px] font-bold text-[var(--on-c1)]">{i + 1}</span>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold">{e.judul}</h3>
                        <p className="text-[12px] text-ink-2">{PLATFORM_LABEL[e.platform]} · berhasil kalau ≥ {compact(e.target)} views per postingan</p>
                      </div>
                    </div>
                    <p className="mt-3 text-[12.5px]"><b>Kenapa: </b>{e.hipotesis}</p>
                    <p className="mt-2 rounded-xl bg-accent-soft p-2.5 text-[12.5px]"><b className="text-link">Caranya: </b>{e.cara}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Segmented<EksStatus> size="sm" label={`Status ${e.judul}`} value={st} onChange={(v) => setEksSt({ ...eksSt, [e.id]: v })} options={[{ value: "belum", label: "Belum" }, { value: "jalan", label: "Berjalan" }, { value: "selesai", label: "Selesai" }]} />
                      <button onClick={() => keTugas([{ title: judul, platform: e.platform, format: formatTujuan(e.platform), date: tglNanti(3), jam: e.jam != null ? `${String(e.jam).padStart(2, "0")}:00` : undefined, pilar: "Eksperimen", deskripsi: `${e.hipotesis}\n\nCaranya: ${e.cara}\nTarget: ≥ ${compact(e.target)} views.` }])} disabled={diTugas(judul)} className="text-[12.5px] font-semibold text-link disabled:text-ink-2">
                        {diTugas(judul) ? "✓ Ada di To-do list" : "Ke To-do list"}
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </motion.div>

      <p className="mt-4 text-[12px] text-ink-2">
        Semua jurus dihitung dari pola di datamu, jadi tiap angkanya bisa dicek. Hasil tiap konten tetap bisa berbeda. Yang dikirim muncul di <Link href="/tugas" className="font-semibold text-link">To-do list</Link> lengkap dengan brief-nya.
      </p>
      <Toast text={toast} />
    </>
  );
}

function Brief({ j, judul, pilih }: { j: Jurus; judul: string; pilih: (t: string) => void }) {
  const lain = [j.judul, ...j.opsi].filter((t) => t !== judul);
  return (
    <div className="mt-3 space-y-2 rounded-xl bg-hl-soft p-3 text-[12.5px]">
      {lain.length > 0 && (
        <div>
          <p className="font-semibold">Judul lain</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {lain.map((t) => <button key={t} type="button" onClick={() => pilih(t)} className="rounded-full border border-line bg-card px-2 py-0.5 text-left text-[11.5px] hover:border-ink">{t}</button>)}
          </div>
        </div>
      )}
      <p><b>Hook 3 detik:</b> {j.hook}</p>
      <ol className="list-decimal space-y-0.5 pl-4">{j.isi.map((x) => <li key={x}>{x}</li>)}</ol>
      <p><b>Ajakan:</b> {j.cta}</p>
      {j.dasar && <p className="text-[11.5px] text-ink-2">Dasar: &ldquo;{j.dasar.title}&rdquo; · {compact(j.dasar.views)} views</p>}
    </div>
  );
}

function Kosong({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 rounded-2xl border border-line bg-card p-4 text-[13.5px] text-ink-2">{children}</p>;
}
