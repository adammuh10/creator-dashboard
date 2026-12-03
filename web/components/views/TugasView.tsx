"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Ring } from "../charts/Ring";
import { Card, CardHead } from "../ui/Card";
import { Icon } from "../ui/Icon";
import { Insight } from "../ui/Insight";
import { Field, Modal, Pill, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { PageHeader } from "./PageHeader";
import { addDays, BULAN_PANJANG, tgl, TODAY, ymAdd } from "@/lib/cuan";
import { bestTimes } from "@/lib/data";
import { useData } from "@/lib/data-context";
import { saranBasis } from "@/lib/insights";
import { HARI_PANJANG } from "@/lib/format";
import { PLATFORM_COLOR, PLATFORM_LABEL, PLATFORMS } from "@/lib/platforms";
import { uid, useLocal } from "@/lib/store";
import { KONTEN, OFFSET, STAGES, type Konten } from "@/lib/tugas";
import { useAuth } from "@/lib/auth";
import type { Platform } from "@/lib/types";

type Tab = "hari" | "papan" | "kalender";
const dueOf = (k: Konten) => addDays(k.date, OFFSET[Math.min(3, k.stage)]);

function KontenBaru({ open, onClose, onSave, date }: { open: boolean; onClose: () => void; onSave: (k: Konten) => void; date?: string }) {
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<Platform>("tiktok");
  const [d, setD] = useState(date ?? addDays(TODAY, 4));
  return (
    <Modal open={open} onClose={onClose} title="Konten baru">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          onSave({ id: uid(), title: title.trim(), platform, date: d, stage: 0 });
          setTitle("");
          onClose();
        }}
      >
        <Field label="Judul">
          <input id="konten-judul" className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="mis. Hair oil part 8" autoFocus />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Platform">
            <select id="konten-platform" className={inputCls} value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>
              ))}
            </select>
          </Field>
          <Field label="Tanggal terbit">
            <input id="konten-tanggal" type="date" className={inputCls} value={d} onChange={(e) => setD(e.target.value)} />
          </Field>
        </div>
        <p className="text-[12.5px] text-ink-2">Template video pendek: Rencana (H-3) → Rekam (H-2) → Edit (H-1) → Terbit. Tugas tiap tahap dibuat otomatis.</p>
        <button className={`${btnCls} w-full`} type="submit" disabled={!title.trim()}>Simpan</button>
      </form>
    </Modal>
  );
}

