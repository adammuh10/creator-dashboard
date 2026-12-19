"use client";

import { UangInput } from "../ui/UangInput";
import { uangAngka, uangSingkat } from "@/lib/uang";
import { Icon } from "../ui/Icon";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { Insight } from "../ui/Insight";
import { Field, Toast, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { Dok, GayaWarnaPicker, useGayaDok, type Gaya, type Warna } from "../ui/Gaya";
import { FotoProfil, useFoto } from "../ui/FotoProfil";
import { akunPenagih, fmtHp, rekeningPenagih, addDays, BULAN_PANJANG, hitung, invPrefix, PAJAK, rateOtomatis, terbilangRupiah, tgl, TODAY, type Invoice, type Penagih } from "@/lib/cuan";
import { useAuth } from "@/lib/auth";
import { DS } from "@/lib/dataset";
import { compact, num, rupiah } from "@/lib/format";
import { uid, useLocal } from "@/lib/store";
import { cetak } from "@/lib/cetak";
import { PROFILE } from "@/lib/demo";

/* ---------- Kertas invoice / kwitansi, mengikuti gaya dokumen pilihan pengguna ---------- */
export function Paper({ inv, p, kwitansi = false, gaya = "minimalis", warna = "monokrom" }: { inv: Invoice; p: Penagih; kwitansi?: boolean; gaya?: Gaya; warna?: Warna }) {
  const h = hitung(inv);
  const rinci = inv.view === "rinci" && h.potongan > 0;
  const jumlah = rinci ? h.net : h.billed;
  const tanggal = tgl(kwitansi && inv.paidDate ? inv.paidDate : inv.date);
  return (
    <Dok gaya={gaya} warna={warna}>
      <div className="dok-kop">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="dok-h text-[26px] tracking-wide sm:text-[30px]">{kwitansi ? "KWITANSI" : "INVOICE"}</p>
            <p className="dok-tx text-[12px] font-semibold">{kwitansi ? inv.no.replace("INV", "KW") : inv.no}</p>
          </div>
          <div className="text-right text-[11.5px]">
            <p><span className="dok-mut">Tanggal</span> {tanggal}</p>
            {!kwitansi && <p><span className="dok-mut">Tanggal payment</span> {tgl(addDays(inv.date, inv.dueDays))}</p>}
            {kwitansi && <span className="dok-pill mt-1">LUNAS</span>}
          </div>
        </div>
      </div>
      <div className="dok-isi space-y-3 text-[11.5px] leading-relaxed">
        <div className="grid grid-cols-2 gap-3">
          <div className="dok-blok">
            <p className="dok-lbl">Dari</p>
            <p className="font-semibold uppercase">{p.nama}</p>
            {p.nik && <p>NIK: {p.nik}</p>}
            {akunPenagih(p) && <p>{akunPenagih(p)}</p>}
            {p.hp && <p>{fmtHp(p.hp)}</p>}
            {p.npwp && <p className="mt-2">NPWP: {p.npwp}</p>}
          </div>
          <div className="dok-blok text-right">
            <p className="dok-lbl">{kwitansi ? "Diterima dari" : "Ditagihkan ke"}</p>
            <p className="font-semibold">{inv.billTo.name}</p>
            <p>{inv.billTo.address}</p>
            <p>u.p. {inv.billTo.pic}</p>
          </div>
        </div>
        <table className="w-full">
          <thead>
            <tr className="dok-acc text-left">
              <th className="px-2 py-1.5 font-semibold">Deskripsi</th>
              <th className="px-2 py-1.5 text-right font-semibold">Qty</th>
              <th className="px-2 py-1.5 text-right font-semibold">Harga</th>
              <th className="px-2 py-1.5 text-right font-semibold">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {h.items.map((it, i) => (
              <tr key={i} className="dok-garis border-b">
                <td className="px-2 py-1.5">{it.desc}</td>
                <td className="tnum px-2 py-1.5 text-right">{it.qty}</td>
                <td className="tnum px-2 py-1.5 text-right">{uangAngka(it.price)}</td>
                <td className="tnum px-2 py-1.5 text-right">{uangAngka(it.qty * it.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <p className="dok-mut max-w-[260px] pt-1 italic">Terbilang: {terbilangRupiah(jumlah)}</p>
          <div className="dok-blok ml-auto w-full max-w-[250px] space-y-0.5">
            {h.sebagian && <div className="flex justify-between"><span>Nilai kerja sama</span><span className="tnum">{rupiah(h.full)}</span></div>}
            {h.sebagian && inv.tahap === "pelunasan" && <div className="flex justify-between"><span>Dikurangi DP</span><span className="tnum">−{rupiah(h.full - h.billed)}</span></div>}
            <div className="flex justify-between">
              <span>{!h.sebagian ? "Subtotal" : inv.tahap === "dp" ? `DP ${inv.porsi}%` : "Sisa pelunasan"}</span>
              <span className="tnum">{rupiah(h.billed)}</span>
            </div>
            {rinci && (
              <div className="flex justify-between"><span>{PAJAK[inv.pajak].label.split(" (")[0]} dipotong</span><span className="tnum">−{rupiah(h.potongan)}</span></div>
            )}
            <div className="dok-garis flex justify-between gap-2 border-t pt-1">
              <span className="font-semibold">{rinci ? "Total net" : "Total"}</span>
              <span className="dok-h dok-tx tnum text-[16px]">{rupiah(jumlah)}</span>
            </div>
          </div>
        </div>
        <div className="flex items-end justify-between gap-4 pt-1">
          <div className="dok-sel">
            <p className="dok-lbl">{kwitansi ? "Status" : "Transfer ke"}</p>
            {kwitansi ? (
              <p className="dok-tx font-semibold">LUNAS {inv.paidDate ? `· ${tgl(inv.paidDate)}` : ""}</p>
            ) : (
              <>
                {(() => {
                  const semua = rekeningPenagih(p);
                  // bawaan: semua rekening yang terisi ikut tercetak, kecuali dipilih satu
                  const pilih = !inv.rekening ? semua : semua.filter((r) => r.n === inv.rekening);
                  if (!semua.length) return <p className="text-[10px] opacity-60">(rekening belum diisi di Data penagih)</p>;
                  return (pilih.length ? pilih : semua.slice(0, 1)).map((r) => (
                    <div key={r.n} className="mb-0.5">
                      <p className="font-semibold">{r.bank} {r.rek}</p>
                      <p>a.n. {r.an}</p>
                    </div>
                  ));
                })()}
              </>
            )}
          </div>
          <div className="text-center">
            <p>{p.kota ? `${p.kota}, ` : ""}{tanggal}</p>
            <div className="mx-auto my-1 grid h-14 w-32 place-items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.ttd ? <img src={p.ttd} alt="Tanda tangan" className="max-h-14" /> : <span className="dok-mut text-[10px]">(tanda tangan belum diisi)</span>}
            </div>
            <p className="font-semibold">{p.nama}</p>
          </div>
        </div>
      </div>
    </Dok>
  );
}

/* ---------- Tanda tangan ---------- */
function SignaturePad({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const dirty = useRef(false);
  useEffect(() => {
    const c = ref.current!;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.clientWidth * ratio;
    c.height = c.clientHeight * ratio;
    const ctx = c.getContext("2d")!;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#212121";
    if (value) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, c.clientWidth, c.clientHeight);
      img.src = value;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  const clear = () => {
    const c = ref.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    dirty.current = false;
    onChange(null);
  };
  return (
    <div>
      <canvas
        ref={ref}
        className="h-36 w-full touch-none rounded-xl border-2 border-dashed border-line bg-[#ffffff]"
        aria-label="Area tanda tangan"
        onPointerDown={(e) => {
          drawing.current = true;
          (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
          const ctx = ref.current!.getContext("2d")!;
          const [x, y] = pos(e);
          ctx.beginPath();
          ctx.moveTo(x, y);
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const ctx = ref.current!.getContext("2d")!;
          const [x, y] = pos(e);
          ctx.lineTo(x, y);
          ctx.stroke();
          dirty.current = true;
        }}
        onPointerUp={() => {
          drawing.current = false;
          if (dirty.current) onChange(ref.current!.toDataURL("image/png"));
        }}
      />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" onClick={clear} className={btnGhost}>Ulangi</button>
        <label className={`${btnGhost} cursor-pointer`}>
          Upload PNG
          <input
            id="ttd-upload"
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const rd = new FileReader();
              rd.onload = () => {
                onChange(String(rd.result));
                const c = ref.current!;
                const ctx = c.getContext("2d")!;
                const img = new Image();
                img.onload = () => {
                  ctx.clearRect(0, 0, c.width, c.height);
                  ctx.drawImage(img, 0, 0, c.clientWidth, c.clientHeight);
                };
                img.src = String(rd.result);
              };
              rd.readAsDataURL(f);
            }}
          />
        </label>
        <span className="text-[12px] text-ink-2">{value ? "Tanda tangan tersimpan" : "Gambar dengan mouse, trackpad, atau jari"}</span>
      </div>
    </div>
  );
}

export function PenagihTab({ p, setP }: { p: Penagih; setP: (fn: (x: Penagih) => Penagih) => void }) {
  // rekening kedua baru tampil kalau diminta (atau sudah pernah diisi)
  const [rek2, setRek2] = useState(() => !!(p.bank2 || p.rek2));
  const [toast, setToast] = useState<string | null>(null);
  const tInv = useGayaDok("invoice", "minimalis");
  const f = (k: keyof Penagih) => ({
    id: `penagih-${k}`,
    className: inputCls,
    value: (p[k] as string) ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = e.target.value;
      setP((x) => ({ ...x, [k]: v, ...(k === "nik" && x.npwp === x.nik ? { npwp: v } : {}) }));
    },
  });
  return (
    <div className="grid gap-3 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <CardHead title="Data penagih" sub="Diisi sekali, dipakai di semua invoice. Disimpan di perangkat ini (mode demo)." />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nama sesuai rekening"><input {...f("nama")} /></Field>
          <Field label="No HP / WA"><input {...f("hp")} inputMode="tel" /></Field>
          <Field label="NIK"><input {...f("nik")} inputMode="numeric" /></Field>
          <Field label="Username Instagram"><input {...f("ig")} placeholder="@username" /></Field>
          <Field label="Username TikTok"><input {...f("tiktok")} placeholder="@username" /></Field>
          <Field label="NPWP (otomatis dari NIK, bisa diubah)"><input {...f("npwp")} inputMode="numeric" /></Field>
          <Field label="Bank (rekening 1)"><input {...f("bank")} placeholder="mis. BCA" /></Field>
          <Field label="No rekening 1"><input {...f("rek")} inputMode="numeric" /></Field>
          <Field label="Atas nama rekening 1"><input {...f("atasNama")} /></Field>
          {rek2 ? (
            <>
              <Field label="Bank (rekening 2)"><input {...f("bank2")} placeholder="mis. Mandiri" autoFocus={!p.bank2} /></Field>
              <Field label="No rekening 2"><input {...f("rek2")} inputMode="numeric" /></Field>
              <Field label="Atas nama rekening 2"><input {...f("atasNama2")} placeholder={p.atasNama || "Sama dengan rekening 1"} /></Field>
              <div className="flex items-end pb-2.5">
                <button type="button" className="text-[12.5px] font-semibold text-ink-2 hover:text-ink" onClick={() => { setP((x) => ({ ...x, bank2: undefined, rek2: undefined, atasNama2: undefined })); setRek2(false); }}>Hapus rekening 2</button>
              </div>
            </>
          ) : (
            <div className="flex items-end pb-2.5 sm:col-span-2">
              <button type="button" className="text-[13px] font-semibold text-link" onClick={() => setRek2(true)}>+ Tambah rekening kedua</button>
            </div>
          )}
          <Field label="Kota (untuk tanggal tanda tangan)"><input {...f("kota")} /></Field>
        </div>
        <h3 className="mb-2 mt-5 text-[14px] font-semibold">Tanda tangan</h3>
        <SignaturePad value={p.ttd} onChange={(v) => setP((x) => ({ ...x, ttd: v }))} />
        <button
          className={`${btnCls} mt-4`}
          onClick={() => {
            setToast("Data penagih tersimpan");
            setTimeout(() => setToast(null), 2000);
          }}
        >
          <Icon name="save" className="h-4 w-4 shrink-0" />Simpan
        </button>
        <Insight>NIK, NPWP, dan rekening hanya tercetak di PDF invoice yang kamu unduh sendiri. Saat tersambung ke server, data ini disimpan terenkripsi.</Insight>
      </Card>
      <div className="lg:col-span-5">
        <div className="mb-3 rounded-2xl bg-card p-3">
          <GayaWarnaPicker t={tInv} label="invoice" />
          <p className="mt-2 text-[11.5px] text-ink-2">Dipakai untuk semua invoice dan kwitansi.</p>
        </div>
        <Paper
          gaya={tInv.gaya}
          warna={tInv.warna}
          p={p}
          inv={{ id: "x", no: `${invPrefix()}001`, dealId: "", date: TODAY, dueDays: 14, items: [{ desc: "Reels IG", qty: 1, price: 1_200_000 }], billTo: { name: "PT Contoh Brand", address: "Jakarta", pic: "Rina", email: "" }, pajak: "pph21", grossUp: true, view: "rinci", status: "Draft" }}
        />
      </div>
      <Toast text={toast} />
    </div>
  );
}

/* ---------- Rate card ---------- */
export interface Row { id: string; label: string; harga: number }
export interface Paket { id: string; nama: string; isi: { label: string; qty: number }[]; diskon: number }

/** State rate card (dipakai juga oleh media kit di menu Laporan). */
const SYARAT_AWAL = [
  "DP 50% setelah brief disetujui, pelunasan maksimal 7 hari setelah tayang",
  "Revisi maksimal 2×",
  "Pengerjaan 7 hari kerja sejak brief dan produk diterima",
  "Hak pakai konten untuk iklan dihitung terpisah",
];
const SYARAT_DEMO = [
  "DP 50% setelah brief disetujui, pelunasan maksimal 7 hari setelah tayang",
  "Revisi konsep maksimal 2×, revisi video 1× (minor)",
  "Pengerjaan 7–10 hari kerja sejak brief dan produk diterima",
  "Draft dikirim untuk disetujui sebelum diunggah",
  "Konten tayang minimal 60 hari dan tidak diarsipkan",
  "Hak pakai konten untuk iklan (ads) dihitung terpisah",
  "Eksklusivitas kategori dikenakan biaya tambahan",
  "Produk dan ongkos kirim ditanggung brand",
];

export function useRateCard() {
  const { demo } = useAuth();
  const [cara, setCara] = useLocal<"manual" | "otomatis">("rc-cara", "manual");
  const [manual, setManual] = useLocal<Row[]>("rc-manual", [
    { id: "r1", label: "Reels IG", harga: demo ? 1_200_000 : 0 },
    { id: "r2", label: "Video TikTok", harga: demo ? 1_000_000 : 0 },
    { id: "r3", label: "IG Story (1 frame)", harga: demo ? 150_000 : 0 },
    { id: "r4", label: "Carousel IG", harga: demo ? 800_000 : 0 },
  ]);
  const [addon, setAddon] = useLocal<Row[]>("rc-addon", !demo ? [] : [
    { id: "a1", label: "Mirroring ke TikTok", harga: 300_000 },
    { id: "a2", label: "Hak pakai per bulan", harga: 350_000 },
  ]);
  const [tarif, setTarif] = useLocal<number>("rc-tarif", 25_000);
  const [override, setOverride] = useLocal<Record<string, number>>("rc-override", {});
  const [paket, setPaket] = useLocal<Paket[]>("rc-paket", !demo ? [] : [{ id: "p1", nama: "Bundle Launch", isi: [{ label: "Reels IG", qty: 1 }, { label: "Video TikTok", qty: 1 }, { label: "IG Story (1 frame)", qty: 3 }], diskon: 10 }]);
  const [syarat, setSyarat] = useLocal<string[]>("rc-syarat-list", demo ? SYARAT_DEMO : SYARAT_AWAL);
  const auto = rateOtomatis(tarif);
  const rows: Row[] = cara === "manual" ? manual : auto.map((a) => ({ id: a.label, label: a.label, harga: override[a.label] ?? a.harga }));
  // isi paket bisa format konten maupun add-on
  const hargaOf = (label: string) => rows.find((r) => r.label === label)?.harga ?? addon.find((r) => r.label === label)?.harga ?? 0;
  const paketHarga = (pk: Paket) => {
    const full = pk.isi.reduce((a, i) => a + hargaOf(i.label) * i.qty, 0);
    return { full, harga: Math.round((full * (1 - pk.diskon / 100)) / 50_000) * 50_000 };
  };
  return { cara, setCara, manual, setManual, addon, setAddon, tarif, setTarif, override, setOverride, paket, setPaket, syarat, setSyarat, auto, rows, paketHarga };
}

export function RateCardTab({ p }: { p: Penagih }) {
  const { demo } = useAuth();
  const [profil] = useLocal("profil", { nama: demo ? PROFILE.name : "", email: "" });
  const { cara, setCara, manual, setManual, addon, setAddon, tarif, setTarif, override, setOverride, paket, setPaket, syarat, setSyarat, auto, rows, paketHarga } = useRateCard();
  const tRc = useGayaDok("ratecard", "tema");
  const [foto] = useFoto();
  const editRow = (set: typeof setManual, id: string, patch: Partial<Row>) => set((l) => l.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      <Card className="min-w-0 lg:col-span-7">
        <CardHead
          title="Buat rate card"
          sub="Pilih: isi harga sendiri, atau dihitung dari datamu"
          right={<Segmented label="Cara membuat rate card" value={cara} onChange={setCara} options={[{ value: "manual", label: "Isi manual" }, { value: "otomatis", label: "Hitung otomatis" }]} />}
        />
        <AnimatePresence mode="wait">
          {cara === "manual" ? (
            <motion.div key="m" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }}>
              <h3 className="mb-2 text-[13px] font-semibold">Harga per format</h3>
              <ul className="space-y-2">
                {manual.map((r) => (
                  <li key={r.id} className="grid grid-cols-[1fr_140px_auto] gap-2">
                    <input aria-label="Format" className={inputCls} value={r.label} onChange={(e) => editRow(setManual, r.id, { label: e.target.value })} />
                    <UangInput aria-label="Harga" value={r.harga} onChange={(v) => editRow(setManual, r.id, { harga: v })} />
                    <button onClick={() => setManual((l) => l.filter((x) => x.id !== r.id))} className="rounded-lg px-2 text-ink-2 hover:bg-hl-soft" aria-label={`Hapus ${r.label}`}>✕</button>
                  </li>
                ))}
              </ul>
              <button onClick={() => setManual((l) => [...l, { id: uid(), label: "Format baru", harga: 500_000 }])} className="mt-2 text-[13px] font-semibold text-link">+ Tambah format</button>
            </motion.div>
          ) : (
            <motion.div key="o" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
              <Field label="Tarif per 1.000 views" className="max-w-[240px]">
                <UangInput id="rc-tarif" value={tarif} onChange={setTarif} />
              </Field>
              <ul className="mt-3 space-y-2 sm:hidden">
                {auto.map((a) => (
                  <li key={a.label} className="rounded-2xl border border-line p-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[14px] font-semibold">{a.label}</p>
                      <p className="text-[12px] text-ink-2">median {compact(a.median)} views</p>
                    </div>
                    <div className="mt-2 grid grid-cols-2 items-end gap-2">
                      <div>
                        <p className="text-[12px] text-ink-2">Harga rumus</p>
                        <p className="py-1.5 text-[14px] tabular-nums text-ink-2">{rupiah(a.harga)}</p>
                      </div>
                      <label className="block">
                        <span className="text-[12px] text-ink-2">Harga kamu</span>
                        <UangInput aria-label={`Harga kamu ${a.label}`} className="w-full py-1.5" value={override[a.label] ?? a.harga} onChange={(v) => setOverride((o) => ({ ...o, [a.label]: v }))} />
                      </label>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-3 hidden overflow-x-auto rounded-2xl border border-line sm:block">
                <table className="tbl min-w-[460px] rapat">
                  <thead>
                    <tr>
                      <th>Format</th>
                      <th className="num">Median views</th>
                      <th className="num">Harga rumus</th>
                      <th className="num">Harga kamu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auto.map((a) => (
                      <tr key={a.label}>
                        <td className="font-semibold">{a.label}</td>
                        <td className="num">{compact(a.median)}</td>
                        <td className="num text-ink-2">{rupiah(a.harga)}</td>
                        <td className="num">
                          <UangInput aria-label={`Harga kamu ${a.label}`} className="w-32 py-1.5" value={override[a.label] ?? a.harga} onChange={(v) => setOverride((o) => ({ ...o, [a.label]: v }))} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!DS.posts.length && <p className="mt-3 rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Impor data postingan dulu supaya median views bisa dihitung. Sementara itu pakai Isi manual.</p>}
              <Insight>Rumus: median views ÷ 1.000 × tarif × faktor engagement (0,8–1,5) × faktor format, dibulatkan ke kelipatan Rp50.000. Ubah "harga kamu" kalau mau beda dari rumus.</Insight>
            </motion.div>
          )}
        </AnimatePresence>

        <h3 className="mb-2 mt-5 text-[13px] font-semibold">Add-on</h3>
        <ul className="space-y-2">
          {addon.map((r) => (
            <li key={r.id} className="grid grid-cols-[1fr_140px_auto] gap-2">
              <input aria-label="Add-on" className={inputCls} value={r.label} onChange={(e) => editRow(setAddon, r.id, { label: e.target.value })} />
              <UangInput aria-label="Harga add-on" value={r.harga} onChange={(v) => editRow(setAddon, r.id, { harga: v })} />
              <button onClick={() => setAddon((l) => l.filter((x) => x.id !== r.id))} className="rounded-lg px-2 text-ink-2 hover:bg-hl-soft" aria-label={`Hapus ${r.label}`}>✕</button>
            </li>
          ))}
        </ul>
        <button onClick={() => setAddon((l) => [...l, { id: uid(), label: "Add-on baru", harga: 200_000 }])} className="mt-2 text-[13px] font-semibold text-link">+ Tambah add-on</button>

        <h3 className="mb-1 mt-5 text-[13px] font-semibold">Paket bundling</h3>
        <p className="mb-2 text-[12px] text-ink-2">Gabungan beberapa format dan add-on dengan harga lebih hemat. Bisa lebih dari satu.</p>
        {paket.map((pk) => {
          const ph = paketHarga(pk);
          return (
            <div key={pk.id} className="mb-2 rounded-xl border border-line p-3">
              <div className="flex flex-wrap items-center gap-2">
                <input aria-label="Nama paket" className={`${inputCls} min-w-0 flex-1`} value={pk.nama} onChange={(e) => setPaket((l) => l.map((x) => (x.id === pk.id ? { ...x, nama: e.target.value } : x)))} />
                <label className="flex items-center gap-1 text-[12.5px] text-ink-2">
                  Diskon
                  <input aria-label="Diskon paket" className={`${inputCls} w-16 py-1.5 text-right`} inputMode="numeric" value={pk.diskon} onChange={(e) => setPaket((l) => l.map((x) => (x.id === pk.id ? { ...x, diskon: Math.min(90, Number(e.target.value.replace(/\D/g, "")) || 0) } : x)))} />%
                </label>
                <button onClick={() => setPaket((l) => l.filter((x) => x.id !== pk.id))} className="rounded-lg px-2 py-1.5 text-ink-2 hover:bg-hl-soft" aria-label={`Hapus paket ${pk.nama}`} title="Hapus paket">✕</button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {[...rows, ...addon.filter((a) => !rows.some((r) => r.label === a.label)).map((a) => ({ ...a, addon: true }))].map((r) => {
                  const q = pk.isi.find((i) => i.label === r.label)?.qty ?? 0;
                  const setQ = (n: number) =>
                    setPaket((l) => l.map((x) => (x.id !== pk.id ? x : { ...x, isi: n <= 0 ? x.isi.filter((i) => i.label !== r.label) : x.isi.some((i) => i.label === r.label) ? x.isi.map((i) => (i.label === r.label ? { ...i, qty: n } : i)) : [...x.isi, { label: r.label, qty: n }] })));
                  return (
                    <span key={r.id} className={`flex items-center gap-1 rounded-full border px-2 py-1 text-[12px] ${q ? "border-accent bg-accent-soft" : "border-line"} ${"addon" in r ? "border-dashed" : ""}`}>
                      <button onClick={() => setQ(q - 1)} aria-label={`Kurangi ${r.label}`} className="px-1">−</button>
                      {"addon" in r && <span className="text-[10px] font-bold uppercase text-ink-2">add-on</span>}
                      {r.label} ×{q}
                      <button onClick={() => setQ(q + 1)} aria-label={`Tambah ${r.label}`} className="px-1">+</button>
                    </span>
                  );
                })}
              </div>
              <p className="mt-2 text-[12.5px]">
                <span className="text-ink-2">Satuan {rupiah(ph.full)} → </span>
                <b>{rupiah(ph.harga)}</b> <span className="text-ink-2">(hemat {rupiah(ph.full - ph.harga)})</span>
              </p>
            </div>
          );
        })}
        <button
          onClick={() => setPaket((l) => [...l, { id: uid(), nama: `Paket ${l.length + 1}`, isi: rows.slice(0, 2).map((r) => ({ label: r.label, qty: 1 })), diskon: 10 }])}
          className="w-full rounded-xl border border-dashed border-line py-2.5 text-[13px] font-semibold text-link transition hover:bg-hl-soft"
        >
          + Tambah paket bundling
        </button>

        <h3 className="mb-1 mt-5 text-[13px] font-semibold">Syarat & ketentuan</h3>
        <p className="mb-2 text-[12px] text-ink-2">Satu poin per baris. Tekan Enter untuk menambah poin berikutnya.</p>
        <ol className="space-y-1.5">
          {syarat.map((t, i) => (
            <li key={i} className="grid grid-cols-[22px_1fr_auto] items-center gap-1.5">
              <span className="tnum text-right text-[12px] font-semibold text-ink-2">{i + 1}.</span>
              <input
                id={`rc-syarat-${i}`}
                aria-label={`Syarat ${i + 1}`}
                className={inputCls}
                value={t}
                onChange={(e) => setSyarat((l) => l.map((x, k) => (k === i ? e.target.value : x)))}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  setSyarat((l) => [...l.slice(0, i + 1), "", ...l.slice(i + 1)]);
                  requestAnimationFrame(() => document.getElementById(`rc-syarat-${i + 1}`)?.focus());
                }}
              />
              <button onClick={() => setSyarat((l) => l.filter((_, k) => k !== i))} className="rounded-lg px-2 py-1.5 text-ink-2 hover:bg-hl-soft" aria-label={`Hapus syarat ${i + 1}`}>✕</button>
            </li>
          ))}
        </ol>
        <button
          onClick={() => {
            setSyarat((l) => [...l, ""]);
            requestAnimationFrame(() => document.getElementById(`rc-syarat-${syarat.length}`)?.focus());
          }}
          className="mt-2 text-[13px] font-semibold text-link"
        >
          + Tambah syarat
        </button>
      </Card>

      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-6">
          <div className="mb-3 rounded-2xl bg-card p-3">
            <GayaWarnaPicker t={tRc} label="rate card" />
          </div>
          <Dok gaya={tRc.gaya} warna={tRc.warna}>
            <div className="dok-kop">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="dok-lbl">Rate card · {BULAN_PANJANG[Number(TODAY.slice(5, 7)) - 1]} {TODAY.slice(0, 4)}</p>
                  <p className="dok-h mt-1 text-[28px]">{profil.nama || p.nama || "Nama kamu"}</p>
                  <p className="dok-tx text-[12.5px] font-semibold">Harga kerja sama konten</p>
                </div>
                {foto ? <FotoProfil foto={foto} nama={profil.nama || p.nama} className="h-14 w-14" /> : <span className="dok-pill shrink-0">{rows.length} format</span>}
              </div>
            </div>
            <div className="dok-isi space-y-3">
              <ul>
                <AnimatePresence initial={false}>
                  {rows.map((r) => (
                    <motion.li layout key={r.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="dok-garis flex justify-between gap-2 border-b py-2">
                      <span>{r.label}</span>
                      <span className="tnum font-semibold">{rupiah(r.harga)}</span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              {addon.length > 0 && (
                <div className="dok-blok">
                  <p className="dok-lbl mb-1">Add-on</p>
                  {addon.map((r) => (
                    <p key={r.id} className="flex justify-between gap-2 py-0.5"><span>{r.label}</span><span className="tnum">+{rupiah(r.harga)}</span></p>
                  ))}
                </div>
              )}
              {paket.length > 0 && (
              <div className="space-y-2">
              <p className="dok-lbl mb-2 mt-4">Paket bundling</p>
              {paket.map((pk) => {
                const ph = paketHarga(pk);
                return (
                  <div key={pk.id} className="dok-acc rounded-[calc(var(--d-r)+4px)] p-3">
                    <p className="flex justify-between gap-2 font-semibold"><span>{pk.nama}</span><span className="tnum">{rupiah(ph.harga)}</span></p>
                    <p className="text-[11.5px] opacity-85">{pk.isi.map((i) => `${i.qty}× ${i.label}`).join(" + ") || "Pilih isi paket"}{ph.full > ph.harga ? ` · hemat ${rupiah(ph.full - ph.harga)}` : ""}</p>
                  </div>
                );
              })}
              </div>
              )}
              {syarat.some((x) => x.trim()) && (
                <div className="dok-blok">
                  <p className="dok-lbl mb-1">Syarat & ketentuan</p>
                  <ol className="list-decimal space-y-0.5 pl-4 text-[11.5px] leading-snug">
                    {syarat.filter((x) => x.trim()).map((x, i) => <li key={i}>{x}</li>)}
                  </ol>
                </div>
              )}
              <p className="dok-garis border-t pt-2 text-[12px]"><span className="dok-lbl mr-1">Kontak</span> <b>{p.hp || "isi di tab Data penagih"}</b></p>
            </div>
          </Dok>
          <button onClick={() => cetak(`Rate card ${p.nama || ""}`.trim())} className={`${btnCls} mt-3 w-full`}><Icon name="download" className="h-4 w-4 shrink-0" />Unduh PDF</button>
        </div>
      </div>
    </div>
  );
}
