"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { Icon } from "../ui/Icon";
import { Field, Modal, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { PageHeader } from "./PageHeader";
import { KontenForm, warnaPrio } from "./KontenForm";
import { TugasTabel } from "./TugasTabel";
import { addDays, BULAN_PANJANG, DEALS, INVOICES, tgl, TODAY, ymAdd, type Deal, type Invoice } from "@/lib/cuan";
import { bestTimes } from "@/lib/data";
import { useData } from "@/lib/data-context";
import { saranBasis } from "@/lib/insights";
import { compact, HARI_PANJANG } from "@/lib/format";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { useLocal } from "@/lib/store";
import {
  alurOf,
  beres,
  checklistAwal,
  dariCuan,
  disetujui,
  dueOf,
  KOLOM,
  kolomOf,
  KONTEN,
  lamaMenunggu,
  langkahOf,
  mintaRevisi,
  platformsOf,
  postDariLink,
  tautkanOtomatis,
  selesaikan,
  statusDeal,
  telatHari,
  type Alur,
  type KolomId,
  type Konten,
} from "@/lib/tugas";
import { useAuth } from "@/lib/auth";
import type { Platform, Post } from "@/lib/types";

type Tab = "papan" | "tabel" | "kalender";
const tglPendek = (iso: string) => tgl(iso).replace(` ${TODAY.slice(0, 4)}`, "");
const tint = (c: string, n: number) => `color-mix(in oklab, ${c} ${n}%, var(--card))`;
const MERAH = "#e5484d";
const labelTelat = (n: number) => (n === 1 ? "Telat 1 hari" : `Telat ${n} hari`);
const warnaKolom = (k: Konten) => KOLOM.find((c) => c.id === kolomOf(k))!.warna;
const BESOK = addDays(TODAY, 1);

/** Pindahkan kartu ke kolom lain (seret & lepas). */
function keKolom(k: Konten, kol: KolomId): Konten {
  const a = alurOf(k);
  const aktif = beres(k) ? { ...k, stage: a.length - 1 } : k;
  if (kol === "hari") return { ...aktif, menunggu: false, sejak: undefined, tenggat: TODAY };
  if (kol === "besok") return { ...aktif, menunggu: false, sejak: undefined, tenggat: BESOK };
  if (kol === "nanti") return { ...aktif, menunggu: false, sejak: undefined, tenggat: dueOf({ ...aktif, tenggat: undefined }) > BESOK ? undefined : addDays(TODAY, 3) };
  if (kol === "fu") return k.alur === "endorse" && !beres(k) ? { ...k, menunggu: true, sejak: TODAY, tenggat: undefined } : k;
  return { ...k, stage: a.length, menunggu: false, sejak: undefined, tenggat: undefined };
}

function KartuKanban({ k, post, onOpen, onAksi, onSetuju, onRevisi, onMundur, onGeser, onLink }: {
  k: Konten;
  post?: Post;
  onOpen: () => void;
  onAksi: () => void;
  onSetuju: () => void;
  onRevisi: () => void;
  onMundur: () => void;
  onGeser: (iso: string) => void;
  onLink: () => void;
}) {
  const kol = kolomOf(k);
  const l = langkahOf(k);
  const nTelat = telatHari(k);
  const telat = nTelat > 0;
  const nFu = k.fu?.length ?? 0;
  const akhir = k.fu?.[nFu - 1];
  const tunggu = lamaMenunggu(k);
  const tombol = "py-1.5 font-semibold hover:bg-hl-soft disabled:opacity-30";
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
        <button type="button" onClick={onOpen} className="block w-full p-2.5 text-left">
          <span className="line-clamp-2 text-[13px] font-semibold leading-snug">
            {k.prioritas === "tinggi" && kol !== "beres" && <span className="mr-1 inline-block h-2 w-2 rounded-full align-middle" style={{ background: warnaPrio("tinggi") }} title="Prioritas tinggi" />}
            {k.title}
          </span>
          {/* baris 2: apa yang harus dikerjakan / sedang ditunggu */}
          <span className="mt-1 block truncate text-[11.5px] font-medium">
            {kol === "beres" ? (
              post ? <span className="text-ink-2"><b className="tnum text-ink">{compact(post.views)}</b> views · {compact(post.likes)} suka</span> : <span className="text-ink-2">Terbit {tglPendek(k.date)}</span>
            ) : kol === "fu" ? (
              <span style={{ color: "color-mix(in oklab, #f5b100 50%, var(--ink))" }}>{l?.tunggu ?? "Menunggu balasan brand"}{tunggu ? ` · ${tunggu} hari` : ""}</span>
            ) : (
              <span className={k.revisi ? "text-[var(--c2)]" : "text-ink"}>{k.revisi ? "Revisi: " : ""}{l?.nama}</span>
            )}
          </span>
          {/* baris 3: platform, brand, tanggal, catatan */}
          <span className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-[11px] text-ink-2">
            {platformsOf(k).map((p) => <span key={p} className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: PLATFORM_COLOR[p] }} title={PLATFORM_LABEL[p]} />)}
            {k.brand ? <span className="truncate font-semibold text-ink">{k.brand}</span> : <span className="truncate">{k.tayang === "mirror" ? "Mirroring" : PLATFORM_LABEL[k.platform]}</span>}
            {telat ? (
              <b className="shrink-0" style={{ color: MERAH }}>{labelTelat(nTelat)}</b>
            ) : kol === "besok" || kol === "nanti" ? (
              <span className="shrink-0">· {tglPendek(dueOf(k))}</span>
            ) : null}
            {nFu > 0 && (
              <span className="ml-auto flex shrink-0 items-center gap-0.5" title={akhir ? `${tglPendek(akhir.tgl)}: ${akhir.teks}` : undefined}>
                <Icon name="chat" className="h-3.5 w-3.5" />
                <span className="tnum">{nFu}</span>
              </span>
            )}
          </span>
        </button>
        <div className="flex border-t border-line text-[11.5px]">
          {kol === "fu" ? (
            <>
              {l?.revisi ? (
                <button type="button" onClick={onRevisi} className={`flex-1 ${tombol}`}>{l.id === "ratecard" ? "Nego" : "Revisi"}</button>
              ) : (
                <span className="flex-1" />
              )}
              <button type="button" onClick={onSetuju} className={`flex-1 border-l border-line ${tombol}`} style={{ color: "var(--ink)" }}>
                {l?.id === "lunas" ? "Lunas ✓" : l?.id === "ratecard" ? "Deal ✓" : "Disetujui ✓"}
              </button>
            </>
          ) : kol === "beres" ? (
            k.link ? (
              <a href={k.link} target="_blank" rel="noreferrer" className={`flex flex-1 items-center justify-center gap-1 ${tombol}`}>
                <Icon name="link" className="h-3.5 w-3.5" />Lihat postingan
              </a>
            ) : (
              <button type="button" onClick={onLink} className={`flex-1 text-ink-2 ${tombol}`}>+ Link postingan</button>
            )
          ) : (
            <>
              <button type="button" onClick={onMundur} disabled={k.stage === 0} className={`w-9 text-ink-2 ${tombol}`} aria-label="Mundur satu langkah">‹</button>
              <button type="button" onClick={() => onGeser(kol === "hari" ? BESOK : TODAY)} className={`flex-1 border-l border-line ${tombol}`} style={telat ? { color: MERAH } : { color: "var(--ink-2)" }}>
                {kol === "hari" && !telat ? "Besok" : "Hari ini"}
              </button>
              <button type="button" onClick={onAksi} className={`border-l border-line px-3 ${tombol}`}>{l?.aksi ?? "Selesai ✓"}</button>
            </>
          )}
        </div>
      </div>
    </motion.li>
  );
}

