"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Field, Modal, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { Icon } from "../ui/Icon";
import { Sampul } from "../ui/Sampul";
import { Segmented } from "../ui/Segmented";
import { addDays, subtotal, tgl, TODAY, type Deal } from "@/lib/cuan";
import { compact, pct, rupiah } from "@/lib/format";
import { engagement } from "@/lib/data";
import { PLATFORM_LABEL, PLATFORMS } from "@/lib/platforms";
import { uid } from "@/lib/store";
import { ALUR, beres, checklistAwal, disetujui, idxLangkah, langkahOf, mintaRevisi, postDariLink, selesaikan, type Alur, type Konten, type Prioritas } from "@/lib/tugas";
import type { Format, Platform, Post } from "@/lib/types";

const FORMAT: Record<Platform, Format[]> = {
  tiktok: ["Video", "Carousel", "Foto"],
  instagram: ["Reels", "Carousel", "Foto"],
  youtube: ["Shorts", "Video panjang"],
  facebook: ["Video", "Reels", "Foto"],
};
const BATAS: Record<Platform, number> = { tiktok: 4000, instagram: 2200, youtube: 5000, facebook: 5000 };
const PRIO: { v: Prioritas; l: string; c: string }[] = [
  { v: "rendah", l: "Rendah", c: "var(--c4)" },
  { v: "sedang", l: "Sedang", c: "var(--c3)" },
  { v: "tinggi", l: "Tinggi", c: "var(--c2)" },
];
export const warnaPrio = (p?: Prioritas) => PRIO.find((x) => x.v === p)?.c ?? "var(--c4)";
const tglPendek = (iso: string) => tgl(iso).replace(` ${TODAY.slice(0, 4)}`, "");
const HIJAU = "#30a46c";
const KUNING = "#f5b100";

/** Perkecil gambar di browser (maks 360 px, JPEG) supaya tersimpan ringan di akun. */
async function kecilkan(file: File, maxW = 360) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const s = Math.min(1, maxW / img.naturalWidth);
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * s);
    c.height = Math.round(img.naturalHeight * s);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.72);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const kosong = (): Konten => ({ id: "", title: "", platform: "tiktok", format: "Video", date: addDays(TODAY, 4), stage: 0, alur: "daily", prioritas: "sedang", checklist: checklistAwal("Video") });
type Tab = "progres" | "info" | "catatan" | "detail";