export function TugasView() {
  const [tab, setTab] = useState<Tab>("hari");
  const { demo } = useAuth();
  const [list, setList] = useLocal<Konten[]>("konten", demo ? KONTEN : []);
  const [open, setOpen] = useState(false);
  const { ds } = useData();
  const bt = useMemo(() => bestTimes(saranBasis("all").posts), [ds]);
  const move = (id: string, dir: 1 | -1) => setList((l) => l.map((k) => (k.id === id ? { ...k, stage: Math.max(0, Math.min(4, k.stage + dir)) } : k)));

  const active = list.filter((k) => k.stage < 4);
  const today = active.filter((k) => dueOf(k) <= TODAY).sort((a, b) => dueOf(a).localeCompare(dueOf(b)));
  const doneToday = list.filter((k) => k.stage === 4 && k.date <= TODAY && k.date >= addDays(TODAY, -2)).length;
  const upcoming = active.filter((k) => dueOf(k) > TODAY).sort((a, b) => dueOf(a).localeCompare(dueOf(b))).slice(0, 5);

  return (
    <>
      <PageHeader title="Tugas" sub="Konten dipecah per tahap. Tugas tiap tahap dibuat mundur dari tanggal terbit.">
        <button className={btnCls} onClick={() => setOpen(true)}>
          + Konten baru
        </button>
      </PageHeader>
      <div className="mb-4">
        <Segmented<Tab> label="Tampilan tugas" value={tab} onChange={setTab} options={[{ value: "hari", label: "Hari ini" }, { value: "papan", label: "Papan" }, { value: "kalender", label: "Kalender" }]} />
      </div>

      <LayoutGroup>
        {tab === "hari" && (
          <div className="grid gap-3 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHead title={`${today.length} tugas untuk hari ini`} sub={`${tgl(TODAY)} · centang kalau sudah selesai`} />
              <ul className="space-y-2">
                <AnimatePresence initial={false}>
                  {today.map((k) => (
                    <motion.li
                      layout
                      key={k.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 40 }}
                      className="flex items-center gap-3 rounded-xl border border-line p-3"
                    >
                      <motion.button whileTap={{ scale: 0.8 }} onClick={() => move(k.id, 1)} aria-label={`Selesaikan ${STAGES[k.stage]} ${k.title}`} className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-accent text-accent hover:bg-accent hover:text-on-accent">
                        <Icon name="check" className="h-3.5 w-3.5" />
                      </motion.button>
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PLATFORM_COLOR[k.platform] }} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-medium">{STAGES[k.stage]}: {k.title}</p>
                        <p className="text-[12px] text-ink-2">{PLATFORM_LABEL[k.platform]} · terbit {tgl(k.date)}{k.brand ? ` · kerja sama ${k.brand}` : ""}</p>
                      </div>
                      {dueOf(k) < TODAY && <Pill tone="solid">Lewat</Pill>}
                    </motion.li>
                  ))}
                </AnimatePresence>
                {!today.length && <p className="rounded-xl bg-hl-soft p-4 text-center text-[13.5px] text-ink-2">{list.length ? "Semua tugas hari ini selesai." : "Belum ada konten. Klik + Konten baru untuk mulai."}</p>}
              </ul>
              <h3 className="mb-2 mt-5 text-[13px] font-semibold text-ink-2">Berikutnya</h3>
              <ul className="divide-y divide-line">
                {upcoming.map((k) => (
                  <li key={k.id} className="flex items-center gap-3 py-2 text-[13px]">
                    <span className="w-20 shrink-0 text-ink-2">{tgl(dueOf(k)).replace(" 2026", "")}</span>
                    <span className="min-w-0 flex-1 truncate">{STAGES[k.stage]}: {k.title}</span>
                    <span className="text-[11.5px] text-ink-2">{PLATFORM_LABEL[k.platform]}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="lg:col-span-4">
              <CardHead title="Progres minggu ini" />
              <div className="flex justify-center">
                <Ring value={list.filter((k) => k.stage === 4).length / Math.max(1, list.length)} label={`${list.filter((k) => k.stage === 4).length}/${list.length}`} sub="konten terbit" size={130} />
              </div>
              <div className="mt-4 grid grid-cols-4 gap-1.5 text-center">
                {STAGES.map((s, i) => (
                  <div key={s} className="rounded-xl bg-hl-soft p-2">
                    <motion.p key={active.filter((k) => k.stage === i).length} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="text-[18px] font-bold">{active.filter((k) => k.stage === i).length}</motion.p>
                    <p className="text-[11px] text-ink-2">{s}</p>
                  </div>
                ))}
              </div>
              <Insight>
                {doneToday ? <>{doneToday} konten terbit 2 hari terakhir. </> : null}{bt.best.v > 0 ? <>Jam terbaik posting: <b>{HARI_PANJANG[bt.best.d]} {bt.blocks[bt.best.b]}</b>.</> : <>Jam terbaik posting muncul setelah kamu impor data.</>}
              </Insight>
            </Card>
          </div>
        )}

        {tab === "papan" && (
          <div className="scroll-x -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="grid min-w-[880px] grid-cols-4 gap-3">
              {STAGES.map((s, si) => (
                <div key={s} className="rounded-2xl border border-line bg-card p-3 text-ink">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-[14px] font-semibold">{s}</h3>
                    <span className="text-[12px] text-ink-2">{list.filter((k) => (si === 3 ? k.stage >= 3 : k.stage === si)).length}</span>
                  </div>
                  <ul className="min-h-24 space-y-2">
                    {list
                      .filter((k) => (si === 3 ? k.stage >= 3 : k.stage === si))
                      .map((k) => (
                        <motion.li layoutId={`k-${k.id}`} key={k.id} transition={{ type: "spring", stiffness: 400, damping: 34 }} className="rounded-xl border border-line bg-card p-2.5">
                          <div className="flex items-start gap-2">
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: PLATFORM_COLOR[k.platform] }} />
                            <p className="flex-1 text-[13px] font-medium leading-snug">{k.title}</p>
                          </div>
                          <p className="mt-1 pl-4 text-[11.5px] text-ink-2">
                            {k.stage === 4 ? "Sudah terbit" : `Terbit ${tgl(k.date).replace(" 2026", "")}`}
                            {k.brand ? ` · ${k.brand}` : ""}
                          </p>
                          <div className="mt-2 flex justify-between pl-4">
                            <button onClick={() => move(k.id, -1)} disabled={k.stage === 0} className="rounded-lg px-2 py-1 text-[12px] text-ink-2 hover:bg-hl-soft disabled:opacity-30" aria-label="Mundur satu tahap">‹ Mundur</button>
                            <button onClick={() => move(k.id, 1)} disabled={k.stage === 4} className="rounded-lg px-2 py-1 text-[12px] font-semibold text-accent hover:bg-accent-soft disabled:opacity-30" aria-label="Maju satu tahap">{k.stage === 3 ? "Tandai terbit ✓" : "Maju ›"}</button>
                          </div>
                        </motion.li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </LayoutGroup>

      {tab === "kalender" && <Kalender list={list} best={bt.best.v > 0 ? bt.best.d : -1} />}
      <KontenBaru open={open} onClose={() => setOpen(false)} onSave={(k) => setList((l) => [...l, k])} />
    </>
  );
}

function Kalender({ list, best }: { list: Konten[]; best: number }) {
  const now = TODAY.slice(0, 7);
  const nextM = ymAdd(now, 1);
  const [month, setMonth] = useState<string>(now);
  const first = new Date(`${month}-01T00:00:00Z`);
  const days = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  return (
    <Card>
      <CardHead
        title={`${BULAN_PANJANG[+month.slice(5, 7) - 1]} ${month.slice(0, 4)}`}
        sub={best >= 0 ? `Hari berwarna = ${HARI_PANJANG[best]}, hari dengan rata-rata views tertinggi` : "Tambah konten dengan tombol + Konten baru"}
        right={<Segmented size="sm" label="Bulan" value={month} onChange={setMonth} options={[{ value: now, label: BULAN_PANJANG[+now.slice(5, 7) - 1].slice(0, 3) }, { value: nextM, label: BULAN_PANJANG[+nextM.slice(5, 7) - 1].slice(0, 3) }]} />}
      />
      <div className="grid grid-cols-7 gap-1 text-[11px]">
        {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h) => (
          <div key={h} className="pb-1 text-center font-semibold text-ink-2">{h}</div>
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
              className={`min-h-[64px] rounded-lg border p-1 sm:min-h-[84px] ${c === TODAY ? "border-accent border-2" : "border-line"} ${wd === best ? "bg-accent-soft" : ""}`}
            >
              <p className="text-[11px] text-ink-2">{Number(c.slice(8))}</p>
              {items.map((k) => (
                <p key={k.id} className="mt-0.5 truncate rounded px-1 text-[10.5px] font-medium" style={{ background: `color-mix(in oklab, ${PLATFORM_COLOR[k.platform]} 22%, transparent)` }} title={k.title}>
                  {k.title}
                </p>
              ))}
            </motion.div>
          );
        })}
      </div>
    </Card>
  );
}