function Papan({ list, posts, onOpen, onAdd, act }: {
  list: Konten[];
  posts: Post[];
  onOpen: (k: Konten) => void;
  onAdd: (kol: KolomId) => void;
  act: {
    pindah: (id: string, kol: KolomId) => void;
    aksi: (k: Konten) => void;
    setuju: (k: Konten) => void;
    revisi: (k: Konten) => void;
    mundur: (k: Konten) => void;
    geser: (k: Konten, iso: string) => void;
    link: (k: Konten) => void;
  };
}) {
  const [over, setOver] = useState<KolomId | null>(null);
  const [pf, setPf] = useState<Platform | "all" | "endorse">("all");
  const [semuaBeres, setSemuaBeres] = useState(false);
  const ada = Array.from(new Set(list.flatMap(platformsOf)));
  const nEndorse = list.filter((k) => k.alur === "endorse").length;
  const tampil = list.filter((k) => pf === "all" || (pf === "endorse" ? k.alur === "endorse" : platformsOf(k).includes(pf)));
  const filter: [Platform | "all" | "endorse", string, number][] = [
    ["all", "Semua", list.length],
    ...(nEndorse ? [["endorse", "Endorse", nEndorse] as [Platform | "all" | "endorse", string, number]] : []),
    ...(ada.length > 1 ? ada.map((p) => [p, PLATFORM_LABEL[p], list.filter((k) => platformsOf(k).includes(p)).length] as [Platform | "all" | "endorse", string, number]) : []),
  ];
  return (
    <>
      {filter.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-1.5 text-[12px]">
          {filter.map(([v, l, n]) => (
            <button key={v} type="button" onClick={() => setPf(v)} className={`rounded-full border px-2.5 py-1 font-semibold ${pf === v ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line bg-card hover:bg-hl-soft"}`}>
              {l} <span className="opacity-70">{n}</span>
            </button>
          ))}
        </div>
      )}
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
        {KOLOM.map((kol) => {
          const semua = tampil
            .filter((k) => kolomOf(k) === kol.id)
            .sort((a, b) => (kol.id === "beres" ? b.date.localeCompare(a.date) : telatHari(b) - telatHari(a) || dueOf(a).localeCompare(dueOf(b))));
          const isi = kol.id === "beres" && !semuaBeres ? semua.slice(0, 6) : semua;
          const nTelat = semua.filter((k) => telatHari(k) > 0).length;
          return (
            <section
              key={kol.id}
              aria-label={kol.nama}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(kol.id);
              }}
              onDragLeave={() => setOver((o) => (o === kol.id ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                const id = e.dataTransfer.getData("text/plain");
                if (id) act.pindah(id, kol.id);
              }}
              className={`w-[78vw] max-w-[300px] shrink-0 snap-start rounded-2xl border-t-4 p-2.5 transition sm:w-auto sm:min-w-[186px] sm:flex-1 ${over === kol.id ? "ring-2 ring-[var(--ink)]" : ""}`}
              style={{ borderTopColor: kol.warna, background: `color-mix(in oklab, ${kol.warna} ${over === kol.id ? 26 : 13}%, var(--page))` }}
            >
              <div className="mb-2.5 flex items-center gap-2 px-0.5">
                <span className="h-3 w-3 rounded-full" style={{ background: kol.warna }} />
                <h3 className="flex-1 text-[13.5px] font-bold">{kol.nama}</h3>
                {nTelat > 0 && <span className="tnum rounded-full px-1.5 py-0.5 text-[10.5px] font-bold text-white" style={{ background: MERAH }} title={`${nTelat} lewat deadline`}>{nTelat} telat</span>}
                <span className="tnum rounded-full bg-card px-2 py-0.5 text-[11.5px] font-bold">{semua.length}</span>
              </div>
              <ul className="min-h-24 space-y-2.5">
                {isi.map((k) => (
                  <KartuKanban
                    key={k.id}
                    k={k}
                    post={kolomOf(k) === "beres" ? postDariLink(posts, k.link) : undefined}
                    onOpen={() => onOpen(k)}
                    onAksi={() => act.aksi(k)}
                    onSetuju={() => act.setuju(k)}
                    onRevisi={() => act.revisi(k)}
                    onMundur={() => act.mundur(k)}
                    onGeser={(iso) => act.geser(k, iso)}
                    onLink={() => act.link(k)}
                  />
                ))}
                {!isi.length && <li className="list-none rounded-xl border-2 border-dashed border-line/80 p-4 text-center text-[12px] text-ink-2">{kol.kosong}</li>}
              </ul>
              {kol.id === "beres" && semua.length > 6 && (
                <button type="button" onClick={() => setSemuaBeres((v) => !v)} className="mt-2 w-full rounded-xl py-2 text-[12.5px] font-semibold text-ink-2 hover:bg-card">
                  {semuaBeres ? "Ringkas" : `Lihat semua (${semua.length})`}
                </button>
              )}
              {(kol.id === "hari" || kol.id === "besok" || kol.id === "nanti") && (
                <button type="button" onClick={() => onAdd(kol.id)} className="mt-2 w-full rounded-xl py-2 text-[12.5px] font-semibold text-ink-2 hover:bg-card">
                  + Tambah
                </button>
              )}
            </section>
          );
        })}
      </div>
      <p className="mt-1 text-[12px] text-ink-2">Seret kartu antar kolom atau pakai tombol di kartu. Konten endorse yang sudah dikirim ke brand pindah ke <b>Followup brand</b> sampai brand membalas.</p>
    </>
  );
}

