"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { Icon } from "../ui/Icon";
import { Insight } from "../ui/Insight";
import { btnCls } from "../ui/Modal";
import { Sampul } from "../ui/Sampul";
import { Segmented } from "../ui/Segmented";
import { PageHeader } from "./PageHeader";
import { KontenForm, warnaPrio } from "./KontenForm";
import { addDays, BULAN_PANJANG, tgl, TODAY, ymAdd } from "@/lib/cuan";
import { bestTimes } from "@/lib/data";
import { useData } from "@/lib/data-context";
import { saranBasis } from "@/lib/insights";
import { HARI_PANJANG } from "@/lib/format";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { useLocal } from "@/lib/store";
import { checklistAwal, KOLOM, KONTEN, OFFSET, STAGES, type Konten } from "@/lib/tugas";
import { useAuth } from "@/lib/auth";
import type { Platform } from "@/lib/types";

type Tab = "hari" | "papan" | "kalender";
const dueOf = (k: Konten) => addDays(k.date, OFFSET[Math.min(3, k.stage)]);
const tglPendek = (iso: string) => tgl(iso).replace(` ${TODAY.slice(0, 4)}`, "");
const tint = (c: string, n: number) => `color-mix(in oklab, ${c} ${n}%, var(--card))`;
/** Tugas lewat deadline: tahap yang sedang dikerjakan sudah lewat jatuh temponya. */
const MERAH = "#e5484d";
const selisih = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
export const telatHari = (k: Konten) => (k.stage < 4 ? Math.max(0, selisih(dueOf(k), TODAY)) : 0);
/** Geser tanggal terbit supaya tahap sekarang jatuh tempo di `iso` (jarak antar tahap tetap). */
const jadwalUlang = (k: Konten, iso: string): Konten => ({ ...k, date: addDays(iso, -OFFSET[Math.min(3, k.stage)]) });
const labelTelat = (n: number) => (n === 1 ? "Telat 1 hari" : `Telat ${n} hari`);
const sampulOf = (k: Konten) => ({ title: k.title, topic: k.pilar || k.title, format: k.format ?? "Video", platform: k.platform, cover: k.sampul });

function Cekbar({ k }: { k: Konten }) {
  const c = k.checklist ?? [];
  if (!c.length) return null;
  const ok = c.filter((x) => x.ok).length;
  return (
    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-2" title="Checklist">
      <Icon name="check" className="h-3.5 w-3.5" />
      <span className="tnum">{ok}/{c.length}</span>
      <span className="h-1 w-10 overflow-hidden rounded-full bg-[var(--grid)]">
        <span className="block h-full rounded-full bg-[var(--c1)]" style={{ width: `${(ok / c.length) * 100}%` }} />
      </span>
    </span>
  );
}