/** Form konten. Baru: isian dasar saja, detail bisa dibuka. Ubah: tab Progres, Catatan, Detail. */
export function KontenForm({
  open,
  onClose,
  onSave,
  onDelete,
  awal,
  pilarList,
  saranJam,
  deals = [],
  posts = [],
}: {
  open: boolean;
  onClose: () => void;
  onSave: (k: Konten) => void;
  onDelete?: (id: string) => void;
  awal?: Konten | null;
  pilarList: string[];
  saranJam?: string;
  deals?: Deal[];
  posts?: Post[];
}) {
  const [k, setK] = useState<Konten>(awal ?? kosong());
  const [tab, setTab] = useState<Tab>("progres");
  const [cekBaru, setCekBaru] = useState("");
  const [fuBaru, setFuBaru] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<{ teks: string; lama: Konten } | null>(null);
  const [buka, setBuka] = useState(false); // buka kunci tanggal yang diambil dari Cuan
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) {
      const a = awal ?? kosong();
      // catatan lama digabung ke daftar catatan supaya hanya ada satu tempat catatan
      setK(a.catatan ? { ...a, catatan: undefined, fu: [{ id: "lama", tgl: a.date, teks: a.catatan }, ...(a.fu ?? [])] } : a);
      setTab("progres");
      setErr(null);
      setFuBaru("");
      setInfo(null);
      setBuka(false);
    }
  }, [open, awal]);
  const set = <K extends keyof Konten>(f: K, v: Konten[K]) => setK((x) => ({ ...x, [f]: v }));
  const cek = k.checklist ?? [];
  const selesai = cek.filter((c) => c.ok).length;
  const edit = !!awal?.id;
  const alur: Alur = k.alur ?? "daily";
  const langkah = ALUR[alur];
  const deal = deals.find((d) => d.id === k.dealId);
  const kunci = !!deal && !buka;
  const post = postDariLink(posts, k.link);
  const nFu = k.fu?.length ?? 0;
  const l = langkahOf(k);
  const tuntas = beres(k);
  const iPosting = idxLangkah(alur, "posting");
  const namaLangkah = (x: Konten) => (beres(x) ? "Beres" : langkahOf(x)?.nama ?? "");

  /** Aksi progres langsung tersimpan, lalu tampil pesan + tombol urungkan. */
  const terapkan = (nk: Konten, teks: string) => {
    setInfo({ teks, lama: k });
    setK(nk);
    onSave(nk);
  };
  const tambahFu = () => {
    if (!fuBaru.trim()) return;
    const nk = { ...k, fu: [...(k.fu ?? []), { id: uid(), tgl: TODAY, teks: fuBaru.trim() }] };
    setK(nk);
    if (edit) onSave(nk);
    setFuBaru("");
  };
  const hapusFu = (id: string) => {
    const nk = { ...k, fu: (k.fu ?? []).filter((x) => x.id !== id) };
    setK(nk);
    if (edit) onSave(nk);
  };
  const tambahCek = () => {
    if (cekBaru.trim()) set("checklist", [...cek, { id: uid(), teks: cekBaru.trim(), ok: false }]);
    setCekBaru("");
  };

  const labelMaju = k.menunggu ? (l?.id === "lunas" ? "Sudah lunas" : "Brand setuju") : l?.tunggu ? "Sudah dikirim" : l?.id === "posting" ? "Sudah posting" : "Selesai";

  const detail = (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[96px_1fr]">
        <div>
          <span className="mb-1 block text-[12px] font-medium text-ink-2">Sampul</span>
          <button type="button" onClick={() => file.current?.click()} className="relative block w-24" aria-label="Pilih gambar sampul">
            <Sampul p={{ title: k.title || "Judul kontenmu", topic: k.pilar || k.title || "x", format: k.format ?? "Video", platform: k.platform, cover: k.sampul }} teks={false} className="aspect-[4/5] rounded-xl" />
            <span className="absolute inset-x-1.5 bottom-1.5 rounded-md bg-black/60 py-0.5 text-center text-[11px] font-semibold text-white">{k.sampul ? "Ganti" : "Upload"}</span>
          </button>
          <input
            ref={file}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                set("sampul", await kecilkan(f));
                setErr(null);
              } catch {
                setErr("Gambar tidak bisa dibaca. Coba JPG atau PNG.");
              }
            }}
          />
          {k.sampul && <button type="button" onClick={() => set("sampul", undefined)} className="mt-1 text-[11.5px] font-semibold text-link">Hapus</button>}
        </div>
        <div className="space-y-3">
          <Field label="Pilar / seri">
            <input className={inputCls} list="pilar-list" value={k.pilar ?? ""} onChange={(e) => set("pilar", e.target.value || undefined)} placeholder="mis. Seri hair oil" />
            <datalist id="pilar-list">{pilarList.map((p) => <option key={p} value={p} />)}</datalist>
          </Field>
          <Field label={`Hook 3 detik pertama (${(k.hook ?? "").length}/100)`}>
            <input className={inputCls} maxLength={100} value={k.hook ?? ""} onChange={(e) => set("hook", e.target.value || undefined)} placeholder="Kalimat pembuka yang bikin orang berhenti scroll" />
          </Field>
        </div>
      </div>
      <Field label={alur === "endorse" ? "Brief dari brand" : "Ide & alur"}>
        <textarea className={`${inputCls} min-h-[72px]`} value={k.deskripsi ?? ""} onChange={(e) => set("deskripsi", e.target.value || undefined)} placeholder={alur === "endorse" ? "Poin wajib, larangan, tagar brand…" : "Poin isi, urutan adegan…"} />
      </Field>
      <Field label={`Naskah / caption (${(k.naskah ?? "").length}/${BATAS[k.platform]})`}>
        <textarea className={`${inputCls} min-h-[80px]`} maxLength={BATAS[k.platform]} value={k.naskah ?? ""} onChange={(e) => set("naskah", e.target.value || undefined)} placeholder="Caption lengkap dengan hashtag" />
      </Field>
      <Field label="Link referensi">
        <input type="url" className={inputCls} value={k.referensi ?? ""} onChange={(e) => set("referensi", e.target.value || undefined)} placeholder="https://…" />
      </Field>
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="text-[12px] font-medium text-ink-2">Checklist produksi</span>
          <span className="tnum text-[12px] font-semibold">{selesai}/{cek.length}</span>
        </div>
        <ul className="space-y-0.5">
          {cek.map((c) => (
            <li key={c.id} className="flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-hl-soft">
              <input type="checkbox" className="h-4 w-4 accent-[var(--c1)]" checked={c.ok} onChange={() => set("checklist", cek.map((x) => (x.id === c.id ? { ...x, ok: !x.ok } : x)))} aria-label={c.teks} />
              <span className={`flex-1 text-[13.5px] ${c.ok ? "text-ink-2 line-through" : ""}`}>{c.teks}</span>
              <button type="button" onClick={() => set("checklist", cek.filter((x) => x.id !== c.id))} className="px-1 text-[12px] text-ink-2 opacity-60 hover:opacity-100" aria-label={`Hapus ${c.teks}`}>✕</button>
            </li>
          ))}
        </ul>
        <div className="mt-1.5 flex gap-2">
          <input
            className={inputCls}
            value={cekBaru}
            onChange={(e) => setCekBaru(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                tambahCek();
              }
            }}
            placeholder="Tambah langkah"
          />
          <button type="button" className={`${btnGhost} shrink-0`} disabled={!cekBaru.trim()} onClick={tambahCek}>Tambah</button>
        </div>
      </div>
    </div>
  );

  const dasar = (
    <>
    {/* jenis */}
    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <Segmented<Alur>
        label="Jenis konten"
        value={alur}
        onChange={(v) => {
          if (v === alur) return;
          if (edit && k.stage > 0 && !confirm("Ganti jenis konten? Progresnya mulai lagi dari langkah pertama.")) return;
          setK((x) => ({ ...x, alur: v, stage: 0, menunggu: false, sejak: undefined, tenggat: undefined, dealId: v === "daily" ? undefined : x.dealId }));
        }}
        options={[{ value: "daily", label: "Konten harian" }, { value: "endorse", label: "Endorse" }]}
      />
      <p className="text-[12px] text-ink-2">{alur === "endorse" ? "Kerja sama brand, dari rate card sampai insight." : "Konten sendiri, dari rencana sampai posting."}</p>
    </div>

    {/* isian dasar */}
    <div className="grid grid-cols-2 gap-3">
      <Field label="Judul *" className="col-span-2">
        <input className={inputCls} value={k.title} onChange={(e) => set("title", e.target.value)} placeholder={alur === "endorse" ? "mis. Reels Kopi Kerja" : "mis. Hair oil part 8"} autoFocus={!edit} />
      </Field>
      {alur === "endorse" && (
        <>
          <Field label={kunci ? "Brand · dari Cuan" : "Brand *"}>
            <input className={inputCls} list="brand-list" disabled={kunci} value={k.brand ?? ""} onChange={(e) => set("brand", e.target.value || undefined)} placeholder="mis. Kopi Kerja" />
            <datalist id="brand-list">{Array.from(new Set(deals.map((d) => d.brand))).map((b) => <option key={b} value={b} />)}</datalist>
          </Field>
          <div>
            <span className="mb-1 block text-[12px] font-medium text-ink-2">Kerja sama di Cuan</span>
            {deal ? (
              <div className="flex min-h-[42px] items-center gap-2 rounded-xl bg-hl-soft px-3 text-[13px]">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: HIJAU }} />
                <span className="min-w-0 flex-1 truncate">{deal.items.map((i) => i.desc).join(", ")} · <b className="tnum">{rupiah(subtotal(deal.items))}</b></span>
                <button type="button" onClick={() => { setK((x) => ({ ...x, dealId: undefined })); setBuka(false); }} className="shrink-0 text-[12px] font-semibold text-link">Lepas</button>
              </div>
            ) : deals.length ? (
              <select
                className={inputCls}
                value=""
                onChange={(e) => {
                  const d = deals.find((x) => x.id === e.target.value);
                  if (d) setK((x) => ({ ...x, dealId: d.id, brand: d.brand, date: d.postDate }));
                }}
              >
                <option value="">Belum terhubung (masih nego)</option>
                {[...deals].sort((a, b) => Number(b.brand === k.brand) - Number(a.brand === k.brand)).map((d) => (
                  <option key={d.id} value={d.id}>{d.brand} · {d.items.map((i) => i.desc).join(", ")} · {tglPendek(d.postDate)}</option>
                ))}
              </select>
            ) : (
              <p className="flex min-h-[42px] items-center rounded-xl bg-hl-soft px-3 text-[12px] text-ink-2">Belum ada. Catat di Cuan setelah deal.</p>
            )}
          </div>
        </>
      )}
      <Field label="Platform">
        <select
          className={inputCls}
          value={k.platform}
          onChange={(e) => {
            const pf = e.target.value as Platform;
            setK((x) => ({ ...x, platform: pf, format: FORMAT[pf].includes(x.format as Format) ? x.format : FORMAT[pf][0] }));
          }}
        >
          {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}
        </select>
      </Field>
      <Field label="Format">
        <select
          className={inputCls}
          value={k.format}
          onChange={(e) => {
            const f = e.target.value as Format;
            setK((x) => ({ ...x, format: f, checklist: (x.checklist ?? []).some((c) => c.ok) ? x.checklist : checklistAwal(f) }));
          }}
        >
          {FORMAT[k.platform].map((f) => <option key={f}>{f}</option>)}
        </select>
      </Field>
      <div>
        <span className="mb-1 flex items-center justify-between text-[12px] font-medium text-ink-2">
          {kunci ? "Tanggal posting · dari Cuan" : "Tanggal posting"}
          {kunci && <button type="button" onClick={() => setBuka(true)} className="font-semibold text-link">Ubah</button>}
        </span>
        <input type="date" aria-label="Tanggal posting" disabled={kunci} className={inputCls} value={k.date} onChange={(e) => set("date", e.target.value)} />
        {deal && buka && <p className="mt-1 text-[11px] text-ink-2">Tanggal di Cuan ikut berubah.</p>}
      </div>
      <Field label="Jam unggah">
        <input type="time" className={inputCls} value={k.jam ?? ""} onChange={(e) => set("jam", e.target.value || undefined)} />
        {saranJam && !k.jam && <span className="mt-1 block text-[11px] text-ink-2">Saran: {saranJam}</span>}
      </Field>
      <div className="col-span-2 flex flex-wrap items-center gap-2">
        <span className="text-[12px] font-medium text-ink-2">Prioritas</span>
        <div className="flex gap-1.5" role="radiogroup" aria-label="Prioritas">
          {PRIO.map((p) => (
            <button key={p.v} type="button" role="radio" aria-checked={k.prioritas === p.v} onClick={() => set("prioritas", p.v)} className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold ${k.prioritas === p.v ? "border-ink" : "border-line text-ink-2"}`}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: p.c }} />
              {p.l}
            </button>
          ))}
        </div>
      </div>
    </div>
    </>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={edit ? "Ubah konten" : alur === "endorse" ? "Endorse baru" : "Konten baru"}
      wide
      footer={
        <>
          {edit && onDelete && (
            <button
              type="button"
              className="mr-auto rounded-xl px-3 py-2 text-[13px] font-semibold text-ink-2 hover:bg-hl-soft hover:text-[#e5484d]"
              onClick={() => {
                if (confirm(`Hapus "${k.title}"?`)) {
                  onDelete(k.id);
                  onClose();
                }
              }}
            >
              Hapus
            </button>
          )}
          <button type="button" className={btnGhost} onClick={onClose}>{edit ? "Tutup" : "Batal"}</button>
          <button className={btnCls} type="submit" form="form-konten">{edit ? "Simpan" : "Buat"}</button>
        </>
      }
    >
      <form
        id="form-konten"
        onSubmit={(e) => {
          e.preventDefault();
          if (!k.title.trim()) return setErr("Judul wajib diisi.");
          if (alur === "endorse" && !k.brand?.trim()) return setErr("Isi nama brand untuk konten endorse.");
          const fu = fuBaru.trim() ? [...(k.fu ?? []), { id: uid(), tgl: TODAY, teks: fuBaru.trim() }] : k.fu;
          onSave({ ...k, fu, id: k.id || uid(), title: k.title.trim() });
          onClose();
        }}
      >
        {!edit && dasar}

        {!edit ? (
          <>
            {alur === "endorse" && (
              <Field label="Sudah sampai mana?" className="mt-4">
                <select className={inputCls} value={k.stage} onChange={(e) => set("stage", Number(e.target.value))}>
                  {langkah.map((x, i) => <option key={x.id} value={i}>{i + 1}. {x.nama}</option>)}
                </select>
              </Field>
            )}
            <details className="mt-4 rounded-2xl border border-line [&[open]>summary_.panah]:rotate-90">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-[13.5px] font-semibold">
                <span className="panah text-ink-2 transition-transform">›</span>
                Tambah detail
                <span className="ml-auto text-[12px] font-normal text-ink-2">opsional</span>
              </summary>
              <div className="border-t border-line p-4">{detail}</div>
            </details>
          </>
        ) : (
          <div>
            <div className="mb-4 flex items-center gap-3">
              <span className="h-10 w-1 shrink-0 rounded-full" style={{ background: warnaPrio(k.prioritas) }} />
              <div className="min-w-0">
                <p className="truncate text-[16px] font-bold">{k.title || "Tanpa judul"}</p>
                <p className="truncate text-[12.5px] text-ink-2">{[alur === "endorse" ? k.brand || "Endorse" : "Konten harian", `${PLATFORM_LABEL[k.platform]} ${k.format ?? ""}`.trim(), `posting ${tglPendek(k.date)}${k.jam ? `, ${k.jam}` : ""}`].join(" · ")}</p>
              </div>
            </div>
            <Segmented<Tab>
              label="Bagian konten"
              value={tab}
              onChange={setTab}
              options={[
                { value: "progres", label: "Progres" },
                { value: "info", label: "Info" },
                { value: "catatan", label: nFu ? `Catatan · ${nFu}` : "Catatan" },
                { value: "detail", label: "Detail" },
              ]}
            />
            <div className="mt-4">
              {tab === "info" && dasar}
              {tab === "progres" && (
                <div>
                  {/* posisi sekarang */}
                  <div className="rounded-2xl border border-line p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-2">
                      <span className="tnum">{tuntas ? `Semua ${langkah.length} langkah selesai` : `Langkah ${k.stage + 1} dari ${langkah.length}`}</span>
                      {k.menunggu && (
                        <span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: `color-mix(in oklab, ${KUNING} 22%, var(--card))`, color: `color-mix(in oklab, ${KUNING} 40%, var(--ink))` }}>
                          Menunggu brand{k.sejak ? ` sejak ${tglPendek(k.sejak)}` : ""}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--grid)]">
                      <motion.div className="h-full rounded-full" style={{ background: tuntas ? HIJAU : "var(--c1)" }} initial={false} animate={{ width: `${(Math.min(k.stage + (k.menunggu ? 0.5 : 0), langkah.length) / langkah.length) * 100}%` }} transition={{ type: "spring", stiffness: 140, damping: 20 }} />
                    </div>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.p key={`${k.stage}-${k.menunggu}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className="mt-3 text-[18px] font-bold leading-snug">
                        {tuntas ? "Beres 🎉" : k.menunggu ? l?.tunggu ?? "Menunggu balasan brand" : l?.nama}
                      </motion.p>
                    </AnimatePresence>
                    {!tuntas && !k.menunggu && l?.tunggu && <p className="mt-0.5 text-[12px] text-ink-2">Setelah dikirim, tugas pindah ke Followup brand sampai brand membalas.</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={k.stage === 0 && !k.menunggu}
                        onClick={() => terapkan({ ...k, stage: k.menunggu ? k.stage : k.stage - 1, menunggu: false, sejak: undefined, tenggat: undefined }, k.menunggu ? `Batal menunggu, kembali ke "${l?.nama}"` : `Mundur ke "${langkah[k.stage - 1]?.nama}"`)}
                        className={`${btnGhost} !px-3 !py-2 disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        ‹ Mundur
                      </button>
                      {k.menunggu && l?.revisi && (
                        <button type="button" onClick={() => { const nk = mintaRevisi(k); terapkan(nk, `Revisi, kembali ke "${namaLangkah(nk)}"`); }} className={`${btnGhost} !px-3 !py-2`}>
                          {l.id === "ratecard" ? "Brand menawar" : "Minta revisi"}
                        </button>
                      )}
                      {!tuntas && (
                        <button
                          type="button"
                          onClick={() => {
                            const nk = k.menunggu ? disetujui(k, deal) : selesaikan(k, deal);
                            terapkan(nk, nk.menunggu ? "Masuk kolom Followup brand" : `Lanjut ke "${namaLangkah(nk)}"`);
                          }}
                          className={`${btnCls} !px-3 !py-2`}
                        >
                          {labelMaju} ›
                        </button>
                      )}
                    </div>
                    <AnimatePresence>
                      {info && (
                        <motion.div key={info.teks + k.stage} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px]" style={{ background: `color-mix(in oklab, ${HIJAU} 14%, var(--card))` }} role="status">
                          <span style={{ color: HIJAU }} aria-hidden>✓</span>
                          <span className="flex-1">Tersimpan · {info.teks}</span>
                          <button type="button" onClick={() => { setK(info.lama); onSave(info.lama); setInfo(null); }} className="font-semibold text-link">Urungkan</button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* semua langkah */}
                  <p className="mb-1 mt-4 text-[12px] font-medium text-ink-2">Semua langkah · ketuk untuk lompat</p>
                  <ol className="grid gap-x-3 sm:grid-cols-2">
                    {[...langkah.map((x) => x.nama), "Beres"].map((nama, i) => {
                      const now = i === k.stage;
                      const done = i < k.stage;
                      return (
                        <li key={nama}>
                          <button
                            type="button"
                            disabled={now}
                            aria-current={now ? "step" : undefined}
                            onClick={() => terapkan({ ...k, stage: i, menunggu: false, sejak: undefined, tenggat: undefined }, `${i < k.stage ? "Mundur" : "Lompat"} ke "${nama}"`)}
                            className={`group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13px] ${now ? "bg-hl-soft font-bold" : "hover:bg-hl-soft"}`}
                          >
                            <span
                              className="tnum grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 text-[10px] font-bold"
                              style={done ? { background: HIJAU, borderColor: HIJAU, color: "#fff" } : now ? { background: "var(--c1)", borderColor: "var(--c1)", color: "var(--on-c1)" } : { borderColor: "var(--line)", color: "var(--ink-2)" }}
                            >
                              {done ? "✓" : i + 1}
                            </span>
                            <span className={`flex-1 ${done ? "text-ink-2" : ""}`}>{nama}</span>
                            {now ? <span className="text-[10.5px] font-bold uppercase tracking-wide text-link">Sekarang</span> : <span className="text-[11px] text-ink-2 opacity-0 group-hover:opacity-100">{done ? "Mundur ke sini" : "Lompat ke sini"}</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ol>

                  {(k.stage >= iPosting || k.link) && (
                    <div className="mt-4 rounded-2xl border border-line p-3">
                      <Field label="Link postingan">
                        <input type="url" className={inputCls} value={k.link ?? ""} onChange={(e) => set("link", e.target.value || undefined)} placeholder="https://www.tiktok.com/@kamu/video/…" />
                      </Field>
                      {k.link &&
                        (post ? (
                          <div className="mt-2 grid grid-cols-4 gap-2 rounded-xl bg-hl-soft p-2.5 text-center">
                            {[["Views", compact(post.views)], ["Suka", compact(post.likes)], ["Komentar", compact(post.comments)], ["ER", pct(engagement(post))]].map(([a, b]) => (
                              <div key={a}>
                                <p className="tnum text-[15px] font-bold">{b}</p>
                                <p className="text-[11px] text-ink-2">{a}</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1 text-[11.5px] text-ink-2">Angka views muncul setelah data akun disinkronkan.</p>
                        ))}
                    </div>
                  )}
                  {deal && (
                    <Link href={`/cuan?deal=${deal.id}`} className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-semibold text-link">
                      Buka invoice {deal.brand} di Cuan <Icon name="arrow" className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              )}

              {tab === "catatan" && (
                <div>
                  {nFu ? (
                    <ol className="mb-3 ml-1.5 space-y-2.5 border-l-2 border-line pl-4">
                      {(k.fu ?? []).map((c) => (
                        <li key={c.id} className="group relative">
                          <span className="absolute -left-[22px] top-1 h-2.5 w-2.5 rounded-full border-2 border-card bg-[var(--c1)]" />
                          <p className="text-[11.5px] text-ink-2">{tglPendek(c.tgl)}</p>
                          <div className="flex items-start gap-2">
                            <p className="flex-1 text-[13.5px]">{c.teks}</p>
                            <button type="button" onClick={() => hapusFu(c.id)} className="px-1 text-[12px] text-ink-2 opacity-40 hover:opacity-100" aria-label="Hapus catatan">✕</button>
                          </div>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="mb-3 rounded-xl bg-hl-soft p-3 text-[12.5px] text-ink-2">Belum ada catatan. Tulis hasil follow up, permintaan revisi, atau hal penting lain di sini.</p>
                  )}
                  <div className="flex gap-2">
                    <input
                      className={inputCls}
                      value={fuBaru}
                      onChange={(e) => setFuBaru(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          tambahFu();
                        }
                      }}
                      placeholder={alur === "endorse" ? "mis. Sudah chat PIC di WA, dibalas besok" : "Tulis catatan"}
                    />
                    <button type="button" className={`${btnCls} shrink-0`} disabled={!fuBaru.trim()} onClick={tambahFu}>Catat</button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-ink-2">Catatan langsung tersimpan.</p>
                </div>
              )}

              {tab === "detail" && detail}
            </div>
          </div>
        )}

        {err && <p className="mt-3 rounded-xl border border-line p-2.5 text-[13px]" role="alert">{err}</p>}
      </form>
    </Modal>
  );
}