/** Popup kecil satu isian: link postingan atau catatan revisi. */
function Tanya({ q, onClose }: { q: { judul: string; label: string; placeholder: string; url?: boolean; simpan: string; lewati?: string; onOk: (v: string) => void } | null; onClose: () => void }) {
  const [v, setV] = useState("");
  useEffect(() => setV(""), [q]);
  return (
    <Modal
      open={!!q}
      onClose={onClose}
      title={q?.judul ?? ""}
      footer={
        <>
          {q?.lewati && <button type="button" className={btnGhost} onClick={() => { q.onOk(""); onClose(); }}>{q.lewati}</button>}
          <button type="submit" form="form-tanya" className={btnCls}><Icon name="save" className="h-4 w-4 shrink-0" />{q?.simpan}</button>
        </>
      }
    >
      <form
        id="form-tanya"
        onSubmit={(e) => {
          e.preventDefault();
          q?.onOk(v.trim());
          onClose();
        }}
      >
        <Field label={q?.label ?? ""}>
          {q?.url ? (
            <input type="url" className={inputCls} value={v} onChange={(e) => setV(e.target.value)} placeholder={q.placeholder} autoFocus />
          ) : (
            <textarea className={`${inputCls} min-h-[80px]`} value={v} onChange={(e) => setV(e.target.value)} placeholder={q?.placeholder} autoFocus />
          )}
        </Field>
      </form>
    </Modal>
  );
}