function KartuKanban({ k, onOpen, onMove, onUlang }: { k: Konten; onOpen: () => void; onMove: (dir: 1 | -1) => void; onUlang: (iso: string) => void }) {
  const nTelat = telatHari(k);
  const telat = nTelat > 0;
  return (
    <motion.li layoutId={`k-${k.id}`} transition={{ type: "spring", stiffness: 400, damping: 34 }} className="list-none">
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("text/plain", k.id);
          e.dataTransfer.effectAllowed = "move";
        }}
        className={`group cursor-grab overflow-hidden rounded-xl border bg-card shadow-[0_1px_0_rgba(0,0,0,.04)] transition hover:-translate-y-0.5 hover:shadow-md active:cursor-grabbing ${telat ? "border-transparent" : "border-line"}`}
        style={telat ? { boxShadow: `0 0 0 1.5px ${MERAH}` } : undefined}
      >
        {telat && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-white" style={{ background: MERAH }}>
            <Icon name="alarm" className="h-3.5 w-3.5" />
            {labelTelat(nTelat)} · {STAGES[k.stage]}
          </div>
        )}
        <button type="button" onClick={onOpen} className="block w-full text-left">
          <Sampul p={sampulOf(k)} fs={9.5} className="aspect-[16/9]" />
          <div className="p-2.5">
            <div className="mb-1 flex flex-wrap gap-1">
              <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold" style={{ background: tint(PLATFORM_COLOR[k.platform], 18) }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: PLATFORM_COLOR[k.platform] }} />
                {PLATFORM_LABEL[k.platform]}
                {k.format ? ` · ${k.format}` : ""}
              </span>
              {k.pilar && <span className="rounded-full bg-hl-soft px-1.5 py-0.5 text-[10.5px] font-semibold">{k.pilar}</span>}
              {k.brand && <span className="rounded-full border border-line px-1.5 py-0.5 text-[10.5px] font-semibold">{k.brand}</span>}
            </div>
            <p className="text-[13px] font-semibold leading-snug">{k.title}</p>
            {k.hook && <p className="mt-0.5 line-clamp-2 text-[11.5px] italic text-ink-2">“{k.hook}”</p>}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
              <span className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold" style={{ background: telat ? `color-mix(in oklab, ${MERAH} 14%, var(--card))` : "var(--hl-soft)", color: telat ? MERAH : undefined }}>
                {k.stage === 4 ? `Terbit ${tglPendek(k.date)}` : telat ? `Tenggat ${tglPendek(dueOf(k))}` : `${tglPendek(k.date)}${k.jam ? ` · ${k.jam}` : ""}`}
              </span>
              <Cekbar k={k} />
            </div>
            {k.stage < 4 && (
              <p className="mt-1.5 flex items-center gap-1 text-[10.5px] font-semibold text-ink-2">
                <span className="h-2 w-2 rounded-full ring-1 ring-[var(--grid)]" style={{ background: warnaPrio(k.prioritas) }} />
                Prioritas {k.prioritas ?? "sedang"}
              </p>
            )}
          </div>
        </button>
        {telat && (
          <div className="flex border-t border-line text-[11.5px] font-semibold" style={{ background: `color-mix(in oklab, ${MERAH} 6%, var(--card))` }}>
            <button type="button" onClick={() => onUlang(TODAY)} className="flex-1 py-1.5 hover:bg-hl-soft" style={{ color: MERAH }}>Kerjakan hari ini</button>
            <button type="button" onClick={() => onUlang(addDays(TODAY, 1))} className="flex-1 border-l border-line py-1.5 hover:bg-hl-soft" style={{ color: MERAH }}>Besok</button>
          </div>
        )}
        <div className="flex border-t border-line text-[11.5px]">
          <button type="button" onClick={() => onMove(-1)} disabled={k.stage === 0} className="flex-1 py-1.5 text-ink-2 hover:bg-hl-soft disabled:opacity-30" aria-label="Mundur satu tahap">‹ Mundur</button>
          <button type="button" onClick={() => onMove(1)} disabled={k.stage === 4} className="flex-1 border-l border-line py-1.5 font-semibold hover:bg-hl-soft disabled:opacity-30" aria-label="Maju satu tahap">{k.stage === 3 ? "Terbit ✓" : "Maju ›"}</button>
        </div>
      </div>
    </motion.li>
  );
}

