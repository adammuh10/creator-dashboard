"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { CountUp } from "../ui/CountUp";
import { Insight } from "../ui/Insight";
import { StatusPill } from "../ui/Tabel";
import { Field, Modal, Pill, Toast, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { GAYA, GayaWarnaPicker, useGayaDok, WARNA } from "../ui/Gaya";
import { PageHeader } from "./PageHeader";
import { Paper, PenagihTab, RateCardTab } from "./CuanParts";
import {
  addDays,
  DEALS,
  DEFAULT_PENAGIH,
  hitung,
  incomeByMonth,
  PAJAK,
  subtotal,
  tgl,
  TODAY,
  invPrefix,
  type Deal,
  type Invoice,
  type Item,
  type Pajak,
  type Penagih,
  type StatusKonten,
  rekeningPenagih,
} from "@/lib/cuan";
import { compact, num, rupiah } from "@/lib/format";
import { uid, useLocal } from "@/lib/store";
import { cetak } from "@/lib/cetak";
import { isoRel } from "@/lib/hari";
import { PROFILE } from "@/lib/demo";
import { useAuth } from "@/lib/auth";
import { useData } from "@/lib/data-context";
import { beres, dariCuan, KONTEN, langkahOf, postDariLink, tugasDariDeal, type Konten } from "@/lib/tugas";

const EMPTY_PENAGIH: Penagih = { nama: "", hp: "", nik: "", npwp: "", bank: "", rek: "", atasNama: "", kota: "", ttd: null };

type Tab = "deal" | "invoice" | "rate" | "penagih";

const noInv = (hari: number, n: number) => { const d = isoRel(hari); return `INV/${d.slice(0, 4)}/${d.slice(5, 7)}/00${n}`; };
const INV_AWAL: Invoice[] = [
  { id: "v1", no: noInv(-5, 3), dealId: "d2", date: isoRel(-5), dueDays: 3, items: DEALS[1].items, billTo: DEALS[1].billTo, pajak: "pph21", grossUp: false, view: "rinci", status: "Telat" },
  { id: "v2", no: noInv(-13, 2), dealId: "d3", date: isoRel(-13), dueDays: 7, items: DEALS[2].items, billTo: DEALS[2].billTo, pajak: "none", grossUp: false, view: "ringkas", status: "Lunas", paidDate: isoRel(-7) },
  { id: "v3", no: noInv(-22, 1), dealId: "d5", date: isoRel(-22), dueDays: 14, items: DEALS[4].items, billTo: DEALS[4].billTo, pajak: "pph21", grossUp: true, view: "rinci", status: "Lunas", paidDate: isoRel(-12) },
];

const BayarPill = StatusPill;
const selisihHari = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/* ---------- Editor invoice ---------- */
function InvoiceEditor({ inv, p, onSave, onClose }: { inv: Invoice; p: Penagih; onSave: (i: Invoice) => void; onClose: () => void }) {
  const [d, setD] = useState<Invoice>(inv);
  const t = useGayaDok("invoice", "minimalis");
  const h = hitung(d);
  const locked = d.status !== "Draft";
  const setItem = (i: number, patch: Partial<Item>) => setD((x) => ({ ...x, items: x.items.map((it, k) => (k === i ? { ...it, ...patch } : it)) }));
  return (
    <Modal
      open
      onClose={onClose}
      title={locked ? `${d.no} · ${d.status}` : "Buat invoice"}
      wide
      footer={
        <>
          <button className={`${btnGhost} mr-auto`} onClick={() => cetak(`${d.status === "Lunas" ? "Kwitansi" : "Invoice"} ${d.no} ${d.billTo.name}`)}>Unduh PDF</button>
          {d.status === "Draft" && (
            <>
              <button className={btnGhost} onClick={() => onSave(d)}>Simpan draft</button>
              <button className={btnCls} onClick={() => onSave({ ...d, status: "Terkirim" })}>Tandai terkirim</button>
            </>
          )}
          {(d.status === "Terkirim" || d.status === "Telat") && (
            <button className={btnCls} onClick={() => onSave({ ...d, status: "Lunas", paidDate: TODAY })}>Tandai lunas + buat kwitansi</button>
          )}
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <fieldset disabled={locked} className="space-y-3 disabled:opacity-60">
          <div className="grid grid-cols-2 gap-2">
            <Field label="No invoice"><input id="inv-no" className={inputCls} value={d.no} onChange={(e) => setD({ ...d, no: e.target.value })} /></Field>
            <Field label="Tanggal"><input id="inv-tgl" type="date" className={inputCls} value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} /></Field>
          </div>
          <Field label="Jatuh tempo">
            <select id="inv-due" className={inputCls} value={d.dueDays} onChange={(e) => setD({ ...d, dueDays: Number(e.target.value) })}>
              {[7, 14, 30].map((n) => (
                <option key={n} value={n}>NET {n} ({tgl(addDays(d.date, n))})</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Bill to"><input id="inv-bill" className={inputCls} value={d.billTo.name} onChange={(e) => setD({ ...d, billTo: { ...d.billTo, name: e.target.value } })} /></Field>
            <Field label="PIC"><input id="inv-pic" className={inputCls} value={d.billTo.pic} onChange={(e) => setD({ ...d, billTo: { ...d.billTo, pic: e.target.value } })} /></Field>
          </div>
          <Field label="Alamat"><input id="inv-alamat" className={inputCls} value={d.billTo.address} onChange={(e) => setD({ ...d, billTo: { ...d.billTo, address: e.target.value } })} /></Field>
          <div>
            <p className="mb-1 text-[12px] font-medium text-ink-2">Item (dari SOW)</p>
            {d.items.map((it, i) => (
              <div key={i} className="mb-1.5 grid grid-cols-[1fr_52px_112px_auto] gap-1.5">
                <input aria-label="Deskripsi" className={inputCls} value={it.desc} onChange={(e) => setItem(i, { desc: e.target.value })} />
                <input aria-label="Qty" className={`${inputCls} text-right`} inputMode="numeric" value={it.qty} onChange={(e) => setItem(i, { qty: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
                <input aria-label="Harga" className={`${inputCls} tnum text-right`} inputMode="numeric" value={num(it.price)} onChange={(e) => setItem(i, { price: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
                <button type="button" onClick={() => setD((x) => ({ ...x, items: x.items.filter((_, k) => k !== i) }))} className="rounded-lg px-1.5 text-ink-2 hover:bg-hl-soft" aria-label="Hapus item">✕</button>
              </div>
            ))}
            <button type="button" onClick={() => setD((x) => ({ ...x, items: [...x.items, { desc: "Item baru", qty: 1, price: 0 }] }))} className="text-[13px] font-semibold text-link">+ Item</button>
          </div>
          <div>
            <p className="mb-1 text-[12px] font-medium text-ink-2">Brand memotong pajak?</p>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(PAJAK) as Pajak[]).map((k) => (
                <button type="button" key={k} onClick={() => setD({ ...d, pajak: k, grossUp: k === "none" ? false : d.grossUp })} className={`rounded-full border px-3 py-1.5 text-[12.5px] font-medium ${d.pajak === k ? "border-accent bg-accent text-on-accent" : "border-line"}`}>
                  {PAJAK[k].label}
                </button>
              ))}
            </div>
          </div>
          {d.pajak !== "none" && (
            <label className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
              <span>
                <span className="block text-[13.5px] font-semibold">Gross-up</span>
                <span className="block text-[12px] text-ink-2">Naikkan tagihan supaya tetap terima {rupiah(subtotal(d.items))}</span>
              </span>
              <input id="inv-grossup" type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={d.grossUp} onChange={(e) => setD({ ...d, grossUp: e.target.checked })} />
            </label>
          )}
          {rekeningPenagih(p).length > 1 && (
            <div>
              <p className="mb-1 text-[12px] font-medium text-ink-2">Transfer ke rekening</p>
              <Segmented
                label="Rekening tujuan"
                value={d.rekening ?? 1}
                onChange={(v) => setD({ ...d, rekening: v })}
                options={[
                  ...rekeningPenagih(p).map((r) => ({ value: r.n as 0 | 1 | 2, label: `${r.bank || "Rekening"} ${r.rek.slice(-4)}`.trim() })),
                  { value: 0 as const, label: "Keduanya" },
                ]}
              />
            </div>
          )}
          <Segmented label="Tampilan invoice" value={d.view} onChange={(v) => setD({ ...d, view: v })} options={[{ value: "rinci", label: "Rinci" }, { value: "ringkas", label: "Ringkas" }]} />
          <div className="rounded-xl bg-accent-soft p-3 text-[13px]">
            <div className="flex justify-between"><span>Ditagih</span><b className="tnum">{rupiah(h.billed)}</b></div>
            {h.potongan > 0 && <div className="flex justify-between text-ink-2"><span>Dipotong {PAJAK[d.pajak].label.split(" (")[0]}</span><span className="tnum">−{rupiah(h.potongan)}</span></div>}
            <div className="flex justify-between"><span>Kamu terima</span><b className="tnum text-link">{rupiah(h.net)}</b></div>
          </div>
        </fieldset>
        <div>
          <details className="mb-3 rounded-xl border border-line p-3">
            <summary className="cursor-pointer text-[13px] font-semibold">Tampilan: {GAYA.find((g) => g.v === t.gaya)?.label}, {WARNA.find((w) => w.v === t.warna)?.label}</summary>
            <div className="mt-2">
              <GayaWarnaPicker t={t} label="invoice" />
            </div>
          </details>
          <Paper inv={d} p={p} kwitansi={d.status === "Lunas"} gaya={t.gaya} warna={t.warna} />
          {!p.ttd && <p className="mt-2 text-[12px] text-ink-2">Tanda tangan belum ada. Isi di tab Data penagih.</p>}
        </div>
      </div>
    </Modal>
  );
}

/* ---------- Kerja sama baru ---------- */
function DealBaru({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (d: Deal) => void }) {
  const { demo } = useAuth();
  const blank = (): Deal => ({ id: "", brand: "", akun: demo ? PROFILE.handle : "", items: [{ desc: "Reels IG", qty: 1, price: 1_200_000 }], postDate: addDays(TODAY, 7), konten: "Deal", bayar: "Belum", billTo: { name: "", address: "", pic: "", email: "" } });
  const [d, setD] = useState<Deal>(blank);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Kerja sama baru"
      footer={
        <>
          <span className="mr-auto text-[12.5px] text-ink-2">Fee <b className="text-ink">{rupiah(subtotal(d.items))}</b></span>
          <button className={btnCls} type="submit" form="form-deal" disabled={!d.brand.trim()}>Simpan</button>
        </>
      }
    >
      <form
        id="form-deal"
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!d.brand.trim()) return;
          onSave({ ...d, id: uid(), billTo: { ...d.billTo, name: d.billTo.name || d.brand } });
          setD(blank());
          onClose();
        }}
      >
        <div className="grid grid-cols-2 gap-2">
          <Field label="Brand"><input id="deal-brand" className={inputCls} value={d.brand} onChange={(e) => setD({ ...d, brand: e.target.value })} placeholder="mis. GlowLab" /></Field>
          <Field label="Tanggal posting"><input id="deal-tgl" type="date" className={inputCls} value={d.postDate} onChange={(e) => setD({ ...d, postDate: e.target.value })} /></Field>
        </div>
        <div>
          <p className="mb-1 text-[12px] font-medium text-ink-2">SOW</p>
          {d.items.map((it, i) => (
            <div key={i} className="mb-1.5 grid grid-cols-[1fr_52px_112px_auto] gap-1.5">
              <input aria-label="Deskripsi" className={inputCls} value={it.desc} onChange={(e) => setD({ ...d, items: d.items.map((x, k) => (k === i ? { ...x, desc: e.target.value } : x)) })} />
              <input aria-label="Qty" className={`${inputCls} text-right`} inputMode="numeric" value={it.qty} onChange={(e) => setD({ ...d, items: d.items.map((x, k) => (k === i ? { ...x, qty: Number(e.target.value.replace(/\D/g, "")) || 0 } : x)) })} />
              <input aria-label="Harga" className={`${inputCls} tnum text-right`} inputMode="numeric" value={num(it.price)} onChange={(e) => setD({ ...d, items: d.items.map((x, k) => (k === i ? { ...x, price: Number(e.target.value.replace(/\D/g, "")) || 0 } : x)) })} />
              <button type="button" disabled={d.items.length === 1} onClick={() => setD((x) => ({ ...x, items: x.items.filter((_, k) => k !== i) }))} className="rounded-lg px-1.5 text-ink-2 hover:bg-hl-soft disabled:opacity-30" aria-label={`Hapus baris SOW ${it.desc}`} title="Hapus baris">✕</button>
            </div>
          ))}
          <button type="button" onClick={() => setD({ ...d, items: [...d.items, { desc: "IG Story", qty: 1, price: 150_000 }] })} className="text-[13px] font-semibold text-link">+ Baris SOW</button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Nama perusahaan (bill to)"><input id="deal-pt" className={inputCls} value={d.billTo.name} onChange={(e) => setD({ ...d, billTo: { ...d.billTo, name: e.target.value } })} /></Field>
          <Field label="PIC"><input id="deal-pic" className={inputCls} value={d.billTo.pic} onChange={(e) => setD({ ...d, billTo: { ...d.billTo, pic: e.target.value } })} /></Field>
        </div>
        <p className="text-[12.5px] text-ink-2">Baris SOW otomatis jadi item invoice.</p>
      </form>
    </Modal>
  );
}

export function CuanView() {
  const [tab, setTab] = useState<Tab>("deal");
  const { demo } = useAuth();
  const [deals, setDeals] = useLocal<Deal[]>("deals", demo ? DEALS : []);
  const [invs, setInvs] = useLocal<Invoice[]>("invoices", demo ? INV_AWAL : []);
  const [p, setP] = useLocal<Penagih>("penagih", demo ? DEFAULT_PENAGIH : EMPTY_PENAGIH);
  // tugas endorse yang terhubung ke kerja sama (alur di menu Tugas)
  const [konten, setKonten] = useLocal<Konten[]>("konten", demo ? KONTEN : []);
  const { ds } = useData();
  const tugasOf = (d: Deal) => konten.find((k) => k.dealId === d.id);
  const [edit, setEdit] = useState<Invoice | null>(null);
  const [newDeal, setNewDeal] = useState(false);
  const [filter, setFilter] = useState<"Semua" | Invoice["status"]>("Semua");
  const arsip = invs.filter((v) => filter === "Semua" || v.status === filter);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2200);
  };

  const month = deals.filter((d) => d.bayar === "Lunas" && d.paidDate?.startsWith(TODAY.slice(0, 7))).reduce((a, d) => a + subtotal(d.items), 0);
  const unpaid = deals.filter((d) => d.bayar !== "Lunas").reduce((a, d) => a + subtotal(d.items), 0);
  const telat = deals.filter((d) => d.bayar === "Telat").length;
  const income = incomeByMonth(deals);
  const imax = Math.max(...income.map((i) => i.value), 1);

  const buatInvoice = (d: Deal) => {
    const existing = invs.find((v) => v.dealId === d.id);
    if (existing) return setEdit(existing);
    const n = invs.length + 1;
    setEdit({ id: uid(), no: `${invPrefix()}${String(n).padStart(3, "0")}`, dealId: d.id, date: TODAY, dueDays: 14, items: d.items, billTo: d.billTo, pajak: "pph21", grossUp: false, view: "rinci", status: "Draft" });
  };
  const simpan = (v: Invoice) => {
    setInvs((l) => (l.some((x) => x.id === v.id) ? l.map((x) => (x.id === v.id ? v : x)) : [v, ...l]));
    const ubahDeal = (d: Deal): Deal => ({ ...d, bayar: v.status === "Lunas" ? "Lunas" : v.status === "Terkirim" ? "Ditagih" : v.status === "Telat" ? "Telat" : d.bayar, paidDate: v.paidDate ?? d.paidDate });
    setDeals((l) => l.map((d) => (d.id !== v.dealId ? d : ubahDeal(d))));
    const dl = deals.find((d) => d.id === v.dealId);
    if (dl) setKonten((l) => dariCuan(l, ubahDeal(dl)));
    setEdit(null);
    flash(v.status === "Lunas" ? "Lunas. Kwitansi dibuat." : v.status === "Terkirim" ? "Invoice ditandai terkirim dan dikunci." : "Draft tersimpan");
  };
  const ubahKonten = (id: string, k: StatusKonten) => setDeals((l) => l.map((d) => (d.id === id ? { ...d, konten: k } : d)));
  const buatTugas = (d: Deal) => {
    setKonten((l) => (l.some((k) => k.dealId === d.id) ? l : [...l, tugasDariDeal(d, uid())]));
    flash("Tugas endorse dibuat di menu Tugas");
  };
  // dari menu Tugas: /cuan?deal=ID langsung membuka invoice kerja sama itu
  const dariTugas = useRef(false);
  useEffect(() => {
    if (dariTugas.current || !deals.length) return;
    const id = new URLSearchParams(window.location.search).get("deal");
    const d = id ? deals.find((x) => x.id === id) : undefined;
    if (d) {
      dariTugas.current = true;
      buatInvoice(d);
    }
  }, [deals]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <PageHeader title="Cuan" sub="Kerja sama yang sudah deal, invoice dengan pajak dan tanda tangan, dan rate card. Khusus untuk kreator.">
        {tab === "deal" && <button className={btnCls} onClick={() => setNewDeal(true)}>+ Kerja sama</button>}
      </PageHeader>
      <div className="scroll-x -mx-4 mb-4 px-4 sm:mx-0 sm:px-0">
        <Segmented<Tab> label="Bagian Cuan" value={tab} onChange={setTab} options={[{ value: "deal", label: "Kerja sama" }, { value: "invoice", label: `Invoice (${invs.length})` }, { value: "rate", label: "Rate card" }, { value: "penagih", label: "Data penagih" }]} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
          {tab === "deal" && (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  { l: "Masuk bulan ini", v: month, f: (n: number) => rupiah(n) },
                  { l: "Belum dibayar", v: unpaid, f: (n: number) => rupiah(n) },
                  { l: "Invoice telat", v: telat, f: (n: number) => `${Math.round(n)}` },
                  { l: "Deal berjalan", v: deals.filter((d) => d.konten !== "Posted").length, f: (n: number) => `${Math.round(n)}` },
                ].map((k) => (
                  <Card key={k.l} className="!p-4">
                    <p className="text-[12.5px] text-ink-2">{k.l}</p>
                    <CountUp value={k.v} format={k.f} className="mt-1 block text-[20px] font-bold sm:text-[22px]" />
                  </Card>
                ))}
              </div>
              <div className="mt-3 grid gap-3 lg:grid-cols-12">
                <Card className="lg:col-span-4">
                  <CardHead title="Pemasukan per bulan" sub="Dari kerja sama yang sudah lunas" />
                  <div className="flex h-44 items-end gap-3" role="img" aria-label="Pemasukan per bulan">
                    {income.map((m, i) => (
                      <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                        <span className="tnum text-[11px] font-semibold">{m.value ? compact(m.value) : "–"}</span>
                        <motion.span className="w-full rounded-t-[6px]" style={{ background: i === income.length - 1 ? "var(--d-blue)" : "var(--d-soft)" }} initial={{ height: 0 }} animate={{ height: `${(m.value / imax) * 80}%` }} transition={{ type: "spring", stiffness: 120, damping: 16, delay: i * 0.08 }} />
                        <span className="text-[11px] text-ink-2">{m.label}</span>
                      </div>
                    ))}
                  </div>
                  <Insight>Rata-rata {rupiah(income.reduce((a, m) => a + m.value, 0) / income.length)} per bulan. Belum dibayar {rupiah(unpaid)}.</Insight>
                  {(() => {
                    const tunggu = deals.filter((d) => d.bayar !== "Lunas").sort((a, b) => Number(b.bayar === "Telat") - Number(a.bayar === "Telat") || a.postDate.localeCompare(b.postDate));
                    const brand = Object.entries(deals.filter((d) => d.bayar === "Lunas").reduce<Record<string, number>>((m, d) => ({ ...m, [d.brand]: (m[d.brand] ?? 0) + subtotal(d.items) }), {})).sort((a, b) => b[1] - a[1]).slice(0, 3);
                    const bmax = brand[0]?.[1] ?? 1;
                    return (
                      <>
                        {tunggu.length > 0 && (
                          <div className="mt-4">
                            <p className="mb-2 text-[12.5px] font-semibold">Uang yang akan masuk</p>
                            <ul className="space-y-1.5">
                              {tunggu.slice(0, 4).map((d) => (
                                <li key={d.id} className={`flex items-center gap-2 rounded-xl px-3 py-2 ${d.bayar === "Telat" ? "bg-[color-mix(in_oklab,#e5484d_10%,var(--card))]" : "bg-hl-soft"}`}>
                                  <span className={`h-2 w-2 shrink-0 rounded-full ${d.bayar === "Telat" ? "bg-[#e5484d]" : "bg-[var(--c3)]"}`} />
                                  <span className="min-w-0 flex-1 truncate text-[12.5px]">{d.brand}</span>
                                  <span className="tnum text-[12.5px] font-semibold">{compact(subtotal(d.items))}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {brand.length > 0 && (
                          <div className="mt-4">
                            <p className="mb-2 text-[12.5px] font-semibold">Brand penyumbang terbesar</p>
                            <ul className="space-y-2">
                              {brand.map(([b, v], i) => (
                                <li key={b}>
                                  <div className="flex justify-between text-[12px]"><span>{b}</span><span className="tnum font-semibold">{compact(v)}</span></div>
                                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-hl-soft">
                                    <motion.div className="h-full rounded-full bg-[var(--d-blue)]" initial={{ width: 0 }} animate={{ width: `${(v / bmax) * 100}%` }} transition={{ duration: 0.6, delay: i * 0.1 }} />
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </Card>
                <Card className="!p-0 lg:col-span-8">
                  <div className="p-4 pb-2 sm:p-5 sm:pb-2">
                    <CardHead title={`${deals.length} kerja sama`} sub={deals.length ? "Progres konten mengikuti menu Tugas" : "Belum ada. Klik + Kerja sama untuk menambah deal pertamamu."} />
                  </div>
                  <ul className="border-t border-line">
                    <AnimatePresence initial={false}>
                      {[...deals].sort((a, b) => b.postDate.localeCompare(a.postDate)).map((d) => {
                        const ada = invs.some((v) => v.dealId === d.id);
                        const t = tugasOf(d);
                        const post = t ? postDariLink(ds.posts, t.link) : undefined;
                        return (
                          <motion.li layout key={d.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b border-line/70 px-4 py-3 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_104px_118px_106px] sm:px-5">
                            <div className="min-w-0">
                              <p className="truncate text-[14px] font-semibold">{d.brand}</p>
                              <p className="truncate text-[12px] text-ink-2">
                                {d.items.map((i) => `${i.desc} ×${i.qty}`).join(", ")} · posting {tgl(d.postDate).replace(` ${TODAY.slice(0, 4)}`, "")}
                                {post && <> · <b className="text-ink">{compact(post.views)}</b> views</>}
                              </p>
                            </div>
                            <div className="text-right sm:order-3">
                              <p className="tnum text-[13.5px] font-bold">{rupiah(subtotal(d.items))}</p>
                              <BayarPill s={d.bayar} />
                            </div>
                            {t ? (
                              <Link href="/tugas" className="block w-fit min-w-0 rounded-lg border border-line px-2 py-1 text-[11.5px] leading-tight hover:bg-hl-soft sm:order-2 sm:w-full" title="Buka di menu Tugas">
                                <span className="block truncate font-semibold">{beres(t) ? "Beres" : t.menunggu ? "Followup brand" : langkahOf(t)?.nama}</span>
                                <span className="block truncate text-ink-2">{beres(t) ? "semua langkah selesai" : t.menunggu ? langkahOf(t)?.tunggu?.replace(/^Tunggu /, "") : "di Tugas"}</span>
                              </Link>
                            ) : (
                              <div className="flex w-fit items-center gap-1 sm:order-2 sm:w-full sm:flex-col sm:items-stretch">
                                <select aria-label={`Status konten ${d.brand}`} value={d.konten} onChange={(e) => ubahKonten(d.id, e.target.value as StatusKonten)} className="rounded-lg border border-line bg-card px-2 py-1 text-[12px]">
                                  {(["Deal", "Draft", "Revisi", "Approved", "Posted"] as const).map((s) => (
                                    <option key={s}>{s}</option>
                                  ))}
                                </select>
                                {d.konten !== "Posted" && <button type="button" onClick={() => buatTugas(d)} className="whitespace-nowrap text-[11.5px] font-semibold text-link">+ Tugas</button>}
                              </div>
                            )}
                            <button onClick={() => buatInvoice(d)} className={`justify-self-end whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12px] font-semibold sm:order-4 sm:w-full ${ada ? "border border-line hover:bg-hl-soft" : "bg-[var(--btn)] text-[var(--on-btn)]"}`}>
                              {ada ? "Lihat invoice" : "+ Invoice"}
                            </button>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                </Card>
              </div>
            </>
          )}

          {tab === "invoice" && (
            <Card className="!p-0">
              <div className="flex flex-wrap items-center justify-between gap-2 p-4 pb-2 sm:p-5 sm:pb-2">
                <CardHead title="Arsip invoice" sub="Invoice yang sudah terkirim terkunci; kwitansi dibuat saat lunas" />
                <Segmented size="sm" label="Filter status" value={filter} onChange={setFilter} options={(["Semua", "Draft", "Terkirim", "Telat", "Lunas"] as const).map((s) => ({ value: s, label: s }))} />
              </div>
              <div className="max-h-[70vh] overflow-auto">
                <table className="tbl min-w-[720px]">
                  <thead>
                    <tr>
                      {["No", "Bill to", "Tanggal", "Jatuh tempo", "Total net", "Status", ""].map((h, i) => (
                        <th key={i} className={h === "Total net" ? "num" : ""}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {arsip.map((v) => {
                      const due = addDays(v.date, v.dueDays);
                      const sisa = selisihHari(TODAY, due);
                      return (
                        <motion.tr layout key={v.id} onClick={() => setEdit(v)} className="cursor-pointer">
                          <td className="whitespace-nowrap font-semibold">{v.no}</td>
                          <td>
                            <p className="font-medium">{v.billTo.name}</p>
                            {v.billTo.pic && <p className="text-[11px] text-ink-2">{v.billTo.pic}</p>}
                          </td>
                          <td className="whitespace-nowrap text-ink-2">{tgl(v.date)}</td>
                          <td className="whitespace-nowrap">
                            {tgl(due)}
                            {v.status !== "Lunas" && v.status !== "Draft" && <p className="text-[11px] font-semibold" style={{ color: sisa < 0 ? "#e5484d" : sisa <= 3 ? "#f76b15" : "var(--ink-2)" }}>{sisa < 0 ? `telat ${-sisa} hari` : sisa === 0 ? "hari ini" : `${sisa} hari lagi`}</p>}
                          </td>
                          <td className="num font-semibold">{rupiah(hitung(v).net)}</td>
                          <td><BayarPill s={v.status} /></td>
                          <td className="text-right">
                            <span className="rounded-lg px-2 py-1 text-[12px] font-semibold text-link">{v.status === "Lunas" ? "Kwitansi" : "Buka"} ›</span>
                          </td>
                        </motion.tr>
                      );
                    })}
                    {!arsip.length && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-ink-2">Tidak ada invoice {filter === "Semua" ? "" : `berstatus ${filter}`}</td>
                      </tr>
                    )}
                  </tbody>
                  {arsip.length > 1 && (
                    <tfoot>
                      <tr>
                        <td colSpan={4}>{arsip.length} invoice</td>
                        <td className="num">{rupiah(arsip.reduce((a, v) => a + hitung(v).net, 0))}</td>
                        <td colSpan={2} />
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
              <p className="p-4 text-[12px] text-ink-2 sm:px-5">Buat invoice baru dari tab Kerja sama → Buat invoice.</p>
            </Card>
          )}

          {tab === "rate" && <RateCardTab p={p} />}
          {tab === "penagih" && <PenagihTab p={p} setP={setP} />}
        </motion.div>
      </AnimatePresence>

      {edit && <InvoiceEditor inv={edit} p={p} onSave={simpan} onClose={() => setEdit(null)} />}
      <DealBaru
        open={newDeal}
        onClose={() => setNewDeal(false)}
        onSave={(d) => {
          setDeals((l) => [d, ...l]);
          setKonten((l) => [...l, tugasDariDeal(d, uid())]);
          flash("Kerja sama tersimpan. Tugasnya ada di menu Tugas.");
        }}
      />
      <Toast text={toast} />
    </>
  );
}