export function TugasView() {
  const [tab, setTab] = useState<Tab>("papan");
  const { demo } = useAuth();
  const [list, setList, siap] = useLocal<Konten[]>("konten", demo ? KONTEN : []);
  const [deals, setDeals] = useLocal<Deal[]>("deals", demo ? DEALS : []);
  const [invoices] = useLocal<Invoice[]>("invoices", demo ? INVOICES : []);
  const [form, setForm] = useState<{ open: boolean; k: Konten | null }>({ open: false, k: null });
  const [tanya, setTanya] = useState<Parameters<typeof Tanya>[0]["q"]>(null);
  const { ds } = useData();
  const bt = useMemo(() => bestTimes(saranBasis("all").posts), [ds]);
  const dealOf = (k: Konten) => deals.find((d) => d.id === k.dealId);
  // postingan dari impor/sinkron yang cocok langsung tersambung ke tugasnya, tanpa tempel link
  useEffect(() => {
    if (!siap) return;
    const baru = tautkanOtomatis(list, ds.posts);
    if (baru) setList(baru);
  }, [siap, ds, list, setList]);

  /** Ubah satu konten; status kerja sama di Cuan ikut diperbarui. */
  const simpan = (k: Konten) => {
    setList((l) => (l.some((x) => x.id === k.id) ? l.map((x) => (x.id === k.id ? k : x)) : [...l, k]));
    if (k.alur === "endorse" && k.dealId) setDeals((l) => l.map((d) => (d.id === k.dealId ? { ...d, konten: statusDeal(k), postDate: k.date } : d)));
  };
  const ubah = (k: Konten, f: (k: Konten) => Konten) => simpan(f(k));
  // tugas yang menunggu invoice/pelunasan ikut maju kalau di Cuan sudah terkirim/lunas
  useEffect(() => {
    const next = deals.reduce((l, d) => dariCuan(l, d), list);
    if (next.some((k, i) => k !== list[i])) setList(next);
  }, [deals, list]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = {
    pindah: (id: string, kol: KolomId) => {
      const k = list.find((x) => x.id === id);
      if (k) ubah(k, (x) => keKolom(x, kol));
    },
    aksi: (k: Konten) => {
      if (langkahOf(k)?.id === "posting" && !k.link) {
        setTanya({
          judul: "Sudah posting?",
          label: "Link postingan",
          placeholder: "https://www.tiktok.com/@kamu/video/…",
          url: true,
          simpan: "Simpan & lanjut",
          lewati: "Nanti saja",
          onOk: (v) => ubah(k, (x) => selesaikan({ ...x, link: v || undefined }, dealOf(x))),
        });
        return;
      }
      ubah(k, (x) => selesaikan(x, dealOf(x)));
    },
    setuju: (k: Konten) => ubah(k, (x) => disetujui(x, dealOf(x))),
    revisi: (k: Konten) =>
      setTanya({
        judul: langkahOf(k)?.id === "ratecard" ? "Brand menawar rate" : "Brand minta revisi",
        label: "Catatan dari brand",
        placeholder: langkahOf(k)?.id === "ratecard" ? "mis. minta diskon 10% untuk 2 video" : "mis. logo kurang jelas di detik 5",
        simpan: "Simpan",
        onOk: (v) => ubah(k, (x) => mintaRevisi(x, v)),
      }),
    mundur: (k: Konten) => ubah(k, (x) => ({ ...x, stage: Math.max(0, x.stage - 1), menunggu: false, sejak: undefined, tenggat: undefined })),
    geser: (k: Konten, iso: string) => ubah(k, (x) => ({ ...x, tenggat: iso })),
    link: (k: Konten) =>
      setTanya({ judul: "Link postingan", label: "Tempel link TikTok/Instagram", placeholder: "https://…", url: true, simpan: "Simpan", onOk: (v) => v && ubah(k, (x) => ({ ...x, link: v })) }),
  };

  const buka = (k: Konten | null) => setForm({ open: true, k });
  const baru = (alur: Alur, kol: KolomId = "nanti") => {
    const tenggat = kol === "hari" ? TODAY : kol === "besok" ? BESOK : undefined;
    buka({ id: "", title: "", platform: "tiktok", format: "Video", date: addDays(TODAY, alur === "endorse" ? 14 : 4), stage: 0, alur, prioritas: alur === "endorse" ? "tinggi" : "sedang", checklist: checklistAwal("Video"), tenggat });
  };
  const pilarList = useMemo(
    () => Array.from(new Set([...list.map((k) => k.pilar).filter(Boolean), ...ds.posts.map((p) => p.topic).filter((t) => t.startsWith("#"))] as string[])).slice(0, 20),
    [list, ds],
  );
  const saranJam = bt.best.v > 0 ? `${HARI_PANJANG[bt.best.d]} jam ${bt.blocks[bt.best.b]}` : undefined;
  const telat = list.filter((k) => telatHari(k) > 0).sort((a, b) => telatHari(b) - telatHari(a));
  const nFu = list.filter((k) => kolomOf(k) === "fu").length;
  const nHari = list.filter((k) => kolomOf(k) === "hari").length;

  return (
    <>
      <PageHeader title="To-do list" sub="Apa yang dikerjakan hari ini, besok, dan siapa brand yang perlu di-follow up. Konten endorse mengikuti alur dari rate card sampai insight.">
        <div className="flex gap-2">
          <button className={btnGhost} onClick={() => baru("endorse")}>Endorse</button>
          <button className={btnCls} onClick={() => baru("daily")}><Icon name="plus" className="h-4 w-4 shrink-0" />Konten</button>
        </div>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented<Tab> label="Tampilan tugas" value={tab} onChange={setTab} options={[{ value: "papan", label: "Papan" }, { value: "tabel", label: "Tabel" }, { value: "kalender", label: "Kalender" }]} />
        <p className="text-[12.5px] text-ink-2">
          <b className="text-ink">{nHari}</b> dikerjakan hari ini{nFu > 0 && <> · <b className="text-ink">{nFu}</b> menunggu brand</>}
        </p>
      </div>

      <AnimatePresence>
        {telat.length > 0 && <PeringatanTelat list={telat} onSemua={() => setList((l) => l.map((k) => (telatHari(k) > 0 ? { ...k, tenggat: TODAY } : k)))} />}
      </AnimatePresence>

      <LayoutGroup>{tab === "papan" && <Papan list={list} posts={ds.posts} onOpen={buka} onAdd={(kol) => baru("daily", kol)} act={act} />}</LayoutGroup>

      {tab === "tabel" && (
        <TugasTabel
          list={list}
          deals={deals}
          invoices={invoices}
          akunList={Array.from(new Set([...deals.map((d) => d.akun), ...list.map((k) => k.akun)].filter(Boolean) as string[]))}
          onOpen={buka}
          onUbah={simpan}
          onBayar={(id, s) => setDeals((l) => l.map((d) => (d.id === id ? { ...d, bayar: s, paidDate: s === "Lunas" ? d.paidDate ?? TODAY : undefined } : d)))}
          onBaru={(e) => baru(e ? "endorse" : "daily")}
        />
      )}
      {tab === "kalender" && <Kalender list={list} best={bt.best.v > 0 ? bt.best.d : -1} onOpen={buka} />}
      <KontenForm
        open={form.open}
        awal={form.k}
        onClose={() => setForm((f) => ({ ...f, open: false }))}
        onSave={simpan}
        onDelete={(id) => setList((l) => l.filter((k) => k.id !== id))}
        pilarList={pilarList}
        saranJam={saranJam}
        deals={deals}
        posts={ds.posts}
        semua={list}
      />
      <Tanya q={tanya} onClose={() => setTanya(null)} />
    </>
  );
}

/** Pita peringatan di atas papan/kalender saat ada tugas lewat deadline. */
function PeringatanTelat({ list, onSemua }: { list: Konten[]; onSemua: () => void }) {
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
          Paling lama: <b className="text-ink">{langkahOf(terparah)?.nama} “{terparah.title}”</b>, {labelTelat(telatHari(terparah)).toLowerCase()}.
        </p>
      </div>
      <button onClick={onSemua} className="rounded-lg px-3 py-1.5 text-[12.5px] font-semibold text-white" style={{ background: MERAH }}>Kerjakan hari ini</button>
    </motion.div>
  );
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
        sub={best >= 0 ? `Tanggal posting. Kolom berwarna = ${HARI_PANJANG[best]}, hari dengan rata-rata views tertinggi` : "Tanggal posting tiap konten"}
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
                  style={{ background: tint(warnaKolom(k), 32), borderLeft: `3px solid ${telatHari(k) > 0 ? MERAH : warnaKolom(k)}` }}
                  title={`${k.title} · ${beres(k) ? "Beres" : langkahOf(k)?.nama}${telatHari(k) > 0 ? ` · ${labelTelat(telatHari(k))}` : ""}`}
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
          <span key={k.id} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: k.warna }} />{k.nama}</span>
        ))}
        <Link href="/cuan" className="ml-auto font-semibold text-link">Kerja sama di Cuan →</Link>
      </div>
    </Card>
  );
}
