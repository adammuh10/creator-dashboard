"use client";

import { UangInput } from "../ui/UangInput";
import { TanggalInput } from "../ui/Tanggal";
import { uangAngka, uangSingkat } from "@/lib/uang";
import { MenuBaris } from "../ui/MenuBaris";
import { Icon } from "../ui/Icon";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { CountUp } from "../ui/CountUp";
import { Insight } from "../ui/Insight";
import { StatusPill } from "../ui/Tabel";
import { Field, Modal, Pill, Toast, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { GAYA, GayaWarnaPicker, useGayaDok, WARNA } from "../ui/Gaya";
import { PageHeader } from "./PageHeader";
import { Paper, PenagihTab, RateCardTab, useRateCard } from "./CuanParts";
import {
  addDays,
  arusMasuk,
  DEALS,
  DEFAULT_PENAGIH,
  dpMasuk,
  dpNominal,
  INVOICES,
  hitung,
  incomeByMonth,
  isBarter,
  PAJAK,
  persenDP,
  rapikanDeal,
  selaraskanSow,
  sisaBayar,
  sowLengkap,
  subtotal,
  sudahMasuk,
  tgl,
  TODAY,
  invPrefix,
  type Deal,
  type Invoice,
  type Item,
  type Pajak,
  type Penagih,
  type WaktuDP,
  rekeningPenagih,
} from "@/lib/cuan";
import { compact, num, rupiah } from "@/lib/format";
import { uid, useLocal } from "@/lib/store";
import { cetak } from "@/lib/cetak";
import { isoRel } from "@/lib/hari";
import { PROFILE } from "@/lib/demo";
import { useAuth } from "@/lib/auth";
import { useData } from "@/lib/data-context";
import { dealIkutTugas, dueOf, KONTEN, postDariLink, tautkanOtomatis, terapkanDeal, tugasDariDeal, WARNA_SELESAI, type Konten } from "@/lib/tugas";
import {
  BUNGKUS_TABEL,
  Kepala,
  KepalaAksi,
  KET_BAYAR,
  KET_FEE,
  KET_TGL_BAYAR,
  kosongSel,
  latarPadat,
  nilaiBayar,
  nilaiFee,
  nilaiTglBayar,
  Pill as Label,
  posisiStatus,
  sel_td,
  SelBayar,
  SelStatusKonten,
  SelTglBayar,
  SelTglPost,
  td_aksi,
  warnaAkun,
  ZEBRA,
} from "./TugasTabel";
import { tglN, UrutPilih, useUrut, type DefUrut } from "./Urutan";
import { Pas } from "../ui/Pas";

const EMPTY_PENAGIH: Penagih = { nama: "", hp: "", nik: "", npwp: "", bank: "", rek: "", atasNama: "", kota: "", ttd: null };

type Tab = "deal" | "invoice" | "rate" | "penagih";


const BayarPill = StatusPill;
const selisihHari = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/* ---------- Editor invoice ---------- */
function InvoiceEditor({ inv, p, onSave, onClose, onDelete }: { inv: Invoice; p: Penagih; onSave: (i: Invoice) => void; onClose: () => void; onDelete?: (i: Invoice) => void }) {
  const [d, setD] = useState<Invoice>(inv);
  const t = useGayaDok("invoice", "minimalis");
  const h = hitung(d);
  const locked = d.status !== "Draft";
  const setItem = (i: number, patch: Partial<Item>) => setD((x) => ({ ...x, items: x.items.map((it, k) => (k === i ? { ...it, ...patch } : it)) }));
  return (
    <Modal
      open
      onClose={onClose}
      title={locked ? `${d.no} · ${d.status}` : d.tahap === "dp" ? "Buat invoice DP" : d.tahap === "pelunasan" ? "Buat invoice pelunasan" : "Buat invoice"}
      wide
      footer={
        <>
          {onDelete && (
            <button type="button" className="mr-1 rounded-lg px-2 py-2 text-[13px] font-semibold text-[#e5484d] hover:bg-hl-soft" onClick={() => onDelete(inv)}>Hapus</button>
          )}
          <button className={`${btnGhost} mr-auto`} onClick={() => cetak(`${d.status === "Lunas" ? "Kwitansi" : "Invoice"} ${d.no} ${d.billTo.name}`)}>Unduh PDF</button>
          {d.status === "Draft" && (
            <>
              <button className={btnGhost} onClick={() => onSave(d)}>Simpan draft</button>
              <button className={btnCls} onClick={() => onSave({ ...d, status: "Terkirim" })}><Icon name="save" className="h-4 w-4 shrink-0" />Tandai terkirim</button>
            </>
          )}
          {(d.status === "Terkirim" || d.status === "Telat") && (
            <button className={btnCls} onClick={() => onSave({ ...d, status: "Lunas", paidDate: TODAY })}><Icon name="save" className="h-4 w-4 shrink-0" />Tandai lunas + buat kwitansi</button>
          )}
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <fieldset disabled={locked} className="space-y-3 disabled:opacity-60">
          <div className="grid grid-cols-2 gap-2">
            <Field label="No invoice"><input id="inv-no" className={inputCls} value={d.no} onChange={(e) => setD({ ...d, no: e.target.value })} /></Field>
            <Field label="Tanggal"><TanggalInput id="inv-tgl" label="Tanggal invoice" value={d.date} bolehKosong={false} disabled={locked} onChange={(v) => v && setD({ ...d, date: v })} /></Field>
          </div>
          <Field label="Tanggal payment">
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
            {!locked && <p className="mb-1.5 text-[11.5px] text-ink-2">SOW dan harga di sini jadi isi kerja sama, termasuk Fee dan SOW di tabel To-do list.</p>}
            {d.items.map((it, i) => (
              <div key={i} className="mb-1.5 grid grid-cols-[1fr_52px_112px_auto] gap-1.5">
                <input aria-label="Deskripsi" className={inputCls} value={it.desc} onChange={(e) => setItem(i, { desc: e.target.value })} />
                <input aria-label="Qty" className={`${inputCls} text-right`} inputMode="numeric" value={it.qty} onChange={(e) => setItem(i, { qty: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
                <UangInput aria-label="Harga" value={it.price} onChange={(v) => setItem(i, { price: v })} />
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
                <span className="block text-[12px] text-ink-2">Naikkan tagihan supaya tetap terima {rupiah(h.target)}</span>
              </span>
              <input id="inv-grossup" type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={d.grossUp} onChange={(e) => setD({ ...d, grossUp: e.target.checked })} />
            </label>
          )}
          {rekeningPenagih(p).length > 1 && (
            <div>
              <p className="mb-1 text-[12px] font-medium text-ink-2">Transfer ke rekening</p>
              <Segmented
                label="Rekening tujuan"
                value={d.rekening ?? 0}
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
            {h.sebagian && <div className="flex justify-between text-ink-2"><span>Nilai kerja sama</span><span className="tnum">{rupiah(h.full)}</span></div>}
            {h.sebagian && d.tahap === "pelunasan" && <div className="flex justify-between text-ink-2"><span>Dikurangi DP</span><span className="tnum">−{rupiah(h.full - h.billed)}</span></div>}
            <div className="flex justify-between"><span>{!h.sebagian ? "Ditagih" : d.tahap === "dp" ? `Ditagih (DP ${d.porsi}%)` : "Ditagih (sisa pelunasan)"}</span><b className="tnum">{rupiah(h.billed)}</b></div>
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

/* ---------- SOW: dipilih dari rate card ---------- */
type Pilihan = { label: string; harga: number; grup: "Format" | "Add-on" | "Paket" };
function SowPilih({ items, setItems, tanpaHarga = false }: { items: Item[]; setItems: (f: (l: Item[]) => Item[]) => void; tanpaHarga?: boolean }) {
  const { rows, addon, paket, paketHarga } = useRateCard();
  const pilihan: Pilihan[] = [
    ...rows.filter((r) => r.label.trim()).map((r) => ({ label: r.label, harga: r.harga, grup: "Format" as const })),
    ...addon.filter((r) => r.label.trim()).map((r) => ({ label: r.label, harga: r.harga, grup: "Add-on" as const })),
    ...paket.filter((p) => p.nama.trim()).map((p) => ({ label: p.nama, harga: paketHarga(p).harga, grup: "Paket" as const })),
  ];
  const [sendiri, setSendiri] = useState<boolean[]>([]);
  const [fokusBaru, setFokusBaru] = useState(false);
  const tambah = (it: Item, bebas = false) => {
    const ada = bebas ? -1 : items.findIndex((x) => x.desc === it.desc);
    if (ada >= 0) return setItems((l) => l.map((x, k) => (k === ada ? { ...x, qty: x.qty + 1 } : x)));
    setItems((l) => [...l, it]);
    setSendiri((b) => [...Array.from({ length: items.length }, (_, k) => b[k] ?? false), bebas]);
    setFokusBaru(bebas);
  };
  const ubah = (i: number, patch: Partial<Item>) => setItems((l) => l.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const hapus = (i: number) => {
    setItems((l) => l.filter((_, k) => k !== i));
    setSendiri((b) => b.filter((_, k) => k !== i));
  };
  return (
    <div
      onKeyDown={(e) => {
        // Enter di baris SOW = tambah baris SOW baru, bukan simpan form
        if (e.key !== "Enter" || (e.target as HTMLElement).tagName !== "INPUT") return;
        e.preventDefault();
        if (!items.some((x) => !x.desc.trim())) tambah({ desc: "", qty: 1, price: 0 }, true);
      }}
    >
      <p className="mb-1 text-[12px] font-medium text-ink-2">SOW: pilih dari rate card</p>
      {pilihan.length === 0 ? (
        <p className="rounded-xl bg-hl-soft px-3 py-2 text-[12.5px] text-ink-2">Rate card-mu masih kosong. Isi harga per format di tab Rate card supaya bisa dipilih di sini, atau tulis SOW sendiri.</p>
      ) : (
        <div className="space-y-1.5">
          {(["Format", "Add-on", "Paket"] as const).map((g) => {
            const l = pilihan.filter((p) => p.grup === g);
            if (!l.length) return null;
            return (
              <div key={g} className="flex flex-wrap items-center gap-1.5">
                <span className="w-[54px] shrink-0 text-[11.5px] text-ink-2">{g}</span>
                {l.map((p) => {
                  const n = items.find((x) => x.desc === p.label)?.qty ?? 0;
                  return (
                    <button
                      key={g + p.label}
                      type="button"
                      onClick={() => tambah({ desc: p.label, qty: 1, price: p.harga })}
                      aria-label={`Tambah ${p.label}`}
                      className={`rounded-full border px-2.5 py-1 text-[12.5px] transition-colors ${n ? "border-[var(--accent)] bg-hl-soft font-semibold" : "border-line hover:bg-hl-soft"}`}
                    >
                      {p.label} {!tanpaHarga && <span className="tnum text-ink-2">{p.harga ? uangSingkat(p.harga) : "harga kosong"}</span>}
                      {n > 0 && <span className="ml-1 tnum">×{n}</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
      {items.length > 0 && (
        <ul className="mt-2.5 divide-y divide-line rounded-xl border border-line">
          {items.map((it, i) => (
            <li key={i} className={`grid grid-cols-[auto_1fr_auto] items-center gap-1.5 px-2.5 py-1.5 ${tanpaHarga ? "sm:grid-cols-[1fr_auto_auto]" : "sm:grid-cols-[1fr_auto_112px_auto]"}`}>
              {sendiri[i] ? (
                <input aria-label="Nama SOW" autoFocus={fokusBaru && i === items.length - 1} className={`${inputCls} col-span-3 sm:col-span-1`} value={it.desc} placeholder="mis. Live 1 jam" onChange={(e) => ubah(i, { desc: e.target.value })} />
              ) : (
                <span className="col-span-3 truncate text-[13.5px] font-medium sm:col-span-1">{it.desc}</span>
              )}
              <span className="flex items-center rounded-lg border border-line">
                <button type="button" onClick={() => (it.qty <= 1 ? hapus(i) : ubah(i, { qty: it.qty - 1 }))} className="px-2 py-1 text-ink-2 hover:text-ink" aria-label={`Kurangi ${it.desc}`}>−</button>
                <span className="tnum w-5 text-center text-[13px]">{it.qty}</span>
                <button type="button" onClick={() => ubah(i, { qty: it.qty + 1 })} className="px-2 py-1 text-ink-2 hover:text-ink" aria-label={`Tambah ${it.desc}`}>+</button>
              </span>
              {tanpaHarga ? <span className="sm:hidden" /> : <UangInput aria-label={`Harga ${it.desc}`} value={it.price} onChange={(v) => ubah(i, { price: v })} />}
              <button type="button" onClick={() => hapus(i)} className="rounded-lg px-1.5 text-ink-2 hover:bg-hl-soft" aria-label={`Hapus ${it.desc}`} title="Hapus">✕</button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => tambah({ desc: "", qty: 1, price: 0 }, true)} className="text-[13px] font-semibold text-link">+ SOW lain (tulis sendiri)</button>
        {items.length > 0 && <span className="text-[12px] text-ink-2">{tanpaHarga ? "Barter: cukup catat konten yang dibuat, tanpa harga." : "Harga bisa diubah untuk deal ini saja. Semua baris jadi item invoice."}</span>}
      </div>
    </div>
  );
}

/* ---------- Kerja sama baru / ubah: jenis (fee atau barter), syarat DP ---------- */
const PILIH_DP: { v: WaktuDP | ""; l: string }[] = [
  { v: "", l: "Tanpa DP" },
  { v: "awal", l: "DP di awal, sebelum mulai storyline" },
  { v: "storyline", l: "DP setelah storyline disetujui, sebelum produksi" },
];
function DealForm({ open, awal, kunciSow, onClose, onSave }: { open: boolean; awal?: Deal; kunciSow?: boolean; onClose: () => void; onSave: (d: Deal) => void }) {
  const { demo } = useAuth();
  const { syarat } = useRateCard();
  const blank = (): Deal => ({ id: "", brand: "", akun: demo ? PROFILE.handle : "", items: [], postDate: "", konten: "Deal", bayar: "Belum", billTo: { name: "", address: "", pic: "", email: "" } });
  const [d, setD] = useState<Deal>(blank);
  useEffect(() => {
    if (open) setD(awal ?? blank());
  }, [open, awal]); // eslint-disable-line react-hooks/exhaustive-deps
  const barter = isBarter(d);
  const syaratDp = syarat.find((x) => /\bDP\b/i.test(x));
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={awal ? `Ubah kerja sama ${awal.brand}` : "Kerja sama baru"}
      footer={
        <>
          <span className="mr-auto text-[12.5px] text-ink-2">
            {barter ? (
              <>Barter{d.nilaiBarang ? <> senilai <b className="text-ink">{rupiah(d.nilaiBarang)}</b></> : ""}</>
            ) : (
              <>Fee <b className="text-ink">{rupiah(subtotal(d.items))}</b>{d.dp ? <> · DP <b className="text-ink">{rupiah(dpNominal(d))}</b></> : null}</>
            )}
          </span>
          <button className={btnCls} type="submit" form="form-deal" disabled={!d.brand.trim()}><Icon name="save" className="h-4 w-4 shrink-0" />Simpan</button>
        </>
      }
    >
      <form
        id="form-deal"
        className="space-y-3"
        // Enter saat mengisi tidak langsung menyimpan; simpan lewat tombol Simpan
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT" && e.preventDefault()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!d.brand.trim()) return;
          onSave(rapikanDeal({ ...d, id: d.id || uid(), billTo: { ...d.billTo, name: d.billTo.name || d.brand } }));
          onClose();
        }}
      >
        <div className="grid grid-cols-2 gap-2">
          <Field label="Brand"><input id="deal-brand" className={inputCls} value={d.brand} onChange={(e) => setD({ ...d, brand: e.target.value })} placeholder="mis. GlowLab" /></Field>
          <Field label="Tanggal posting (opsional)"><TanggalInput id="deal-tgl" label="Tanggal posting" value={d.postDate || undefined} kosong="Isi saat mau posting" onChange={(v) => setD({ ...d, postDate: v ?? "" })} /></Field>
        </div>
        <div>
          <p className="mb-1 text-[12px] font-medium text-ink-2">Dibayar dengan</p>
          <Segmented<"bayar" | "barter">
            label="Jenis kerja sama"
            value={barter ? "barter" : "bayar"}
            onChange={(v) => setD({ ...d, jenis: v === "barter" ? "barter" : undefined })}
            options={[{ value: "bayar", label: "Fee (uang)" }, { value: "barter", label: "Barter (barang)" }]}
          />
          <p className="mt-1 text-[12px] text-ink-2">{barter ? "Kamu dapat barang, brand dapat promosi. Tugasnya menunggu barang datang dulu sebelum take konten." : "Brand membayar fee, bisa dengan DP dulu."}</p>
        </div>
        {barter && (
          <div className="grid grid-cols-2 gap-2">
            <Field label="Barang yang diterima"><input id="deal-barang" className={inputCls} value={d.barang ?? ""} onChange={(e) => setD({ ...d, barang: e.target.value || undefined })} placeholder="mis. 2 botol serum" /></Field>
            <Field label="Perkiraan nilai barang"><UangInput aria-label="Perkiraan nilai barang" value={d.nilaiBarang ?? 0} onChange={(v) => setD({ ...d, nilaiBarang: v || undefined })} /></Field>
          </div>
        )}
        {kunciSow && !barter ? (
          // sudah ada invoice: SOW dan harga diubah di invoice, di sini hanya ditampilkan
          <div>
            <p className="mb-1 text-[12px] font-medium text-ink-2">SOW</p>
            <ul className="divide-y divide-line rounded-xl border border-line">
              {d.items.map((it, i) => (
                <li key={i} className="flex justify-between gap-3 px-3 py-2 text-[13.5px]">
                  <span className="min-w-0 [overflow-wrap:anywhere]">{it.desc} ×{it.qty}</span>
                  <span className="tnum shrink-0">{rupiah(it.qty * it.price)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-[12px] text-ink-2">Sudah ada invoice, jadi SOW dan harga mengikuti invoice. Ubahnya di invoice selama masih draft.</p>
          </div>
        ) : (
          <SowPilih items={d.items} tanpaHarga={barter} setItems={(f) => setD((x) => ({ ...x, items: f(x.items) }))} />
        )}
        {!barter && (
          <div>
            <div className="grid grid-cols-[1fr_92px] gap-2">
              <Field label="Syarat DP">
                <select id="deal-dp" className={inputCls} value={d.dp ?? ""} onChange={(e) => setD({ ...d, dp: (e.target.value || undefined) as WaktuDP | undefined, dpPersen: d.dpPersen ?? (Number(syaratDp?.match(/(\d{1,2})\s*%/)?.[1]) || 50) })}>
                  {PILIH_DP.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
                </select>
              </Field>
              <Field label="DP (%)">
                <input id="deal-dp-persen" className={`${inputCls} tnum text-right`} inputMode="numeric" disabled={!d.dp} value={d.dp ? d.dpPersen ?? 50 : ""} placeholder="–" onChange={(e) => setD({ ...d, dpPersen: Math.min(99, Number(e.target.value.replace(/\D/g, "")) || 0) })} />
              </Field>
            </div>
            <p className="mt-1 text-[12px] text-ink-2">
              {d.dp ? `DP ${persenDP(d)}% = ${rupiah(dpNominal(d))}. Tugasnya menunggu DP masuk ${d.dp === "awal" ? "sebelum mulai storyline" : "setelah storyline disetujui, sebelum take konten"}.` : syaratDp ? `Rate card-mu: "${syaratDp}"` : "Pilih kalau kamu minta DP sebelum mulai mengerjakan."}
            </p>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Field label="Nama perusahaan (bill to)"><input id="deal-pt" className={inputCls} value={d.billTo.name} onChange={(e) => setD({ ...d, billTo: { ...d.billTo, name: e.target.value } })} /></Field>
          <Field label="PIC"><input id="deal-pic" className={inputCls} value={d.billTo.pic} onChange={(e) => setD({ ...d, billTo: { ...d.billTo, pic: e.target.value } })} /></Field>
        </div>
      </form>
    </Modal>
  );
}

export function CuanView() {
  const [tab, setTab] = useState<Tab>("deal");
  const { demo } = useAuth();
  const [deals, setDeals, siapDeal] = useLocal<Deal[]>("deals", demo ? DEALS : []);
  const [invs, setInvs, siapInv] = useLocal<Invoice[]>("invoices", demo ? INVOICES : []);
  // SOW dan fee kerja sama mengikuti invoice-nya (juga untuk invoice yang dulu diubah sebelum ini tersambung)
  useEffect(() => {
    if (!siapDeal || !siapInv) return;
    const baru = selaraskanSow(deals, invs);
    if (baru) setDeals(baru);
  }, [siapDeal, siapInv, deals, invs, setDeals]);
  const [p, setP] = useLocal<Penagih>("penagih", demo ? DEFAULT_PENAGIH : EMPTY_PENAGIH);
  // tugas endorse yang terhubung ke kerja sama (alur di menu To-do list)
  const [simpanan, setKonten] = useLocal<Konten[]>("konten", demo ? KONTEN : []);
  const { ds } = useData();
  const konten = useMemo(() => tautkanOtomatis(simpanan, ds.posts) ?? simpanan, [simpanan, ds]);
  const tugasOf = (d: Deal) => konten.find((k) => k.dealId === d.id);
  // tabel kerja sama: bawaan Prioritas seperti To-do list (paling dekat ke posting di atas); yang sudah selesai:
  // belum dibayar dulu, lunas paling bawah. Urutan dibekukan selama panel sel terbuka supaya baris tidak lompat.
  const [bekuDeal, setBekuDeal] = useState<string[] | null>(null);
  const defUrutDeal: DefUrut<Deal>[] = [
    {
      kunci: "prioritas",
      label: "Prioritas",
      ket: "Paling dekat ke posting di atas. Yang sudah selesai: belum dibayar dulu, Lunas paling bawah",
      naik: true,
      nilai: (d) => {
        const t = tugasOf(d);
        const p = t ? posisiStatus(t) : d.konten === "Posted" ? 99 : 60;
        return p === 99 ? [d.bayar === "Lunas" ? 100 : 99, -(tglN(d.postDate) ?? 0)] : [p, tglN(t ? dueOf(t) : d.postDate)];
      },
    },
    { kunci: "bayar", label: "Status bayar", ket: KET_BAYAR, naik: true, nilai: (d) => [nilaiBayar(d)] },
    { kunci: "tglbayar", label: "Tanggal bayar", ket: KET_TGL_BAYAR, naik: true, nilai: (d) => nilaiTglBayar(d, invs) },
    { kunci: "fee", label: "Fee terbesar", ket: KET_FEE, naik: false, nilai: (d) => [-nilaiFee(d)] },
    { kunci: "tglpost", label: "Tanggal posting", ket: "Paling awal dulu, yang belum diisi paling bawah", naik: true, nilai: (d) => [tglN(d.postDate)] },
    { kunci: "nama", label: "Brand A–Z", naik: true, nilai: (d) => [d.brand] },
    { kunci: "akun", label: "Akun", naik: true, diMenu: false, nilai: (d) => [d.akun || undefined] },
  ];
  const urutDealU = useUrut<Deal>(defUrutDeal);
  const urutDeal = urutDealU.sortir(deals);
  const dealTampil = bekuDeal ? [...urutDeal].sort((a, b) => (bekuDeal.indexOf(a.id) + 1 || 1e9) - (bekuDeal.indexOf(b.id) + 1 || 1e9)) : urutDeal;
  const onBukaDeal = (buka: boolean) => setBekuDeal(buka ? dealTampil.map((d) => d.id) : null);
  const [edit, setEdit] = useState<Invoice | null>(null);
  const [formDeal, setFormDeal] = useState<{ open: boolean; d?: Deal }>({ open: false });
  const [filter, setFilter] = useState<"Semua" | Invoice["status"]>("Semua");
  const arsip = invs.filter((v) => filter === "Semua" || v.status === filter);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2200);
  };

  // uang masuk dihitung per tanggal: DP di bulan DP masuk, sisanya di bulan lunas; barter bukan uang
  const month = deals.flatMap(arusMasuk).filter((x) => x.tgl.startsWith(TODAY.slice(0, 7))).reduce((a, x) => a + x.nilai, 0);
  const unpaid = deals.reduce((a, d) => a + sisaBayar(d), 0);
  const barter = deals.filter(isBarter);
  const telat = deals.filter((d) => d.bayar === "Telat").length;
  const income = incomeByMonth(deals);
  const imax = Math.max(...income.map((i) => i.value), 1);

  /** Kerja sama berubah: tugasnya ikut (syarat DP/barang, gerbang yang sudah terpenuhi dilewati). */
  const ubahDeal = (nd: Deal) => {
    const r = terapkanDeal(nd, simpanan);
    setDeals((l) => l.map((d) => (d.id === nd.id ? r.deal : d)));
    setKonten(r.list);
  };
  /** Ubah tugas dari tabel kerja sama; status kerja sama ikut (sama seperti di To-do list). */
  const ubahTugas = (k: Konten) => {
    const sebelum = simpanan.find((x) => x.id === k.id);
    setKonten((l) => l.map((x) => (x.id === k.id ? k : x)));
    if (k.dealId) setDeals((l) => l.map((d) => (d.id === k.dealId ? dealIkutTugas(d, k, sebelum) : d)));
  };
  /** Tanggal posting kerja sama dan tugasnya selalu sama. */
  const ubahTglDeal = (d: Deal, iso?: string) => {
    const v = iso ?? "";
    setDeals((l) => l.map((x) => (x.id === d.id ? { ...x, postDate: v } : x)));
    setKonten((l) => l.map((k) => (k.dealId === d.id ? { ...k, date: v } : k)));
  };
  /** Invoice berikutnya untuk kerja sama ini. Ber-DP: invoice DP dulu, lalu invoice pelunasan. */
  const invoiceBerikut = (d: Deal) => {
    const punya = invs.filter((v) => v.dealId === d.id);
    if (!d.dp || isBarter(d)) return { ada: punya[0], tahap: undefined };
    const ivDp = punya.find((v) => v.tahap === "dp");
    const ivSisa = punya.find((v) => v.tahap !== "dp");
    if (ivSisa) return { ada: ivSisa, tahap: "pelunasan" as const };
    if (ivDp && ivDp.status !== "Lunas" && !dpMasuk(d)) return { ada: ivDp, tahap: "dp" as const };
    return { ada: undefined, tahap: ivDp || dpMasuk(d) ? ("pelunasan" as const) : ("dp" as const) };
  };
  const buatInvoice = (d: Deal) => {
    if (isBarter(d)) return flash("Barter tidak pakai invoice. Ubah status barangnya di daftar kerja sama.");
    const { ada, tahap } = invoiceBerikut(d);
    if (ada) return setEdit(ada);
    const n = invs.length + 1;
    // invoice DP dan pelunasan tetap memuat SOW lengkap; yang ditagih sebagian
    const bagian: Partial<Invoice> = tahap === "dp" ? { tahap, porsi: persenDP(d) } : tahap === "pelunasan" ? { tahap, dpDibayar: d.dpJumlah ?? dpNominal(d) } : {};
    setEdit({ id: uid(), no: `${invPrefix()}${String(n).padStart(3, "0")}`, dealId: d.id, date: TODAY, dueDays: tahap === "dp" ? 7 : 14, items: d.items, billTo: d.billTo, pajak: "none", grossUp: false, view: "rinci", status: "Draft", ...bagian });
  };
  const simpan = (v: Invoice) => {
    setInvs((l) => (l.some((x) => x.id === v.id) ? l.map((x) => (x.id === v.id ? v : x)) : [v, ...l]));
    // status bayar kerja sama mengikuti invoice: invoice DP lunas = DP masuk, invoice pelunasan lunas = lunas
    const dariInvoice = (d0: Deal): Deal => {
      // SOW dan fee mengikuti invoice
      const d: Deal = sowLengkap(v) && !isBarter(d0) && v.items.length ? { ...d0, items: v.items } : d0;
      if (v.tahap === "dp") {
        if (v.status === "Lunas") return { ...d, bayar: d.bayar === "Lunas" ? "Lunas" : "DP", dpDate: v.paidDate ?? d.dpDate ?? TODAY, dpJumlah: d.dpJumlah ?? hitung(v).target };
        if (dpMasuk(d) || v.status === "Draft") return d;
        return { ...d, bayar: v.status === "Telat" ? "Telat" : "Ditagih" };
      }
      return { ...d, bayar: v.status === "Lunas" ? "Lunas" : v.status === "Terkirim" ? "Ditagih" : v.status === "Telat" ? "Telat" : d.bayar, paidDate: v.paidDate ?? d.paidDate };
    };
    const dl = deals.find((d) => d.id === v.dealId);
    if (dl) {
      const nd = dariInvoice(dl);
      ubahDeal(nd);
      // invoice terbit = kerja sama jalan: tugasnya langsung ada di To-do list
      if (v.status !== "Draft") setKonten((l) => (l.some((k) => k.dealId === nd.id) ? l : [...l, tugasDariDeal(nd, uid())]));
    }
    setEdit(null);
    flash(v.status === "Lunas" ? (v.tahap === "dp" ? "DP masuk. Kwitansi DP dibuat." : "Lunas. Kwitansi dibuat.") : v.status === "Terkirim" ? "Invoice ditandai terkirim dan dikunci." : "Draft tersimpan");
  };
  /** Hapus kerja sama yang salah catat, beserta tugas dan invoice-nya. */
  const hapusDeal = (d: Deal) => {
    const t = simpanan.some((k) => k.dealId === d.id);
    const v = invs.filter((x) => x.dealId === d.id);
    const ikut = [t && "tugasnya di To-do list", v.length && (v.some((x) => x.status === "Lunas") ? "invoice dan kwitansinya" : "invoice-nya")].filter(Boolean).join(" dan ");
    if (!confirm(`Hapus kerja sama ${d.brand}?${ikut ? ` ${ikut.charAt(0).toUpperCase()}${ikut.slice(1)} ikut terhapus.` : ""} Tidak bisa dibatalkan.`)) return;
    setDeals((l) => l.filter((x) => x.id !== d.id));
    setKonten((l) => l.filter((k) => k.dealId !== d.id));
    setInvs((l) => l.filter((x) => x.dealId !== d.id));
    flash(`Kerja sama ${d.brand} dihapus`);
  };
  /** Hapus invoice; kalau itu invoice terakhir kerja sama ini, tugasnya di To-do list ikut terhapus. Kerja samanya tetap ada. */
  const hapusInvoice = (v: Invoice) => {
    const tersimpan = invs.some((x) => x.id === v.id);
    const terakhir = tersimpan && !invs.some((x) => x.id !== v.id && x.dealId === v.dealId);
    const tugas = terakhir && simpanan.some((k) => k.dealId === v.dealId);
    if (tersimpan && !confirm(`Hapus ${v.status === "Lunas" ? "invoice dan kwitansi" : "invoice"} ${v.no}?${tugas ? " Tugasnya di To-do list ikut terhapus." : ""} Kerja samanya tetap ada di daftar.`)) return;
    setInvs((l) => l.filter((x) => x.id !== v.id));
    const dl = deals.find((d) => d.id === v.dealId);
    // status bayar mundur: hapus invoice DP = belum ditagih; hapus invoice pelunasan = kembali ke DP masuk
    if (tersimpan && dl)
      ubahDeal(v.tahap === "dp" ? (dl.bayar === "Lunas" ? dl : { ...dl, bayar: "Belum", dpDate: undefined, dpJumlah: undefined, paidDate: undefined }) : dl.dp && dl.dpDate ? { ...dl, bayar: "DP", paidDate: undefined } : { ...dl, bayar: "Belum", paidDate: undefined });
    // sesudah ubahDeal (yang ikut menulis daftar tugas), supaya tugasnya benar-benar terhapus
    if (tugas) setKonten((l) => l.filter((k) => k.dealId !== v.dealId));
    setEdit(null);
    if (tersimpan) flash(`Invoice ${v.no} dihapus${tugas ? ", tugasnya juga" : ""}`);
  };
  const buatTugas = (d: Deal) => {
    setKonten((l) => (l.some((k) => k.dealId === d.id) ? l : [...l, tugasDariDeal(d, uid())]));
    flash("Tugas endorse dibuat di menu To-do list");
  };
  // dari menu To-do list: /cuan?deal=ID langsung membuka invoice kerja sama itu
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
      <PageHeader title="Endorsement" sub="Kerja sama yang sudah deal, invoice dengan pajak dan tanda tangan, dan rate card. Khusus untuk kreator.">
        {tab === "deal" && <button className={btnCls} onClick={() => setFormDeal({ open: true })}><Icon name="plus" className="h-4 w-4 shrink-0" />Kerja sama</button>}
      </PageHeader>
      <div className="mb-4">
        <Segmented<Tab> label="Bagian Endorsement" value={tab} onChange={setTab} options={[{ value: "deal", label: "Kerja sama" }, { value: "invoice", label: `Invoice (${invs.length})` }, { value: "rate", label: "Rate card" }, { value: "penagih", label: "Data penagih" }]} />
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
                    <Pas className="mt-1 text-[20px] font-bold tnum sm:text-[22px]"><CountUp value={k.v} format={k.f} /></Pas>
                  </Card>
                ))}
              </div>
              {/* laptop: tiga kartu ringkasan di kiri, tabel kerja sama di kanan; HP: tabel dulu, kartu di bawahnya */}
              <div className="mt-3 grid gap-3 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start xl:grid-cols-[320px_minmax(0,1fr)]">
              <div className="order-2 flex min-w-0 flex-col gap-3 lg:order-1">
              {(() => {
                const tunggu = deals.filter((d) => sisaBayar(d) > 0).sort((a, b) => Number(b.bayar === "Telat") - Number(a.bayar === "Telat") || (a.postDate || "9999").localeCompare(b.postDate || "9999"));
                const totalTunggu = tunggu.reduce((a, d) => a + sisaBayar(d), 0);
                // brand terbesar = uang yang SUDAH dibayar brand (lunas + DP masuk), semua kerja sama, barter tidak dihitung
                const perBrand = deals.filter((d) => sudahMasuk(d) > 0).reduce<Record<string, { n: number; k: number }>>((m, d) => ({ ...m, [d.brand]: { n: (m[d.brand]?.n ?? 0) + sudahMasuk(d), k: (m[d.brand]?.k ?? 0) + 1 } }), {});
                const brand = Object.entries(perBrand).sort((a, b) => b[1].n - a[1].n).slice(0, 5);
                const bmax = brand[0]?.[1].n ?? 1;
                return (
                  <>
                    <Card>
                      <CardHead title="Pemasukan per bulan" sub="Uang yang sudah masuk, termasuk DP" />
                      <div className="flex h-40 items-end gap-3" role="img" aria-label="Pemasukan per bulan">
                        {income.map((m, i) => (
                          <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                            <span className="tnum text-[12px] font-semibold">{m.value ? uangSingkat(m.value) : "–"}</span>
                            <motion.span className="w-full rounded-t-[6px]" style={{ background: i === income.length - 1 ? "var(--d-blue)" : "var(--d-soft)" }} initial={{ height: 0 }} animate={{ height: `${(m.value / imax) * 80}%` }} transition={{ type: "spring", stiffness: 120, damping: 16, delay: i * 0.08 }} />
                            <span className="text-[12px] text-ink-2">{m.label}</span>
                          </div>
                        ))}
                      </div>
                      <Insight>
                        Rata-rata {rupiah(income.reduce((a, m) => a + m.value, 0) / income.length)} per bulan.
                        {barter.length > 0 && " "}
                        {barter.length > 0 && (barter.some((d) => d.nilaiBarang) ? `Barter ${barter.length} kerja sama, barang senilai ${rupiah(barter.reduce((a, d) => a + (d.nilaiBarang ?? 0), 0))} (tidak dihitung sebagai uang masuk).` : `Barter ${barter.length} kerja sama (tidak dihitung sebagai uang masuk).`)}
                      </Insight>
                    </Card>
                    {tunggu.length > 0 && (
                      <Card>
                        <CardHead title="Uang yang akan masuk" sub={`Belum dibayar brand, total ${rupiah(totalTunggu)}. Yang telat paling atas.`} />
                        <ul className="space-y-1.5">
                          {tunggu.slice(0, 6).map((d) => (
                            <li key={d.id} className={`flex items-center gap-2 rounded-xl px-3 py-2 ${d.bayar === "Telat" ? "bg-[color-mix(in_oklab,#e5484d_10%,var(--card))]" : "bg-hl-soft"}`}>
                              <span className={`h-2 w-2 shrink-0 rounded-full ${d.bayar === "Telat" ? "bg-[#e5484d]" : "bg-[var(--c3)]"}`} />
                              <span className="min-w-0 flex-1 [overflow-wrap:anywhere] text-[12.5px]">
                                {d.brand}
                                {d.bayar === "Telat" ? <span className="font-semibold text-[#e5484d]"> · telat</span> : d.dp && dpMasuk(d) ? <span className="text-ink-2"> · sisa setelah DP</span> : null}
                              </span>
                              <span className="tnum text-[12.5px] font-semibold">{uangSingkat(sisaBayar(d))}</span>
                            </li>
                          ))}
                        </ul>
                        {tunggu.length > 6 && <p className="mt-1.5 text-[12px] text-ink-2">{`+${tunggu.length - 6} kerja sama lain di tabel`}</p>}
                      </Card>
                    )}
                    {brand.length > 0 && (
                      <Card>
                        <CardHead title="Brand penyumbang terbesar" sub="Total uang yang sudah dibayar tiap brand (lunas dan DP masuk), dari semua kerja sama. Barter tidak dihitung." />
                        <ul className="space-y-2.5">
                          {brand.map(([b, v], i) => (
                            <li key={b}>
                              <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                                <span className="min-w-0 truncate">{b}{v.k > 1 && <span className="text-ink-2">{` · ${v.k} kerja sama`}</span>}</span>
                                <span className="tnum font-semibold">{uangSingkat(v.n)}</span>
                              </div>
                              <div className="mt-1 h-2 overflow-hidden rounded-full bg-hl-soft">
                                <motion.div className="h-full rounded-full bg-[var(--d-blue)]" initial={{ width: 0 }} animate={{ width: `${(v.n / bmax) * 100}%` }} transition={{ duration: 0.6, delay: i * 0.1 }} />
                              </div>
                            </li>
                          ))}
                        </ul>
                      </Card>
                    )}
                  </>
                );
              })()}
              </div>

              {/* Kerja sama: tabel ala To-do list (Notion), tiap sel bisa langsung diubah; di HP digeser ke samping */}
              <Card className="order-1 min-w-0 !p-0 lg:order-2">
                <div className="p-4 pb-3 sm:p-5 sm:pb-3">
                  <CardHead
                    title={`${deals.length} kerja sama`}
                    sub={deals.length ? "Ketuk sel untuk langsung mengubahnya. Status konten sama dengan To-do list." : "Belum ada. Klik Kerja sama untuk menambah deal pertamamu."}
                    right={deals.length > 1 ? <UrutPilih defs={defUrutDeal} u={urutDealU} /> : undefined}
                  />
                </div>
                {deals.length > 0 && (
                  <>
                    <p className="mb-1.5 flex items-center gap-1 px-4 text-[12px] text-ink-2 sm:hidden">Geser tabel ke samping untuk kolom lainnya <span aria-hidden>→</span></p>
                    <div className={`${BUNGKUS_TABEL} rounded-b-[inherit] border-t border-line`}>
                      <table className="w-full border-separate border-spacing-0 text-[13px] [&_tbody_tr:last-child_td]:border-b-0">
                        <thead>
                          <tr>
                            <Kepala ikon="file" nempel urut={urutDealU.kepala("nama")}>Brand</Kepala>
                            <Kepala ikon="check" urut={urutDealU.kepala("prioritas")}>Status konten</Kepala>
                            <Kepala ikon="wallet" urut={urutDealU.kepala("bayar")}>Status bayar</Kepala>
                            <Kepala ikon="wallet" kanan urut={urutDealU.kepala("fee")}>Fee</Kepala>
                            <Kepala ikon="file">Invoice</Kepala>
                            <Kepala ikon="calendar" urut={urutDealU.kepala("tglpost")}>Tgl post</Kepala>
                            <Kepala ikon="calendar" urut={urutDealU.kepala("tglbayar")}>Tgl bayar</Kepala>
                            <Kepala ikon="user" urut={urutDealU.kepala("akun")}>Akun</Kepala>
                            <Kepala ikon="pencil">SOW</Kepala>
                            <KepalaAksi />
                          </tr>
                        </thead>
                        <tbody>
                          {dealTampil.map((d, i) => {
                            const iv = invoiceBerikut(d);
                            const b = isBarter(d);
                            const t = tugasOf(d);
                            const post = t ? postDariLink(ds.posts, t.link) : undefined;
                            const ket = [b ? `Barter${d.barang ? `: ${d.barang}` : ""}` : d.dp ? `DP ${persenDP(d)}% ${d.dp === "awal" ? "di awal" : "setelah storyline"}` : "", post ? `${compact(post.views)} views` : ""].filter(Boolean).join(" · ");
                            const sow = d.items.map((x) => `${x.qty}x ${x.desc}`).join(" + ");
                            const latar = i % 2 ? ZEBRA : "var(--card)";
                            return (
                              <tr key={d.id} className="group" style={{ background: latar }}>
                                <td className="sticky left-0 z-[1] border-b border-line/70 px-3 py-2 align-middle group-last:border-b-0" style={{ background: latarPadat(latar) }}>
                                  <button type="button" onClick={() => setFormDeal({ open: true, d })} className="block w-full min-w-[110px] max-w-[150px] text-left sm:min-w-[150px] sm:max-w-[200px]" title="Ubah kerja sama">
                                    <span className="block truncate text-[13.5px] font-semibold group-hover:underline group-hover:decoration-line group-hover:underline-offset-2">{d.brand}</span>
                                    {ket && <span className="block truncate text-[12px] text-ink-2 sm:text-[11.5px]">{ket}</span>}
                                  </button>
                                </td>
                                <td className={sel_td}>
                                  {t ? (
                                    <SelStatusKonten k={t} nama={d.brand} onUbah={ubahTugas} onBuka={onBukaDeal} />
                                  ) : d.konten === "Posted" ? (
                                    <Label warna={WARNA_SELESAI} titik>Selesai</Label>
                                  ) : (
                                    <button type="button" onClick={() => buatTugas(d)} className="text-[12.5px] font-semibold text-link">+ Buat tugas</button>
                                  )}
                                </td>
                                <td className={sel_td}><SelBayar d={d} nama={d.brand} onUbahDeal={ubahDeal} onBuka={onBukaDeal} diEndorsement /></td>
                                <td className={`${sel_td} text-right`}>
                                  {b ? (
                                    <span className="block leading-tight">
                                      <span className="tnum">{d.nilaiBarang ? uangAngka(d.nilaiBarang) : "–"}</span>
                                      <span className="block text-[12px] text-ink-2 sm:text-[11px]">barter</span>
                                    </span>
                                  ) : (
                                    <span className="tnum font-semibold">{uangAngka(subtotal(d.items))}</span>
                                  )}
                                </td>
                                <td className={sel_td}>
                                  {b ? (
                                    <span className="text-[12px] text-ink-2">Tanpa invoice</span>
                                  ) : (
                                    // sudah lunas tanpa invoice: tombol sekunder supaya tidak ramai
                                    <button onClick={() => buatInvoice(d)} className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12px] font-semibold ${iv.ada || d.bayar === "Lunas" ? "border border-line hover:bg-hl-soft" : "inline-flex items-center justify-center gap-1 bg-[var(--btn)] text-[var(--on-btn)]"}`}>
                                      {iv.ada ? (iv.tahap === "dp" ? "Invoice DP" : "Lihat invoice") : d.bayar === "Lunas" ? "Buat invoice" : <><Icon name="plus" className="h-4 w-4 shrink-0" />{iv.tahap === "dp" ? "Invoice DP" : iv.tahap === "pelunasan" ? "Pelunasan" : "Invoice"}</>}
                                    </button>
                                  )}
                                </td>
                                <td className={sel_td}>
                                  <SelTglPost
                                    label={`Ubah tanggal posting ${d.brand}`}
                                    nilai={d.postDate || undefined}
                                    jam={t?.jam}
                                    onBuka={onBukaDeal}
                                    onTgl={(iso) => ubahTglDeal(d, iso)}
                                    onJam={t ? (jam) => ubahTugas({ ...t, jam }) : undefined}
                                    catatan={t ? "Tanggal posting di To-do list ikut berubah." : undefined}
                                  />
                                </td>
                                <td className={sel_td}><SelTglBayar d={d} invoices={invs} onUbahDeal={ubahDeal} onBuka={onBukaDeal} /></td>
                                <td className={sel_td}>{d.akun ? <Label warna={warnaAkun(d.akun)}>{d.akun}</Label> : kosongSel}</td>
                                <td className={`${sel_td} max-w-[280px]`}>
                                  <span className="block max-w-[280px] truncate" title={sow}>{sow || kosongSel}</span>
                                </td>
                                <td className={td_aksi} style={{ background: latarPadat(latar) }}>
                                  <MenuBaris
                                    label={`Pilihan untuk kerja sama ${d.brand}`}
                                    aksi={[
                                      { label: "Ubah kerja sama", icon: "pencil", onClick: () => setFormDeal({ open: true, d }) },
                                      { label: "Hapus kerja sama", icon: "trash", bahaya: true, onClick: () => hapusDeal(d) },
                                    ]}
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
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
              {/* HP: tabel ringkas tiga kolom, tanpa geser ke samping */}
              <table className="tbl w-full table-fixed sm:hidden">
                <colgroup><col /><col className="w-[34%]" /><col className="w-[30%]" /></colgroup>
                <thead>
                  <tr><th>Invoice</th><th className="num">Total net</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {arsip.map((v) => {
                    const due = addDays(v.date, v.dueDays);
                    const sisa = selisihHari(TODAY, due);
                    return (
                      <tr key={v.id} onClick={() => setEdit(v)} className="cursor-pointer align-top">
                        <td>
                          <p className="truncate font-semibold">{v.billTo.name}</p>
                          <p className="truncate text-[12px] text-ink-2">{v.no}{v.tahap === "dp" ? " · DP" : v.tahap === "pelunasan" ? " · Pelunasan" : ""}</p>
                        </td>
                        <td className="num font-semibold">
                          <Pas>{rupiah(hitung(v).net)}</Pas>
                        </td>
                        <td>
                          <BayarPill s={v.status} />
                          {v.status !== "Lunas" && v.status !== "Draft" && <p className="mt-0.5 text-[12px] font-semibold leading-tight" style={{ color: sisa < 0 ? "#e5484d" : sisa <= 3 ? "#f76b15" : "var(--ink-2)" }}>{sisa < 0 ? `telat ${-sisa} hari` : sisa === 0 ? "hari ini" : `${sisa} hari lagi`}</p>}
                        </td>
                      </tr>
                    );
                  })}
                  {!arsip.length && (
                    <tr><td colSpan={3} className="py-8 text-center text-ink-2">Tidak ada invoice {filter === "Semua" ? "" : `berstatus ${filter}`}</td></tr>
                  )}
                </tbody>
                {arsip.length > 1 && (
                  <tfoot>
                    <tr><td>{arsip.length} invoice</td><td className="num"><Pas>{rupiah(arsip.reduce((a, v) => a + hitung(v).net, 0))}</Pas></td><td /></tr>
                  </tfoot>
                )}
              </table>
              <div className="hidden max-h-[70vh] overflow-auto sm:block">
                <table className="tbl min-w-[720px]">
                  <thead>
                    <tr>
                      {["No", "Bill to", "Tanggal", "Tanggal payment", "Total net", "Status", ""].map((h, i) => (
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
                          <td className="whitespace-nowrap font-semibold">
                            {v.no}
                            {v.tahap && <span className="ml-1.5 rounded-md bg-hl-soft px-1.5 py-0.5 text-[11px] font-semibold text-ink-2">{v.tahap === "dp" ? "DP" : "Pelunasan"}</span>}
                          </td>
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

      {edit && <InvoiceEditor inv={edit} p={p} onSave={simpan} onClose={() => setEdit(null)} onDelete={invs.some((x) => x.id === edit.id) ? hapusInvoice : undefined} />}
      <DealForm
        open={formDeal.open}
        awal={formDeal.d}
        kunciSow={!!formDeal.d && invs.some((v) => v.dealId === formDeal.d?.id && sowLengkap(v))}
        onClose={() => setFormDeal((f) => ({ ...f, open: false }))}
        onSave={(d) => {
          const lama = deals.find((x) => x.id === d.id);
          if (lama) {
            ubahDeal(d);
            // tanggal posting diubah di form: tugasnya ikut (sesudah ubahDeal yang ikut menulis daftar tugas)
            if (lama.postDate !== d.postDate) setKonten((l) => l.map((k) => (k.dealId === d.id ? { ...k, date: d.postDate } : k)));
            return flash(`Kerja sama ${d.brand} diperbarui. Tugasnya ikut menyesuaikan.`);
          }
          setDeals((l) => [d, ...l]);
          setKonten((l) => [...l, tugasDariDeal(d, uid())]);
          flash("Kerja sama tersimpan. Tugasnya ada di menu To-do list.");
        }}
      />
      <Toast text={toast} />
    </>
  );
}
