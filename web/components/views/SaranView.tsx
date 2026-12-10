"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { CountUp } from "../ui/CountUp";
import { Delta } from "../ui/Delta";
import { Toast, btnCls } from "../ui/Modal";
import { Sampul } from "../ui/Sampul";
import { Segmented } from "../ui/Segmented";
import { kali } from "../charts/Lollipop";
import { Filters, PageHeader } from "./PageHeader";
import { SaranCard } from "./SaranCard";
import { EmptyData } from "./EmptyData";
import { addDays, TODAY, tgl } from "@/lib/cuan";
import { platformsOf, range } from "@/lib/data";
import { dateOf, DS, hasData } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth";
import { compact, pct, plus, shortDate } from "@/lib/format";
import { ringkasanMinggu, saranBasis, saranMingguIni, type Kategori } from "@/lib/insights";
import { uid, useLocal } from "@/lib/store";
import { PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import { medianPlatform, rasio, terbaikPer } from "@/lib/rapor";
import { daurUlang, eksperimen, formatTujuan, polaJudul, rencana7, rumusHook, seriKonten, type Slot } from "@/lib/strategi";
import { checklistAwal, KONTEN, type Konten } from "@/lib/tugas";
import type { Format, Platform } from "@/lib/types";

type Tab = "rencana" | "prioritas" | "seri" | "daur" | "judul" | "eks";
const WARNA_JENIS: Record<Slot["jenis"], string> = { Seri: "var(--c1)", "Daur ulang": "var(--c3)", Andalan: "var(--c2)", Eksperimen: "var(--c4)" };
type EksStatus = "belum" | "jalan" | "selesai";

export function SaranView() {
  const { platform } = usePrefs();
  const { ds } = useData();
  const { demo } = useAuth();
  const [tab, setTab] = useState<Tab>("rencana");
  const [kat, setKat] = useState<Kategori | "Semua">("Semua");
  const [done, setDone] = useLocal<Record<string, boolean>>("saran-done", {});
  const [konten, setKonten] = useLocal<Konten[]>("konten", demo ? KONTEN : []);
  const [eksSt, setEksSt] = useLocal<Record<string, EksStatus>>("eksperimen", {});
  const [toast, setToast] = useState<string | null>(null);
  const [salin, setSalin] = useState<string | null>(null);

  const S = useMemo(() => {
    const med = medianPlatform();
    const posts = DS.posts.filter((p) => platformsOf(platform).includes(p.platform));
    const topik = terbaikPer(posts.slice(-60), med, (p) => p.topic || null)[0]?.v ?? null;
    const seri = seriKonten(platform);
    const daur = daurUlang(platform);
    const eks = eksperimen(platform);
    const judul = polaJudul(platform);
    return {
      med,
      all: saranMingguIni(platform),
      week: ringkasanMinggu(platform),
      basis: saranBasis(platform),
      seri,
      daur,
      eks,
      judul,
      hook: rumusHook(topik ?? "konten ini", judul),
      topik,
      topHook: [...posts].sort((a, b) => rasio(b, med) - rasio(a, med)).slice(0, 5),
      plan: rencana7(platform, seri, daur, eks, topik),
    };
  }, [platform, ds]);

  const r = range(7);
  const doneCount = S.all.filter((s) => done[s.id]).length;
  const cats = ["Semua", ...Array.from(new Set(S.all.map((s) => s.kategori)))] as (Kategori | "Semua")[];
  const list = kat === "Semua" ? S.all : S.all.filter((s) => s.kategori === kat);

  const diTugas = (title: string) => konten.some((k) => k.title === title);
  const kabari = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2600);
  };
  const keTugas = (items: { title: string; platform: Platform; format: Format; date: string; jam?: string; pilar?: string; deskripsi?: string }[]) => {
    const baru = items.filter((i) => !diTugas(i.title));
    if (!baru.length) return kabari("Sudah ada di To-do list");
    setKonten((l) => [...l, ...baru.map((i): Konten => ({ id: uid(), title: i.title, platform: i.platform, date: i.date, stage: 0, format: i.format, jam: i.jam, pilar: i.pilar, prioritas: "sedang", deskripsi: i.deskripsi, checklist: checklistAwal(i.format) }))]);
    kabari(`${baru.length} konten masuk ke To-do list`);
  };
  const slotKe = (s: Slot) => ({ title: s.judul, platform: s.platform, format: s.format, date: s.date, jam: s.jam, pilar: s.pilar, deskripsi: s.alasan });
  const tglNanti = (n: number) => addDays(TODAY, n);

  if (!hasData(platformsOf(platform)))
    return (
      <>
        <PageHeader title="Saran" sub="Saran dihitung dari data impormu." />
        <Filters period={false} />
        <EmptyData />
      </>
    );

  const tabs: { value: Tab; label: string }[] = [
    { value: "rencana", label: "Rencana 7 hari" },
    { value: "prioritas", label: `Prioritas (${S.all.length})` },
    { value: "seri", label: `Seri (${S.seri.length})` },
    { value: "daur", label: `Daur ulang (${S.daur.length})` },
    { value: "judul", label: "Judul & hook" },
    { value: "eks", label: `Eksperimen (${S.eks.length})` },
  ];

  return (
    <>
      <PageHeader title="Saran" sub={S.basis.all ? `Dihitung dari ${S.basis.posts.length} postingan terakhirmu.` : `${shortDate(dateOf(r.start))} – ${shortDate(dateOf(r.end))} · dari angka insight-mu, bisa dicek satu per satu.`} />
      <Filters period={false} />

      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <p className="text-[12.5px] text-ink-2">Minggu ini</p>
          <p className="mt-1 text-[15px] font-semibold leading-snug">{S.week.kalimat}</p>
          {S.week.sub && <p className="mt-0.5 text-[12.5px] text-ink-2">{S.week.sub}</p>}
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div>
              <p className="text-[12px] text-ink-2">Views</p>
              {S.week.cur.cov.views.status === "kosong" ? <p className="text-[22px] font-bold text-ink-2">–</p> : <CountUp value={S.week.cur.views} format={compact} className="text-[22px] font-bold" />}
              {S.week.d !== undefined && <div><Delta value={S.week.d} label="vs minggu lalu" /></div>}
            </div>
            <div>
              <p className="text-[12px] text-ink-2">Followers baru</p>
              {S.week.cur.cov.net.status === "kosong" ? <p className="text-[22px] font-bold text-ink-2">–</p> : <CountUp value={S.week.cur.netFollowers} format={plus} className="text-[22px] font-bold" />}
            </div>
            <div>
              <p className="text-[12px] text-ink-2">Postingan</p>
              <CountUp value={S.week.cur.posts} format={(n) => `${Math.round(n)}`} className="text-[22px] font-bold" />
            </div>
          </div>
        </Card>
        <Card>
          <p className="text-[12.5px] text-ink-2">Yang sudah dijalankan</p>
          <div className="mt-2 space-y-2.5 text-[12.5px]">
            {[
              ["Saran prioritas", doneCount, S.all.length],
              ["Rencana minggu ini di To-do list", S.plan.filter((s) => diTugas(s.judul)).length, S.plan.length],
              ["Eksperimen selesai", S.eks.filter((e) => eksSt[e.id] === "selesai").length, S.eks.length],
            ].map(([l, a, b]) => (
              <div key={l as string}>
                <div className="flex justify-between"><span>{l}</span><b className="tnum">{a}/{b}</b></div>
                <div className="mt-1 h-2 rounded-full bg-hl-soft">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${((a as number) / Math.max(1, b as number)) * 100}%` }} className="h-2 rounded-full bg-[var(--c1)]" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="scroll-x -mx-1 mt-4 px-1 pb-1">
        <Segmented<Tab> label="Jenis saran" value={tab} onChange={setTab} options={tabs} />
      </div>

      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
        {tab === "rencana" && (
          <Card>
            <CardHead
              title="Rencana unggah 7 hari ke depan"
              sub={S.plan.length ? `${S.plan.length} konten, ${tgl(tglNanti(1))} – ${tgl(tglNanti(7))}. Hari dan jam dari aktivitas followers-mu.` : "Butuh minimal 3 postingan untuk menyusun rencana."}
              right={S.plan.length > 0 && <button className={btnCls} onClick={() => keTugas(S.plan.map(slotKe))}>Kirim semua ke To-do list</button>}
            />
            <div className="mb-3 flex flex-wrap gap-3 text-[11.5px] text-ink-2">
              {(Object.keys(WARNA_JENIS) as Slot["jenis"][]).map((j) => (
                <span key={j} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: WARNA_JENIS[j] }} />{j}</span>
              ))}
            </div>
            <ol className="relative">
              {Array.from({ length: 7 }, (_, i) => tglNanti(i + 1)).map((date, i) => {
                const s = S.plan.find((x) => x.date === date);
                const d = new Date(date + "T00:00:00Z");
                const hari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][d.getUTCDay()];
                const bulan = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"][d.getUTCMonth()];
                const ada = s ? diTugas(s.judul) : false;
                return (
                  <motion.li
                    key={date}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="grid grid-cols-[56px_1fr] gap-3 sm:grid-cols-[72px_1fr] sm:gap-4"
                  >
                    {/* kolom tanggal + garis waktu */}
                    <div className="relative flex flex-col items-center pt-3">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-2">{hari.slice(0, 3)}</span>
                      <span className="tnum text-[26px] font-bold leading-none">{d.getUTCDate()}</span>
                      <span className="text-[11px] text-ink-2">{bulan}</span>
                      {i < 6 && <span aria-hidden className="mt-2 w-px flex-1 bg-line" />}
                    </div>
                    {s ? (
                      <div className="mb-2.5 flex flex-col gap-3 rounded-2xl border border-line bg-card p-3.5 transition-shadow hover:shadow-[0_6px_20px_-10px_rgba(0,0,0,.25)] sm:flex-row sm:items-center sm:p-4" style={{ boxShadow: `inset 4px 0 0 ${WARNA_JENIS[s.jenis]}` }}>
                        <div className="flex shrink-0 items-baseline gap-2 sm:w-[92px] sm:flex-col sm:gap-0.5">
                          <span className="tnum text-[22px] font-bold leading-none">{s.jam.replace(":", ".")}</span>
                          <span className="text-[11.5px] text-ink-2">{hari}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[11.5px] font-semibold">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2 py-0.5">
                              <span className="h-2 w-2 rounded-full ring-1 ring-line" style={{ background: WARNA_JENIS[s.jenis] }} />
                              {s.jenis}
                            </span>
                            <span className="rounded-full bg-hl-soft px-2 py-0.5">{PLATFORM_LABEL[s.platform]} · {s.format}</span>
                            {s.pilar && <span className="rounded-full bg-hl-soft px-2 py-0.5 text-ink-2">{s.pilar}</span>}
                          </div>
                          <p className="text-[15px] font-semibold leading-snug">{s.judul}</p>
                          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{s.alasan}</p>
                        </div>
                        <button
                          onClick={() => keTugas([slotKe(s)])}
                          disabled={ada}
                          className={`shrink-0 self-start rounded-full px-3.5 py-2 text-[12.5px] font-semibold transition active:scale-95 sm:self-center ${ada ? "bg-hl-soft text-ink-2" : "bg-[var(--btn)] text-[var(--on-btn)] hover:opacity-90"}`}
                        >
                          {ada ? "✓ Ada di To-do list" : "+ Ke To-do list"}
                        </button>
                      </div>
                    ) : (
                      <div className="mb-2.5 flex items-center gap-3 rounded-2xl border border-dashed border-line px-4 py-3 text-[12.5px] text-ink-2">
                        <span aria-hidden className="text-[18px]">☕</span>
                        <span><b className="text-ink">Hari tanpa unggahan.</b> Rekam beberapa konten sekaligus, atau balas komentar di video terakhir.</span>
                      </div>
                    )}
                  </motion.li>
                );
              })}
            </ol>
          </Card>
        )}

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
                        <h3 className="truncate text-[15px] font-semibold first-letter:uppercase">{s.nama}</h3>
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
                      <button onClick={() => keTugas([{ title: judul, platform: s.platform, format: s.posts.at(-1)!.format, date: S.plan.find((x) => x.judul === judul)?.date ?? tglNanti(2), pilar: s.posts.at(-1)!.topic, deskripsi: s.saran }])} disabled={diTugas(judul)} className="mt-2 text-[12.5px] font-semibold text-link disabled:text-ink-2">
                        {diTugas(judul) ? "✓ Bagian berikutnya ada di To-do list" : `+ Bagian ${s.posts.length + 1} ke To-do list`}
                      </button>
                    )}
                  </Card>
                );
              })}
            </div>
          </>
        )}

        {tab === "daur" && (
          <>
            {!S.daur.length && <Kosong>{DS.platforms.length < 2 ? "Daur ulang lintas platform butuh data dari minimal 2 platform." : "Belum ada konten yang melesat ≥1,4× median dan belum diunggah ke platform lain."}</Kosong>}
            <p className="mb-3 text-[13px] text-on-page-2">Konten yang sudah terbukti di satu platform tapi belum pernah diunggah di platform lain. Cara paling murah menambah views.</p>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {S.daur.map((d) => (
                <Card key={d.post.id} className="flex gap-3">
                  <Sampul p={d.post} className="aspect-[4/5] w-24 shrink-0 rounded-xl" fs={10} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug">{d.post.title}</p>
                    <p className="mt-0.5 text-[12px] text-ink-2">{compact(d.post.views)} views di {PLATFORM_LABEL[d.post.platform]} · <b className="text-ink">{kali(d.r)}</b> median</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {d.ke.map((p) => {
                        const t = d.post.title.replace(/\s*\(carousel\)/i, "");
                        const ada = konten.some((k) => k.title === t && k.platform === p);
                        return (
                          <button key={p} disabled={ada} onClick={() => { setKonten((l) => [...l, { id: uid(), title: t, platform: p, date: tglNanti(2), stage: 0, format: formatTujuan(p), pilar: d.post.topic, prioritas: "tinggi", deskripsi: `Daur ulang dari ${PLATFORM_LABEL[d.post.platform]} (${kali(d.r)} median). Sesuaikan rasio, teks, dan audio.`, checklist: checklistAwal(formatTujuan(p)) }]); kabari(`Masuk ke To-do list untuk ${PLATFORM_LABEL[p]}`); }} className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold ${ada ? "border-line text-ink-2" : "border-accent text-link hover:bg-accent-soft"}`}>
                            {ada ? `✓ ${PLATFORM_LABEL[p]}` : `→ ${PLATFORM_LABEL[p]} ${formatTujuan(p)}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}

        {tab === "judul" && (
          <div className="grid gap-3 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHead title="Ciri judul yang menaikkan views" sub="Median views (× median platform) judul dengan ciri ini dibanding tanpa" />
              {!S.judul.length && <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Butuh lebih banyak variasi judul untuk dibandingkan.</p>}
              <ul className="space-y-3.5">
                {S.judul.map((c) => {
                  const max = Math.max(...S.judul.flatMap((x) => [x.dengan, x.tanpa]), 1);
                  const naik = c.lift >= 1.05;
                  const setara = !naik && c.lift > 0.95;
                  return (
                    <li key={c.nama}>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-[13px]"><b>{c.nama}</b> <span className="text-ink-2">· {c.ket} · {c.n} post</span></p>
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
            <div className="grid content-start gap-3 lg:col-span-5">
              <Card>
                <CardHead title={`Rumus hook${S.topik ? ` untuk ${S.topik}` : ""}`} sub="Diurutkan dari ciri judul yang terbukti naik di datamu" />
                <ul className="space-y-2">
                  {S.hook.map((h) => (
                    <li key={h.h} className="flex items-start gap-2 rounded-xl border border-line p-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-semibold leading-snug">{h.h}</p>
                        <p className="mt-0.5 text-[11px] text-ink-2">{h.c}{h.naik ? " · terbukti naik" : ""}</p>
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
                <CardHead title="Hook terbaikmu sejauh ini" />
                <ol className="space-y-1.5">
                  {S.topHook.map((p, i) => (
                    <li key={p.id} className="flex items-center gap-2 text-[13px]">
                      <span className="w-4 text-[12px] font-bold text-ink-2">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate">{p.title}</span>
                      <span className="tnum shrink-0 text-[12px] font-semibold">{kali(rasio(p, S.med))}</span>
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
                      <button onClick={() => keTugas([{ title: judul, platform: e.platform, format: formatTujuan(e.platform), date: S.plan.find((x) => x.judul === judul)?.date ?? tglNanti(3), jam: e.jam != null ? `${String(e.jam).padStart(2, "0")}:00` : undefined, pilar: "Eksperimen", deskripsi: `${e.hipotesis}\n\nCaranya: ${e.cara}\nTarget: ≥ ${compact(e.target)} views.` }])} disabled={diTugas(judul)} className="text-[12.5px] font-semibold text-link disabled:text-ink-2">
                        {diTugas(judul) ? "✓ Ada di To-do list" : "+ To-do list"}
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
        Semua saran dihitung dari pola di datamu, jadi tiap angkanya bisa dicek. Hasil tiap konten tetap bisa berbeda. Rencana yang dikirim muncul di <Link href="/tugas" className="font-semibold text-link">To-do list</Link>.
        {S.week.er > 0 && ` Engagement minggu ini ${pct(S.week.er)}.`}
      </p>
      <Toast text={toast} />
    </>
  );
}

function Kosong({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 rounded-2xl border border-line bg-card p-4 text-[13.5px] text-ink-2">{children}</p>;
}