function Papan({ list, setStage, move, onOpen, onAdd, onUlang }: { list: Konten[]; setStage: (id: string, s: number) => void; move: (id: string, d: 1 | -1) => void; onOpen: (k: Konten) => void; onAdd: (stage: number) => void; onUlang: (id: string, iso: string) => void }) {
  const [over, setOver] = useState<number | null>(null);
  const [pf, setPf] = useState<Platform | "all">("all");
  const ada = Array.from(new Set(list.map((k) => k.platform)));
  const tampil = list.filter((k) => pf === "all" || k.platform === pf);
  return (
    <>
      {ada.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-1.5 text-[12px]">
          {(["all", ...ada] as (Platform | "all")[]).map((p) => (
            <button key={p} type="button" onClick={() => setPf(p)} className={`rounded-full border px-2.5 py-1 font-semibold ${pf === p ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line bg-card hover:bg-hl-soft"}`}>
              {p === "all" ? "Semua" : PLATFORM_LABEL[p]} <span className="opacity-70">{p === "all" ? list.length : list.filter((k) => k.platform === p).length}</span>
            </button>
          ))}
        </div>
      )}
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
        {KOLOM.map((kol, si) => {
          // yang telat paling atas, lalu urut tanggal
          const isi = tampil.filter((k) => k.stage === si).sort((a, b) => telatHari(b) - telatHari(a) || a.date.localeCompare(b.date));
          const nTelat = isi.filter((k) => telatHari(k) > 0).length;
          return (
            <section
              key={kol.nama}
              aria-label={kol.nama}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(si);
              }}
              onDragLeave={() => setOver((o) => (o === si ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                const id = e.dataTransfer.getData("text/plain");
                if (id) setStage(id, si);
              }}
              className={`w-[78vw] max-w-[300px] shrink-0 snap-start rounded-2xl border-t-4 p-2.5 transition sm:w-auto sm:min-w-[186px] sm:flex-1 ${over === si ? "ring-2 ring-[var(--ink)]" : ""}`}
              style={{ borderTopColor: kol.warna, background: `color-mix(in oklab, ${kol.warna} ${over === si ? 26 : 13}%, var(--page))` }}
            >
              <div className="mb-2.5 flex items-center gap-2 px-0.5">
                <span className="h-3 w-3 rounded-full" style={{ background: kol.warna }} />
                <h3 className="flex-1 text-[13.5px] font-bold">{kol.nama}</h3>
                {nTelat > 0 && <span className="tnum rounded-full px-1.5 py-0.5 text-[10.5px] font-bold text-white" style={{ background: MERAH }} title={`${nTelat} lewat deadline`}>{nTelat} telat</span>}
                <span className="tnum rounded-full bg-card px-2 py-0.5 text-[11.5px] font-bold">{isi.length}</span>
              </div>
              <ul className="min-h-24 space-y-2.5">
                {isi.map((k) => (
                  <KartuKanban key={k.id} k={k} onOpen={() => onOpen(k)} onMove={(d) => move(k.id, d)} onUlang={(iso) => onUlang(k.id, iso)} />
                ))}
                {!isi.length && <li className="list-none rounded-xl border-2 border-dashed border-line/80 p-4 text-center text-[12px] text-ink-2">Seret kartu ke sini</li>}
              </ul>
              {si < 4 && (
                <button type="button" onClick={() => onAdd(si)} className="mt-2 w-full rounded-xl py-2 text-[12.5px] font-semibold text-ink-2 hover:bg-card">
                  + Tambah
                </button>
              )}
            </section>
          );
        })}
      </div>
      <p className="mt-1 text-[12px] text-ink-2">Seret kartu antar kolom, atau pakai tombol Maju/Mundur di HP. Ketuk kartu untuk mengubah isinya.</p>
    </>
  );
}

export function TugasView() {
  const [tab, setTab] = useState<Tab>("papan");
  const { demo } = useAuth();
  const [list, setList] = useLocal<Konten[]>("konten", demo ? KONTEN : []);
  const [form, setForm] = useState<{ open: boolean; k: Konten | null }>({ open: false, k: null });
  const { ds } = useData();
  const bt = useMemo(() => bestTimes(saranBasis("all").posts), [ds]);
  const move = (id: string, dir: 1 | -1) => setList((l) => l.map((k) => (k.id === id ? { ...k, stage: Math.max(0, Math.min(4, k.stage + dir)) } : k)));
  const setStage = (id: string, s: number) => setList((l) => l.map((k) => (k.id === id ? { ...k, stage: s } : k)));
  const simpan = (k: Konten) => setList((l) => (l.some((x) => x.id === k.id) ? l.map((x) => (x.id === k.id ? k : x)) : [...l, k]));
  const buka = (k: Konten | null) => setForm({ open: true, k });
  const pilarList = useMemo(
    () => Array.from(new Set([...list.map((k) => k.pilar).filter(Boolean), ...ds.posts.map((p) => p.topic).filter((t) => t.startsWith("#"))] as string[])).slice(0, 20),
    [list, ds],
  );
  const saranJam = bt.best.v > 0 ? `${HARI_PANJANG[bt.best.d]} jam ${bt.blocks[bt.best.b]}` : undefined;

  const ulang = (id: string, iso: string) => setList((l) => l.map((k) => (k.id === id ? jadwalUlang(k, iso) : k)));
  const active = list.filter((k) => k.stage < 4);
  const telat = active.filter((k) => telatHari(k) > 0).sort((a, b) => telatHari(b) - telatHari(a));
  const today = active.filter((k) => dueOf(k) === TODAY);
  const doneRecent = list.filter((k) => k.stage === 4 && k.date <= TODAY && k.date >= addDays(TODAY, -6)).length;
  const upcoming = active.filter((k) => dueOf(k) > TODAY).sort((a, b) => dueOf(a).localeCompare(dueOf(b))).slice(0, 6);

  return (
    <>
      <PageHeader title="Tugas" sub="Papan produksi konten: dari ide sampai terbit. Tugas tiap tahap dibuat mundur dari tanggal terbit.">
        <button className={btnCls} onClick={() => buka(null)}>
          + Konten baru
        </button>
      </PageHeader>
      <div className="mb-4">
        <Segmented<Tab> label="Tampilan tugas" value={tab} onChange={setTab} options={[{ value: "papan", label: "Papan" }, { value: "hari", label: "Hari ini" }, { value: "kalender", label: "Kalender" }]} />
      </div>

      <AnimatePresence>
        {telat.length > 0 && tab !== "hari" && (
          <PeringatanTelat
            list={telat}
            onBuka={() => setTab("hari")}
            onSemua={() => setList((l) => l.map((k) => (telatHari(k) > 0 ? jadwalUlang(k, TODAY) : k)))}
          />
        )}
      </AnimatePresence>

      <LayoutGroup>
        {tab === "papan" && <Papan list={list} setStage={setStage} move={move} onOpen={buka} onAdd={(s) => setForm({ open: true, k: { ...emptyAt(s) } })} onUlang={ulang} />}

        {tab === "hari" && (
          <div className="grid gap-3 lg:grid-cols-12">
            <Card className="min-w-0 lg:col-span-8">
              {telat.length > 0 && (
                <div className="mb-5 rounded-2xl p-3" style={{ background: `color-mix(in oklab, ${MERAH} 8%, var(--card))`, boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${MERAH} 35%, transparent)` }}>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-full text-white" style={{ background: MERAH }}><Icon name="alarm" className="h-4 w-4" /></span>
                    <h3 className="flex-1 text-[14px] font-bold">{telat.length} tugas lewat deadline</h3>
                    <button onClick={() => setList((l) => l.map((k) => (telatHari(k) > 0 ? jadwalUlang(k, TODAY) : k)))} className="rounded-lg px-2.5 py-1 text-[12px] font-semibold text-white" style={{ background: MERAH }}>
                      Geser semua ke hari ini
                    </button>
                  </div>
                  <ul className="space-y-1.5">
                    <AnimatePresence initial={false}>
                      {telat.map((k) => (
                        <motion.li layout key={k.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }} className="flex flex-wrap items-center gap-2.5 rounded-xl bg-card p-2">
                          <button type="button" onClick={() => buka(k)} className="flex min-w-0 basis-full items-center gap-2.5 text-left sm:basis-0 sm:flex-1">
                            <Sampul p={sampulOf(k)} teks={false} className="aspect-[4/5] w-9 shrink-0 rounded-md" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13.5px] font-semibold">{STAGES[k.stage]}: {k.title}</span>
                              <span className="block truncate text-[11.5px] text-ink-2">Tenggat {tglPendek(dueOf(k))} · terbit {tglPendek(k.date)}{k.date < TODAY ? " (sudah lewat)" : ""}</span>
                            </span>
                          </button>
                          <span className="tnum rounded-md px-1.5 py-0.5 text-[11px] font-bold text-white" style={{ background: MERAH }}>{labelTelat(telatHari(k))}</span>
                          <span className="ml-auto flex gap-1 text-[11.5px] font-semibold">
                            <button onClick={() => move(k.id, 1)} className="rounded-lg border border-line px-2 py-1 hover:bg-hl-soft">Selesai ✓</button>
                            <button onClick={() => ulang(k.id, TODAY)} className="rounded-lg border border-line px-2 py-1 hover:bg-hl-soft">Hari ini</button>
                            <button onClick={() => ulang(k.id, addDays(TODAY, 1))} className="rounded-lg border border-line px-2 py-1 hover:bg-hl-soft">Besok</button>
                          </span>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                  <p className="mt-2 text-[11.5px] text-ink-2">Geser jadwal memundurkan tanggal terbit, jarak antar tahap tetap sama.</p>
                </div>
              )}
              <CardHead title={`${today.length} tugas untuk hari ini`} sub={`${tgl(TODAY)} · centang kalau tahapnya sudah selesai`} />
              <ul className="space-y-2">
                <AnimatePresence initial={false}>
                  {today.map((k) => (
                    <motion.li
                      layout
                      key={k.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 40 }}
                      className="flex items-center gap-3 rounded-xl border border-line p-2.5"
                      style={{ borderLeft: `4px solid ${KOLOM[k.stage].warna}` }}
                    >
                      <motion.button whileTap={{ scale: 0.8 }} onClick={() => move(k.id, 1)} aria-label={`Selesaikan ${STAGES[k.stage]} ${k.title}`} className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-[var(--c1)] hover:bg-[var(--c1)] hover:text-[var(--on-c1)]">
                        <Icon name="check" className="h-3.5 w-3.5" />
                      </motion.button>
                      <button type="button" onClick={() => buka(k)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <Sampul p={sampulOf(k)} teks={false} className="aspect-[4/5] w-10 shrink-0 rounded-lg" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-semibold">{STAGES[k.stage]}: {k.title}</span>
                          <span className="block truncate text-[12px] text-ink-2">{PLATFORM_LABEL[k.platform]} · terbit {tglPendek(k.date)}{k.jam ? ` ${k.jam}` : ""}{k.brand ? ` · ${k.brand}` : ""}</span>
                        </span>
                      </button>
                      <span className="hidden sm:block"><Cekbar k={k} /></span>
                    </motion.li>
                  ))}
                </AnimatePresence>
                {!today.length && <p className="rounded-xl bg-hl-soft p-4 text-center text-[13.5px] text-ink-2">{list.length ? (telat.length ? "Tidak ada tenggat baru hari ini. Bereskan yang telat di atas dulu." : "Semua tugas hari ini selesai.") : "Belum ada konten. Klik + Konten baru untuk mulai."}</p>}
              </ul>
              {upcoming.length > 0 && (
                <>
                  <h3 className="mb-2 mt-5 text-[13px] font-semibold text-ink-2">Berikutnya</h3>
                  <ul className="divide-y divide-line">
                    {upcoming.map((k) => (
                      <li key={k.id}>
                        <button type="button" onClick={() => buka(k)} className="flex w-full items-center gap-3 py-2 text-left text-[13px] hover:bg-hl-soft">
                          <span className="w-16 shrink-0 text-ink-2">{tglPendek(dueOf(k))}</span>
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: KOLOM[k.stage].warna }} />
                          <span className="min-w-0 flex-1 truncate">{STAGES[k.stage]}: {k.title}</span>
                          <span className="text-[11.5px] text-ink-2">{PLATFORM_LABEL[k.platform]}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Card>
            <Card className="min-w-0 lg:col-span-4">
              <CardHead title="Isi papan" sub={`${list.length} konten`} />
              <div className="space-y-1.5">
                {KOLOM.map((kol, i) => {
                  const n = list.filter((k) => k.stage === i).length;
                  return (
                    <div key={kol.nama} className="flex items-center gap-2 text-[12.5px]">
                      <span className="w-[92px] shrink-0">{kol.nama}</span>
                      <span className="h-5 flex-1 overflow-hidden rounded-md" style={{ background: tint(kol.warna, 15) }}>
                        <motion.span className="block h-full rounded-md" style={{ background: kol.warna }} initial={{ width: 0 }} animate={{ width: `${(n / Math.max(1, list.length)) * 100}%` }} transition={{ type: "spring", stiffness: 120, damping: 18, delay: i * 0.05 }} />
                      </span>
                      <span className="tnum w-5 text-right font-bold">{n}</span>
                    </div>
                  );
                })}
              </div>
              <Insight>
                {doneRecent ? <>{doneRecent} konten terbit 7 hari terakhir. </> : null}
                {saranJam ? <>Jam terbaik posting: <b>{saranJam}</b>.</> : <>Jam terbaik posting muncul setelah kamu impor data.</>}
              </Insight>
            </Card>
          </div>
        )}
      </LayoutGroup>

      {tab === "kalender" && <Kalender list={list} best={bt.best.v > 0 ? bt.best.d : -1} onOpen={buka} />}
      <KontenForm
        open={form.open}
        awal={form.k}
        onClose={() => setForm((f) => ({ ...f, open: false }))}
        onSave={simpan}
        onDelete={(id) => setList((l) => l.filter((k) => k.id !== id))}
        pilarList={pilarList}
        saranJam={saranJam}
      />
    </>
  );
}

/** Pita peringatan di atas papan/kalender saat ada tugas lewat deadline. */
function PeringatanTelat({ list, onBuka, onSemua }: { list: Konten[]; onBuka: () => void; onSemua: () => void }) {
  const terparah = list[0];
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
      className="mb-4 flex flex-wrap items-center gap-3 overflow-hidden rounded-2xl px-3.5 py-3"
      style={{ background: `color-mix(in oklab, ${MERAH} 9%, var(--card))`, boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${MERAH} 35%, transparent)` }}
      role="status"
    >
      <motion.span
        className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl text-white"
        style={{ background: MERAH }}
        animate={{ rotate: [0, -12, 12, -8, 8, 0] }}
        transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 3.5 }}
      >
        <Icon name="alarm" className="h-5 w-5" />
      </motion.span>
      <div className="min-w-[180px] flex-1">
        <p className="text-[14px] font-bold">{list.length} tugas lewat deadline</p>
        <p className="text-[12.5px] text-ink-2">
          Paling lama: <b className="text-ink">{STAGES[terparah.stage]} “{terparah.title}”</b>, {labelTelat(telatHari(terparah)).toLowerCase()}.
        </p>
      </div>
      <div className="flex gap-1.5 text-[12.5px] font-semibold">
        <button onClick={onBuka} className="rounded-lg border border-line bg-card px-3 py-1.5 hover:bg-hl-soft">Lihat</button>
        <button onClick={onSemua} className="rounded-lg px-3 py-1.5 text-white" style={{ background: MERAH }}>Geser ke hari ini</button>
      </div>
    </motion.div>
  );
}

/** Konten kosong yang langsung masuk kolom tertentu (tombol + Tambah di kolom). */
function emptyAt(stage: number): Konten {
  return { id: "", title: "", platform: "tiktok", format: "Video", date: addDays(TODAY, 4), stage, prioritas: "sedang", checklist: checklistAwal("Video") };
}

function Kalender({ list, best, onOpen }: { list: Konten[]; best: number; onOpen: (k: Konten) => void }) {
  const now = TODAY.slice(0, 7);
  const nextM = ymAdd(now, 1);
  const prevM = ymAdd(now, -1);
  const [month, setMonth] = useState<string>(now);
  const first = new Date(`${month}-01T00:00:00Z`);
  const days = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  const label = (m: string) => BULAN_PANJANG[+m.slice(5, 7) - 1].slice(0, 3);
  return (
    <Card>
      <CardHead
        title={`${BULAN_PANJANG[+month.slice(5, 7) - 1]} ${month.slice(0, 4)}`}
        sub={best >= 0 ? `Kolom berwarna = ${HARI_PANJANG[best]}, hari dengan rata-rata views tertinggi` : "Tambah konten dengan tombol + Konten baru"}
        right={<Segmented size="sm" label="Bulan" value={month} onChange={setMonth} options={[{ value: prevM, label: label(prevM) }, { value: now, label: label(now) }, { value: nextM, label: label(nextM) }]} />}
      />
      <div className="grid grid-cols-7 gap-1 text-[11px]">
        {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h, i) => (
          <div key={h} className={`pb-1 text-center font-semibold ${i === best ? "text-ink" : "text-ink-2"}`}>{h}</div>
        ))}
        {cells.map((c, i) => {
          if (!c) return <div key={i} />;
          const wd = i % 7;
          const items = list.filter((k) => k.date === c);
          return (
            <motion.div
              key={`${month}${c}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.01 }}
              className={`min-h-[64px] rounded-lg border p-1 sm:min-h-[92px] ${c === TODAY ? "border-2 border-ink" : "border-line"}`}
              style={wd === best ? { background: tint("var(--c1)", 10) } : undefined}
            >
              <p className={`text-[11px] ${c === TODAY ? "font-bold text-ink" : "text-ink-2"}`}>{Number(c.slice(8))}</p>
              {items.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => onOpen(k)}
                  className="mt-0.5 flex w-full items-center gap-1 truncate rounded px-1 py-0.5 text-left text-[10.5px] font-semibold"
                  style={{ background: tint(KOLOM[k.stage].warna, 32), borderLeft: `3px solid ${telatHari(k) > 0 ? MERAH : KOLOM[k.stage].warna}` }}
                  title={`${k.title} · ${KOLOM[k.stage].nama}${telatHari(k) > 0 ? ` · ${labelTelat(telatHari(k))}` : ""}`}
                >
                  {telatHari(k) > 0 && <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: MERAH }} />}
                  <span className="truncate">{k.title}</span>
                </button>
              ))}
            </motion.div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-ink-2">
        {KOLOM.map((k) => (
          <span key={k.nama} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: k.warna }} />{k.nama}</span>
        ))}
      </div>
    </Card>
  );
}
