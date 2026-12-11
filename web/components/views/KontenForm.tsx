"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Field, Modal, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { Icon } from "../ui/Icon";
import { Sampul } from "../ui/Sampul";
import { Segmented } from "../ui/Segmented";
import { addDays, subtotal, tgl, TODAY, type Deal } from "@/lib/cuan";
import { compact, HARI_PANJANG, num, pct, rupiah } from "@/lib/format";
import { PLATFORM_COLOR, PLATFORM_LABEL, PLATFORMS } from "@/lib/platforms";
import { uid, useLocal } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { PROFILE } from "@/lib/demo";
import { AI_STUDIO, kunciGemini, simpanKunciGemini, tesKunciGemini, tulisGemini } from "@/lib/gemini";
import { naskahLama, perintahStoryline } from "@/lib/storyline";
import { ALUR, beres, checklistAwal, disetujui, dueOf, idxLangkah, KOLOM, kolomOf, labelTayang, langkahOf, mintaRevisi, platformsOf, postDariLink, selesaikan, TAYANG, telatHari, type Alur, type Konten, type Prioritas } from "@/lib/tugas";
import type { Format, Platform, Post } from "@/lib/types";

const FORMAT: Record<Platform, Format[]> = {
  tiktok: ["Video", "Carousel", "Foto"],
  instagram: ["Reels", "Carousel", "Foto"],
  youtube: ["Shorts", "Video panjang"],
  facebook: ["Video", "Reels", "Foto"],
};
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
const tint = (c: string, n: number) => `color-mix(in oklab, ${c} ${n}%, var(--card))`;

/** Satu bagian di detail tugas (gaya Trello): ikon + judul di kiri, isi di bawahnya. */
function Bagian({ ikon, judul, kanan, children, id }: { ikon: Parameters<typeof Icon>[0]["name"]; judul: string; kanan?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-4">
      <div className="mb-2 flex items-center gap-2.5">
        <Icon name={ikon} className="h-[18px] w-[18px] shrink-0 text-ink-2" />
        <h3 className="flex-1 text-[14.5px] font-bold">{judul}</h3>
        {kanan}
      </div>
      <div className="sm:pl-[28px]">{children}</div>
    </section>
  );
}
const chip = "inline-flex items-center gap-1.5 rounded-lg bg-hl-soft px-2.5 py-1.5 text-[12.5px] font-semibold hover:bg-[var(--grid)]";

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
  semua = [],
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
  /** semua konten: untuk contoh naskah lama dan daftar akun */
  semua?: Konten[];
}) {
  const { demo } = useAuth();
  const [mk] = useLocal<{ niche?: string; bio?: string; user?: string }>("mediakit", demo ? { niche: PROFILE.niche, user: PROFILE.handle } : {});
  const [nc] = useLocal<{ nama: string; kata: string[] } | null>("niche", null);
  const nicheNama = nc?.nama || mk.niche || "";
  const [k, setK] = useState<Konten>(awal ?? kosong());
  const [cekBaru, setCekBaru] = useState("");
  const [cekTgl, setCekTgl] = useState("");
  const [ubahTgl, setUbahTgl] = useState<string | null>(null); // item checklist yang tanggalnya sedang diubah
  const [ubahDesk, setUbahDesk] = useState<string | null>(null); // draf deskripsi saat diedit
  const [bukaInfo, setBukaInfo] = useState(false);
  const [semuaLangkah, setSemuaLangkah] = useState(false);
  const [ai, setAi] = useState<{ status: "diam" | "kunci" | "jalan" | "hasil" | "gagal" | "salin"; teks?: string; pesan?: string }>({ status: "diam" });
  const [kunciAi, setKunciAi] = useState("");
  const [pakai, setPakai] = useState<string[]>([]); // id naskah lama yang dijadikan contoh gaya
  const [salin, setSalin] = useState<string | null>(null);
  const [ubahDocs, setUbahDocs] = useState(false);
  const [fuBaru, setFuBaru] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<{ teks: string; lama: Konten } | null>(null);
  const [buka, setBuka] = useState(false); // buka kunci tanggal yang diambil dari Cuan
  const [step, setStep] = useState(0); // langkah stepper untuk tugas baru
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) {
      const a = awal ?? kosong();
      // catatan lama digabung ke daftar catatan supaya hanya ada satu tempat catatan
      const nk = a.catatan ? { ...a, catatan: undefined, fu: [{ id: "lama", tgl: a.date, teks: a.catatan }, ...(a.fu ?? [])] } : a;
      dibuka.current = nk;
      setK(nk);
      setErr(null);
      setFuBaru("");
      setInfo(null);
      setBuka(false);
      setStep(0);
      setUbahDesk(null);
      setUbahTgl(null);
      setBukaInfo(false);
      setSemuaLangkah(false);
      setAi({ status: "diam" });
      setUbahDocs(false);
      setPakai(naskahLama(semua, a.id).slice(0, 3).map((x) => x.id));
    }
  }, [open, awal]); // eslint-disable-line react-hooks/exhaustive-deps
  // detail tugas tersimpan otomatis seperti Trello (yang baru tetap lewat tombol Buat)
  const dibuka = useRef<Konten | null>(null);
  const edit = !!awal?.id;
  const sah = !!k.title.trim() && ((k.alur ?? "daily") !== "endorse" || !!k.brand?.trim());
  useEffect(() => {
    if (open && edit && sah && k !== dibuka.current) onSave(k);
  }, [k]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = <K extends keyof Konten>(f: K, v: Konten[K]) => setK((x) => ({ ...x, [f]: v }));
  const cek = k.checklist ?? [];
  const selesai = cek.filter((c) => c.ok).length;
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
    if (cekBaru.trim()) set("checklist", [...cek, { id: uid(), teks: cekBaru.trim(), ok: false, tgl: cekTgl || undefined }]);
    setCekBaru("");
    setCekTgl("");
  };
  const lama = naskahLama(semua, k.id);
  const kolInfo = KOLOM.find((c) => c.id === kolomOf(k))!;
  /** Tombol cepat: gulir ke bagian itu (dan buka Info konten kalau perlu). */
  const lompat = (id: string, info = false, fokus?: string) => {
    if (info) setBukaInfo(true);
    setTimeout(() => {
      const el = document.getElementById(id);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (fokus) (el?.querySelector(`[aria-label="${fokus}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
    }, 60);
  };
  const akunList = Array.from(new Set([mk.user, ...deals.map((d) => d.akun), ...semua.map((x) => x.akun)].filter(Boolean) as string[]));
  const perintah = () => perintahStoryline(k, { niche: nc ? `${nc.nama} (kata kunci: ${nc.kata.join(", ")})` : nicheNama, bio: mk.bio, pilar: pilarList.slice(0, 8), contoh: lama.filter((x) => pakai.includes(x.id)) });
  const kopi = async (teks: string, pesan: string, tampilkan = false) => {
    try {
      await navigator.clipboard.writeText(teks);
      setSalin(pesan);
    } catch {
      if (tampilkan) setAi({ status: "salin", teks });
      setSalin(tampilkan ? "Browser menolak menyalin otomatis. Salin perintahnya dari kotak di Storyline." : "Browser menolak menyalin. Pilih teksnya lalu salin manual.");
    }
    setTimeout(() => setSalin(null), 3500);
  };
  const buatAi = async () => {
    if (!kunciGemini()) return setAi({ status: "kunci" });
    setAi({ status: "jalan" });
    try {
      setAi({ status: "hasil", teks: (await tulisGemini(perintah())).replace(/\*\*/g, "") });
    } catch (e) {
      setAi({ status: "gagal", pesan: e instanceof Error ? e.message : "Gemini belum bisa menulis. Coba lagi." });
    }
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
      <Field label="Storyline / naskah">
        <textarea className={`${inputCls} min-h-[80px]`} value={k.naskah ?? ""} onChange={(e) => set("naskah", e.target.value || undefined)} placeholder="Hook, adegan, ucapan, CTA, caption" />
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

  /** Brand yang diketik sama dengan kerja sama di Cuan: langsung tersambung tanpa pilih manual. */
  const dealCocok = (brand: string) => {
    const b = brand.trim().toLowerCase();
    if (!b) return undefined;
    const dipakai = new Set(semua.filter((x) => x.id !== k.id && x.dealId).map((x) => x.dealId));
    const jarak = (d: Deal) => Math.abs(+new Date(d.postDate) - +new Date(TODAY));
    return deals.filter((d) => d.brand.trim().toLowerCase() === b && !dipakai.has(d.id)).sort((x, y) => jarak(x) - jarak(y))[0];
  };
  /** Tahap awal endorse dari status di Cuan: sudah deal berarti rate card beres. */
  const tahapDeal = (d: Deal) => {
    const id = d.bayar === "Lunas" ? "insight" : d.konten === "Posted" ? "lunas" : d.konten === "Approved" ? "posting" : d.konten === "Draft" || d.konten === "Revisi" ? "kirim-draft" : d.bayar === "Ditagih" ? "storyline" : "invoice";
    return Math.max(0, ALUR.endorse.findIndex((x) => x.id === id));
  };
  const isiBrand = (v: string) => {
    const d = !k.dealId ? dealCocok(v) : undefined;
    setK((x) => ({ ...x, brand: v || undefined, ...(d ? { dealId: d.id, brand: d.brand, date: d.postDate, akun: x.akun || d.akun || undefined, stage: edit ? x.stage : tahapDeal(d) } : {}) }));
  };

  const pilihJenis = (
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
  );

  const isiJudul = (
    <>
      {!edit && (
        <Field label="Judul *" className="col-span-2">
          <input className={inputCls} value={k.title} onChange={(e) => set("title", e.target.value)} placeholder={alur === "endorse" ? "mis. Reels Kopi Kerja" : "mis. Hair oil part 8"} autoFocus />
        </Field>
      )}
      {alur === "endorse" && (
        <>
          <Field label={kunci ? "Brand · dari Cuan" : "Brand *"}>
            <input className={inputCls} list="brand-list" disabled={kunci} value={k.brand ?? ""} onChange={(e) => isiBrand(e.target.value)} placeholder="mis. Kopi Kerja" />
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
                  if (d) setK((x) => ({ ...x, dealId: d.id, brand: d.brand, date: d.postDate, akun: x.akun || d.akun || undefined, stage: edit ? x.stage : tahapDeal(d) }));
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
            {deal && !edit && <p className="mt-1 text-[11.5px] text-ink-2">Tersambung otomatis dari nama brand. Tanggal posting ikut Cuan.</p>}
          </div>
        </>
      )}
    </>
  );

  const isiTayang = (
    <>
      <div className="col-span-2">
        <span className="mb-1 block text-[12px] font-medium text-ink-2">Tayang di</span>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Tayang di">
          {TAYANG.map((t) => {
            const on = (k.tayang ?? "sendiri") === t.v;
            return (
              <button
                key={t.v}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setK((x) => ({ ...x, tayang: t.v === "sendiri" ? undefined : t.v, ...(t.v === "mirror" ? { platform: "tiktok" as Platform, format: FORMAT.tiktok.includes(x.format as Format) ? x.format : "Video" } : {}) }))}
                className={`rounded-full border px-3 py-1.5 text-[12.5px] font-semibold ${on ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line hover:bg-hl-soft"}`}
              >
                {t.l}
              </button>
            );
          })}
        </div>
        <p className="mt-1 text-[11.5px] text-ink-2">{TAYANG.find((t) => t.v === (k.tayang ?? "sendiri"))?.ket}</p>
      </div>
      {k.tayang === "mirror" ? (
        <div>
          <span className="mb-1 block text-[12px] font-medium text-ink-2">Platform</span>
          <p className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-hl-soft px-3 text-[13.5px] font-semibold">
            <span className="h-2 w-2 rounded-full" style={{ background: PLATFORM_COLOR.tiktok }} />TikTok
            <span className="text-ink-2">+</span>
            <span className="h-2 w-2 rounded-full" style={{ background: PLATFORM_COLOR.instagram }} />Instagram
          </p>
        </div>
      ) : (
      <Field label={k.tayang === "owning" ? "Platform akun brand" : "Platform"}>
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
      )}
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
      <Field label={k.tayang === "owning" ? "Akun brand yang mengunggah" : "Akun"} className="col-span-2 sm:col-span-1">
        <input className={inputCls} list="akun-list" value={k.akun ?? ""} onChange={(e) => set("akun", e.target.value || undefined)} placeholder={deal?.akun || mk.user || "@akunmu"} />
        <datalist id="akun-list">{akunList.map((a) => <option key={a} value={a} />)}</datalist>
      </Field>
    </>
  );

  /** Saran "Kamis jam 18–21": isi jam mulai, dan hari Kamis terdekat kalau tanggal belum dikunci Cuan. */
  const pakaiSaran = () => {
    if (!saranJam) return;
    const jam = saranJam.match(/jam (\d{2})/)?.[1];
    const h = HARI_PANJANG.findIndex((n) => saranJam.startsWith(n));
    let date = k.date;
    if (!kunci && h >= 0) {
      const now = (new Date(TODAY + "T00:00:00").getDay() + 6) % 7; // 0 = Senin
      date = addDays(TODAY, ((h - now + 7) % 7) || 7);
    }
    setK((x) => ({ ...x, date, jam: jam ? `${jam}:00` : x.jam }));
  };

  const isiJadwal = (
    <>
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
        {saranJam && !k.jam && <button type="button" onClick={pakaiSaran} className="mt-1 block text-left text-[11.5px] font-semibold text-link">Pakai jam terbaikmu: {saranJam}</button>}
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
    </>
  );

  const dasar = (
    <>
      {pilihJenis}
      <div className="grid grid-cols-2 gap-3">
        {isiJudul}
        {isiTayang}
        {isiJadwal}
      </div>
    </>
  );

  /** Stepper untuk tugas baru: tiga langkah pendek supaya tidak kewalahan. */
  const LANGKAH_BARU = ["Jenis & judul", "Tayang di mana", "Jadwal"];
  const cekLangkah = (i: number) => {
    if (i >= 1 && !k.title.trim()) return "Judul wajib diisi.";
    if (i >= 1 && alur === "endorse" && !k.brand?.trim()) return "Isi nama brand untuk konten endorse.";
    return null;
  };
  useEffect(() => {
    if (!edit && err && !cekLangkah(step + 1)) setErr(null);
  }, [k.title, k.brand]); // eslint-disable-line react-hooks/exhaustive-deps
  const keLangkah = (i: number) => {
    const e = cekLangkah(i);
    setErr(e);
    if (!e) setStep(i);
  };
  const ringkas = [k.title.trim(), alur === "endorse" && k.brand, k.tayang === "mirror" ? "TikTok + Instagram" : PLATFORM_LABEL[k.platform], k.format].filter(Boolean).join(" · ");
  const stepper = (
    <>
      <ol className="mb-4 grid grid-cols-3 gap-2" aria-label="Langkah">
        {LANGKAH_BARU.map((n, i) => (
          <li key={n}>
            <button type="button" onClick={() => keLangkah(i)} aria-current={i === step ? "step" : undefined} className="block w-full text-left">
              <span className={`block h-1.5 rounded-full ${i <= step ? "bg-[var(--btn)]" : "bg-[var(--grid)]"}`} />
              <span className={`mt-1.5 block text-[11.5px] font-semibold leading-tight ${i === step ? "" : "text-ink-2"}`}>{i + 1}. {n}</span>
            </button>
          </li>
        ))}
      </ol>
      {step > 0 && ringkas && <p className="mb-3 truncate rounded-xl bg-hl-soft px-3 py-2 text-[12.5px] font-semibold">{ringkas}</p>}
      {step === 0 && (
        <>
          {pilihJenis}
          <div className="grid grid-cols-2 gap-3">{isiJudul}</div>
          {alur === "endorse" && (
            <Field label="Sudah sampai mana?" className="mt-3">
              <select className={inputCls} value={k.stage} onChange={(e) => set("stage", Number(e.target.value))}>
                {langkah.map((x, i) => <option key={x.id} value={i}>{i + 1}. {x.nama}</option>)}
              </select>
            </Field>
          )}
        </>
      )}
      {step === 1 && <div className="grid grid-cols-2 gap-3">{isiTayang}</div>}
      {step === 2 && <div className="grid grid-cols-2 gap-3">{isiJadwal}</div>}
    </>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={edit ? "Detail tugas" : alur === "endorse" ? "Endorse baru" : "Konten baru"}
      wide={edit ? "xl" : true}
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
          {edit ? (
            <>
              <span className={`min-w-0 flex-1 text-right text-[12px] ${salin || !sah ? "" : "hidden sm:block"} ${sah ? "text-ink-2" : "font-semibold text-[#e5484d]"}`} role="status">{salin ?? (sah ? "Semua perubahan tersimpan otomatis" : !k.title.trim() ? "Judul kosong, perubahan belum tersimpan" : "Isi nama brand di Info konten supaya tersimpan")}</span>
              <button type="button" className={btnCls} onClick={onClose}><Icon name="save" className="h-4 w-4 shrink-0" />Selesai</button>
            </>
          ) : (
            <>
              <span className="mr-auto text-[12px] text-ink-2">Langkah {step + 1} dari 3</span>
              <button type="button" className={btnGhost} onClick={() => (step ? setStep(step - 1) : onClose())}>{step ? "Kembali" : "Batal"}</button>
              {step < 2 ? (
                <button key="lanjut" className={btnCls} type="submit" form="form-konten">Lanjut<Icon name="arrow" className="h-4 w-4 shrink-0" /></button>
              ) : (
                <button key="buat" className={btnCls} type="submit" form="form-konten"><Icon name="spark" className="h-4 w-4 shrink-0" />Buat</button>
              )}
            </>
          )}
        </>
      }
    >
      <form
        id="form-konten"
        onSubmit={(e) => {
          e.preventDefault();
          if (!edit && step < 2) return keLangkah(step + 1);
          if (!k.title.trim()) return setErr("Judul wajib diisi.");
          if (alur === "endorse" && !k.brand?.trim()) return setErr("Isi nama brand untuk konten endorse.");
          const fu = fuBaru.trim() ? [...(k.fu ?? []), { id: uid(), tgl: TODAY, teks: fuBaru.trim() }] : k.fu;
          onSave({ ...k, fu, id: k.id || uid(), title: k.title.trim() });
          onClose();
        }}
      >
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
        {!edit ? (
          <>
            {stepper}
            {step === 2 && (
            <details className="mt-4 rounded-2xl border border-line [&[open]>summary_.panah]:rotate-90">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-[13.5px] font-semibold">
                <span className="panah text-ink-2 transition-transform">›</span>
                Tambah detail
                <span className="ml-auto text-[12px] font-normal text-ink-2">opsional</span>
              </summary>
              <div className="border-t border-line p-4">{detail}</div>
            </details>
            )}
          </>
        ) : (
          <div>
            {/* kepala kartu: kolom, jenis, judul */}
            <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
              <span className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-semibold" style={{ background: tint(kolInfo.warna, 20) }}>
                <span className="h-2 w-2 rounded-full" style={{ background: kolInfo.warna }} />
                di kolom {kolInfo.nama}
              </span>
              <span className="rounded-md bg-hl-soft px-2 py-1 font-semibold text-ink-2">{alur === "endorse" ? `Endorse${k.brand ? ` · ${k.brand}` : ""}` : "Konten harian"}</span>
              {k.asal && <span className="rounded-md border border-line px-2 py-1 text-ink-2">dari {k.asal}</span>}
            </div>
            <textarea
              aria-label="Judul"
              rows={1}
              className="mt-2 w-full resize-none rounded-lg bg-transparent px-1 py-0.5 font-display text-[21px] font-bold leading-snug outline-none [field-sizing:content] focus:bg-hl-soft"
              value={k.title}
              onChange={(e) => set("title", e.target.value.replace(/\n/g, " "))}
              placeholder="Judul konten"
            />

            {/* tombol cepat seperti Trello */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button type="button" className={chip} onClick={() => lompat("bag-info", true)}><Icon name="grid" className="h-3.5 w-3.5" />Info & label</button>
              <button type="button" className={chip} onClick={() => lompat("bag-info", true, "Tanggal posting")}><Icon name="calendar" className="h-3.5 w-3.5" />Tanggal</button>
              <button type="button" className={chip} onClick={() => lompat("bag-cek", false, "Tambah item checklist")}><Icon name="check" className="h-3.5 w-3.5" />Checklist</button>
              <button type="button" className={chip} onClick={() => lompat("bag-story")}><Icon name="file" className="h-3.5 w-3.5" />Storyline</button>
              <button type="button" className={chip} onClick={() => lompat("bag-lampiran")}><Icon name="link" className="h-3.5 w-3.5" />Lampiran</button>
            </div>

            {/* label & tanggal */}
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
              <div>
                <p className="mb-1 text-[11.5px] font-semibold text-ink-2">Label</p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-md px-2 py-1 text-[12px] font-bold" style={{ background: tint(warnaPrio(k.prioritas), 30) }}>Prioritas {PRIO.find((p) => p.v === k.prioritas)?.l.toLowerCase() ?? "sedang"}</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-hl-soft px-2 py-1 text-[12px] font-semibold">
                    {platformsOf(k).map((p) => <span key={p} className="h-2 w-2 rounded-full" style={{ background: PLATFORM_COLOR[p] }} title={PLATFORM_LABEL[p]} />)}
                    {labelTayang(k)}{k.tayang === "mirror" ? " · TikTok + IG" : k.tayang === "owning" ? ` · ${PLATFORM_LABEL[k.platform]} brand` : ""}
                  </span>
                  {k.pilar && <span className="rounded-md bg-hl-soft px-2 py-1 text-[12px] font-semibold">{k.pilar}</span>}
                  {(k.akun || deal?.akun) && <span className="rounded-md bg-hl-soft px-2 py-1 text-[12px] font-semibold">{k.akun || deal?.akun}</span>}
                </div>
              </div>
              <div>
                <p className="mb-1 text-[11.5px] font-semibold text-ink-2">Tanggal</p>
                <div className="flex flex-wrap gap-1.5 text-[12px] font-semibold">
                  <span className="rounded-md bg-hl-soft px-2 py-1">Posting {tglPendek(k.date)}{k.jam ? `, ${k.jam}` : ""}</span>
                  {!tuntas && !k.menunggu && (
                    <span className="rounded-md px-2 py-1" style={telatHari(k) > 0 ? { background: "#e5484d", color: "#fff" } : { background: "var(--hl-soft)" }}>
                      Langkah ini {telatHari(k) > 0 ? `telat ${telatHari(k)} hari` : `sampai ${tglPendek(dueOf(k))}`}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,1fr)_280px]">
              <div className="min-w-0 space-y-6">
                <Bagian ikon="alarm" judul="Progres">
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
                          <Icon name="arrow" className="h-4 w-4 shrink-0" />{labelMaju} ›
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

                  {!tuntas && !k.menunggu && l?.id === "storyline" && (
                    <button type="button" onClick={() => lompat("bag-story")} className="mt-2 block text-[12.5px] font-semibold text-link">Tulis atau buat storyline dengan AI di bagian Storyline ↓</button>
                  )}
                  {!tuntas && !k.menunggu && l?.id === "kirim-sl" && k.docs && (
                    <button type="button" onClick={() => kopi(k.docs!, "Link Google Docs disalin. Tempel di chat ke brand.")} className="mt-2 block text-[12.5px] font-semibold text-link">Salin link Google Docs untuk dikirim ke brand</button>
                  )}
                  <button type="button" onClick={() => setSemuaLangkah((v) => !v)} className="mt-2 block text-[12.5px] font-semibold text-link">
                    {semuaLangkah ? "Sembunyikan langkah" : `Lihat semua ${langkah.length} langkah`}
                  </button>
                  {semuaLangkah && (
                    <div>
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

                    </div>
                  )}
                  {(k.stage >= iPosting || k.link) && (
                    <div className="mt-4 rounded-2xl border border-line p-3">
                      <Field label={k.tayang === "mirror" ? "Link postingan TikTok" : "Link postingan"}>
                        <input type="url" className={inputCls} value={k.link ?? ""} onChange={(e) => set("link", e.target.value || undefined)} placeholder="https://www.tiktok.com/@kamu/video/…" />
                      </Field>
                      {k.tayang === "mirror" && (
                        <Field label="Link postingan Instagram" className="mt-2">
                          <input type="url" className={inputCls} value={k.link2 ?? ""} onChange={(e) => set("link2", e.target.value || undefined)} placeholder="https://www.instagram.com/reel/…" />
                        </Field>
                      )}
                      {k.link &&
                        (post ? (
                          <div className="mt-2 grid grid-cols-4 gap-2 rounded-xl bg-hl-soft p-2.5 text-center">
                            {[["Views", num(post.views)], ["Suka", num(post.likes)], ["Komentar", num(post.comments)], ["Bagikan", num(post.shares)]].map(([a, b]) => (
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
                    <Link href={`/cuan?deal=${deal.id}`} className="mt-3 flex w-fit items-center gap-1 text-[12.5px] font-semibold text-link">
                      Buka invoice {deal.brand} di Cuan <Icon name="arrow" className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </Bagian>

                <Bagian
                  ikon="menu"
                  judul={alur === "endorse" ? "Brief dari brand" : "Deskripsi"}
                  kanan={ubahDesk === null && k.deskripsi ? <button type="button" className={`${chip} !py-1`} onClick={() => setUbahDesk(k.deskripsi ?? "")}>Ubah</button> : undefined}
                >
                  {ubahDesk !== null ? (
                    <div>
                      <textarea className={`${inputCls} min-h-[120px]`} value={ubahDesk} onChange={(e) => setUbahDesk(e.target.value)} autoFocus placeholder={alur === "endorse" ? "Tempel brief dari brand: poin wajib, larangan, tagar, durasi…" : "Poin isi, urutan adegan…"} />
                      <div className="mt-2 flex gap-2">
                        <button type="button" className={`${btnCls} !py-2`} onClick={() => { set("deskripsi", ubahDesk.trim() || undefined); setUbahDesk(null); }}><Icon name="save" className="h-4 w-4 shrink-0" />Simpan</button>
                        <button type="button" className={`${btnGhost} !py-2`} onClick={() => setUbahDesk(null)}>Batal</button>
                      </div>
                    </div>
                  ) : k.deskripsi ? (
                    <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed">{k.deskripsi}</p>
                  ) : (
                    <button type="button" onClick={() => setUbahDesk("")} className="w-full rounded-xl bg-hl-soft px-3 py-3 text-left text-[13px] text-ink-2 hover:bg-[var(--grid)]">
                      {alur === "endorse" ? "Tempel brief dari brand di sini. Dari brief ini AI bisa membuatkan storyline." : "Tulis ide dan alur kontennya…"}
                    </button>
                  )}
                </Bagian>

                <Bagian id="bag-story" ikon="file" judul="Storyline">
                  {/* Google Docs */}
                  <div className="rounded-xl border border-line p-3">
                    <p className="text-[12.5px] font-semibold">Google Docs</p>
                    <p className="mt-0.5 text-[12px] text-ink-2">Brand lebih mudah memberi revisi langsung di Google Docs. Simpan link dokumennya di sini supaya tidak tercecer.</p>
                    {k.docs && !ubahDocs ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <a href={k.docs} target="_blank" rel="noreferrer" className={`${btnCls} !py-2`}><Icon name="arrow" className="h-4 w-4 shrink-0" />Buka Google Docs ↗</a>
                        <button type="button" className={`${btnGhost} !py-2`} onClick={() => kopi(k.docs!, "Link Google Docs disalin. Tempel di chat ke brand.")}>Salin link untuk brand</button>
                        <button type="button" className="px-2 text-[12.5px] font-semibold text-link" onClick={() => setUbahDocs(true)}>Ganti link</button>
                      </div>
                    ) : (
                      <div className="mt-2 space-y-2">
                        <input type="url" className={inputCls} value={k.docs ?? ""} onChange={(e) => set("docs", e.target.value.trim() || undefined)} onBlur={() => setUbahDocs(false)} placeholder="Tempel link Google Docs: https://docs.google.com/document/…" />
                        <button
                          type="button"
                          className={`${btnGhost} !py-2`}
                          onClick={() => {
                            if (k.naskah) void kopi(`${k.title}\n\n${k.naskah}`, "Storyline disalin. Tempel di dokumen baru (Ctrl/Cmd + V).");
                            window.open("https://docs.new", "_blank", "noopener");
                          }}
                        >
                          Buat dokumen baru ↗
                        </button>
                        <p className="text-[11.5px] text-ink-2">
                          {k.naskah ? "Storyline di bawah ikut disalin, tinggal tempel. " : ""}Di Google Docs klik <b>Bagikan</b>, ubah akses jadi <b>Siapa saja yang memiliki link</b> sebagai <b>Pemberi komentar</b>, lalu salin link-nya ke sini.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* AI */}
                  <div className="mt-3 rounded-xl p-3" style={{ background: tint("var(--c1)", 9) }}>
                    <p className="flex items-center gap-1.5 text-[12.5px] font-semibold"><Icon name="spark" className="h-4 w-4" />Buat storyline dengan AI</p>
                    <p className="mt-0.5 text-[12px] text-ink-2">
                      AI membaca {alur === "endorse" ? "brief dari brand" : "deskripsi"} di atas, niche-mu{nicheNama ? ` (${nicheNama})` : ""}, dan naskah lamamu supaya gayanya mirip kamu.
                      {!nicheNama && <> <Link href="/ide" className="font-semibold text-link">Pastikan niche-mu di Ide & Tren</Link> supaya lebih pas.</>}
                    </p>
                    {lama.length > 0 ? (
                      <div className="mt-2">
                        <p className="text-[11.5px] font-semibold text-ink-2">Contoh gaya dari naskah sebelumnya</p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {lama.map((x) => {
                            const on = pakai.includes(x.id);
                            return (
                              <button key={x.id} type="button" aria-pressed={on} onClick={() => setPakai((l) => (on ? l.filter((y) => y !== x.id) : [...l, x.id]))} className={`max-w-[220px] truncate rounded-full border px-2.5 py-1 text-[12px] font-semibold ${on ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line bg-card"}`}>
                                {on ? "✓ " : ""}{x.title}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-[11.5px] text-ink-2">Belum ada naskah lama. Setelah kamu mengisi storyline di beberapa konten, AI memakainya sebagai contoh gaya.</p>
                    )}
                    {!(k.deskripsi ?? "").trim() && <p className="mt-2 text-[12px] font-semibold" style={{ color: "color-mix(in oklab, #f5b100 55%, var(--ink))" }}>Isi {alur === "endorse" ? "brief dari brand" : "deskripsi"} dulu supaya hasilnya sesuai.</p>}
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button type="button" className={`${btnCls} !py-2`} disabled={ai.status === "jalan"} onClick={buatAi}><Icon name="spark" className="h-4 w-4 shrink-0" />{ai.status === "jalan" ? "Menulis…" : k.naskah ? "Buat versi baru" : "Buat storyline"}</button>
                      <button type="button" className={`${btnGhost} !py-2`} onClick={() => kopi(perintah(), "Perintah disalin. Tempel di ChatGPT, Gemini, atau Claude, lalu tempel hasilnya di bawah.", true)}>Salin perintah</button>
                    </div>
                    {ai.status === "kunci" && (
                      <div className="mt-3 rounded-lg bg-card p-3">
                        <p className="text-[12.5px]">AI di sini memakai <b>kunci Gemini gratis milikmu</b>. Kunci hanya disimpan di perangkat ini.</p>
                        <a href={AI_STUDIO} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[12.5px] font-semibold text-link">Ambil kunci gratis di Google AI Studio ↗</a>
                        <div className="mt-2 flex gap-2">
                          <input className={inputCls} type="password" autoComplete="off" value={kunciAi} onChange={(e) => setKunciAi(e.target.value)} placeholder="Tempel kunci di sini" aria-label="Kunci Gemini" />
                          <button
                            type="button"
                            className={`${btnCls} shrink-0 !py-2`}
                            disabled={!kunciAi.trim()}
                            onClick={async () => {
                              const salah = await tesKunciGemini(kunciAi);
                              if (salah) return setAi({ status: "kunci", pesan: salah });
                              simpanKunciGemini(kunciAi);
                              setKunciAi("");
                              void buatAi();
                            }}
                          >
                            <Icon name="save" className="h-4 w-4 shrink-0" />Simpan & buat
                          </button>
                        </div>
                        {ai.pesan && <p className="mt-1.5 text-[12px] text-[#e5484d]">{ai.pesan}</p>}
                      </div>
                    )}
                    {ai.status === "salin" && (
                      <div className="mt-3">
                        <p className="text-[12px] text-ink-2">Pilih semua teks di kotak ini, salin, lalu tempel di ChatGPT, Gemini, atau Claude. Tempel hasilnya di Isi storyline.</p>
                        <textarea readOnly aria-label="Perintah AI" className={`${inputCls} mt-1 min-h-[120px] text-[12.5px]`} value={ai.teks} onFocus={(e) => e.currentTarget.select()} />
                      </div>
                    )}
                    {ai.status === "gagal" && <p className="mt-2 text-[12.5px]" role="alert">{ai.pesan} Kamu tetap bisa pakai <b>Salin perintah</b>.</p>}
                    {ai.status === "hasil" && ai.teks && (
                      <div className="mt-3 rounded-lg border border-line bg-card p-3">
                        <p className="text-[11.5px] font-semibold text-ink-2">Hasil AI · cek dulu sebelum dipakai</p>
                        <p className="mt-1 max-h-[280px] overflow-y-auto whitespace-pre-wrap text-[13px] leading-relaxed">{ai.teks}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button type="button" className={`${btnCls} !py-2`} onClick={() => { set("naskah", ai.teks); setAi({ status: "diam" }); }}><Icon name="spark" className="h-4 w-4 shrink-0" />{k.naskah ? "Ganti storyline" : "Pakai storyline ini"}</button>
                          <button type="button" className={`${btnGhost} !py-2`} onClick={() => setAi({ status: "diam" })}>Buang</button>
                        </div>
                      </div>
                    )}
                  </div>

                  <Field label="Isi storyline / naskah" className="mt-3">
                    <textarea className={`${inputCls} min-h-[140px]`} value={k.naskah ?? ""} onChange={(e) => set("naskah", e.target.value || undefined)} placeholder="Hook, adegan, ucapan, CTA, caption" />
                  </Field>
                </Bagian>

                <Bagian
                  id="bag-cek"
                  ikon="check"
                  judul="Checklist"
                  kanan={cek.some((c) => c.ok) ? <button type="button" className={`${chip} !py-1`} onClick={() => set("checklist", cek.filter((c) => !c.ok))}>Hapus yang selesai</button> : undefined}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="tnum w-9 text-[12px] font-semibold text-ink-2">{cek.length ? Math.round((selesai / cek.length) * 100) : 0}%</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--grid)]">
                      <motion.div className="h-full rounded-full" style={{ background: cek.length && selesai === cek.length ? HIJAU : "var(--c1)" }} initial={false} animate={{ width: `${cek.length ? (selesai / cek.length) * 100 : 0}%` }} />
                    </div>
                  </div>
                  <ul className="mt-2 space-y-0.5">
                    {cek.map((c) => {
                      const lewat = !c.ok && !!c.tgl && c.tgl < TODAY;
                      return (
                        <li key={c.id} className="group flex flex-wrap items-center gap-2 rounded-lg px-1 py-1 hover:bg-hl-soft">
                          <input type="checkbox" className="h-4 w-4 accent-[var(--c1)]" checked={c.ok} onChange={() => set("checklist", cek.map((x) => (x.id === c.id ? { ...x, ok: !x.ok } : x)))} aria-label={c.teks} />
                          <span className={`min-w-0 flex-1 text-[13.5px] ${c.ok ? "text-ink-2 line-through" : ""}`}>{c.teks}</span>
                          {ubahTgl === c.id ? (
                            <input
                              type="date"
                              autoFocus
                              aria-label={`Tenggat ${c.teks}`}
                              className="rounded-md border border-line bg-card px-1.5 py-0.5 text-[12px]"
                              value={c.tgl ?? ""}
                              onChange={(e) => set("checklist", cek.map((x) => (x.id === c.id ? { ...x, tgl: e.target.value || undefined } : x)))}
                              onBlur={() => setUbahTgl(null)}
                            />
                          ) : c.tgl ? (
                            <button type="button" onClick={() => setUbahTgl(c.id)} className="rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold" style={lewat ? { background: "#e5484d", color: "#fff" } : c.ok ? { background: tint(HIJAU, 25) } : { background: "var(--grid)" }}>
                              {tglPendek(c.tgl)}
                            </button>
                          ) : (
                            <button type="button" onClick={() => setUbahTgl(c.id)} className="rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold text-ink-2 sm:opacity-0 sm:group-hover:opacity-100" aria-label={`Atur tenggat ${c.teks}`}>+ tanggal</button>
                          )}
                          <button type="button" onClick={() => set("checklist", cek.filter((x) => x.id !== c.id))} className="px-1 text-[12px] text-ink-2 opacity-60 hover:opacity-100" aria-label={`Hapus ${c.teks}`}>✕</button>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    <input
                      aria-label="Tambah item checklist"
                      className={`${inputCls} min-w-[160px] flex-1`}
                      value={cekBaru}
                      onChange={(e) => setCekBaru(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          tambahCek();
                        }
                      }}
                      placeholder="Tambah item, mis. Beli properti"
                    />
                    <input type="date" aria-label="Tenggat item baru" className={`${inputCls} !w-auto`} value={cekTgl} onChange={(e) => setCekTgl(e.target.value)} />
                    <button type="button" className={`${btnGhost} shrink-0`} disabled={!cekBaru.trim()} onClick={tambahCek}>Tambah</button>
                  </div>
                </Bagian>

                <Bagian id="bag-lampiran" ikon="link" judul="Lampiran & ide">
                  <div className="grid gap-3 sm:grid-cols-[96px_1fr]">
                    <div>
                      <span className="mb-1 block text-[12px] font-medium text-ink-2">Sampul</span>
                      <button type="button" onClick={() => file.current?.click()} className="relative block w-24" aria-label="Pilih gambar sampul">
                        <Sampul p={{ title: k.title || "Judul kontenmu", topic: k.pilar || k.title || "x", format: k.format ?? "Video", platform: k.platform, cover: k.sampul }} teks={false} className="aspect-[4/5] rounded-xl" />
                        <span className="absolute inset-x-1.5 bottom-1.5 rounded-md bg-black/60 py-0.5 text-center text-[11px] font-semibold text-white">{k.sampul ? "Ganti" : "Upload"}</span>
                      </button>
                      {k.sampul && <button type="button" onClick={() => set("sampul", undefined)} className="mt-1 text-[11.5px] font-semibold text-link">Hapus</button>}
                    </div>
                    <div className="space-y-3">
                      <Field label={`Hook 3 detik pertama (${(k.hook ?? "").length}/100)`}>
                        <input className={inputCls} maxLength={100} value={k.hook ?? ""} onChange={(e) => set("hook", e.target.value || undefined)} placeholder="Kalimat pembuka yang bikin orang berhenti scroll" />
                      </Field>
                      <Field label="Link referensi / inspirasi">
                        <div className="flex gap-2">
                          <input type="url" className={inputCls} value={k.referensi ?? ""} onChange={(e) => set("referensi", e.target.value || undefined)} placeholder="https://…" />
                          {k.referensi && <a href={k.referensi} target="_blank" rel="noreferrer" className={`${btnGhost} shrink-0 !px-3`} aria-label="Buka referensi">↗</a>}
                        </div>
                      </Field>
                    </div>
                  </div>
                </Bagian>

                <section id="bag-info" className="scroll-mt-4 rounded-2xl border border-line">
                  <button type="button" onClick={() => setBukaInfo((v) => !v)} aria-expanded={bukaInfo} className="flex w-full items-center gap-2.5 px-4 py-3 text-left">
                    <Icon name="grid" className="h-[18px] w-[18px] text-ink-2" />
                    <span className="flex-1 text-[14.5px] font-bold">Info konten</span>
                    <span className="text-[12px] text-ink-2">jenis, platform, akun, tanggal, prioritas</span>
                    <span className={`text-ink-2 transition-transform ${bukaInfo ? "rotate-90" : ""}`}>›</span>
                  </button>
                  {bukaInfo && <div className="border-t border-line p-4">{dasar}</div>}
                </section>
              </div>

              {/* kolom kanan: komentar & aktivitas */}
              <aside className="min-w-0 md:border-l md:border-line md:pl-5">
                <Bagian ikon="chat" judul="Komentar & aktivitas">
                  <textarea
                    className={`${inputCls} min-h-[64px]`}
                    value={fuBaru}
                    onChange={(e) => setFuBaru(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        tambahFu();
                      }
                    }}
                    placeholder={alur === "endorse" ? "Tulis komentar, mis. sudah chat PIC di WA" : "Tulis komentar…"}
                    aria-label="Tulis komentar"
                  />
                  {fuBaru.trim() && <button type="button" className={`${btnCls} mt-2 !py-2`} onClick={tambahFu}><Icon name="save" className="h-4 w-4 shrink-0" />Simpan komentar</button>}
                  <ol className="mt-3 space-y-3">
                    {[...(k.fu ?? [])].reverse().map((c) =>
                      c.auto ? (
                        <li key={c.id} className="flex gap-2 text-[12.5px]">
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--c1)]" />
                          <p className="flex-1"><span className="text-ink-2">{tglPendek(c.tgl)} · </span>{c.teks}</p>
                        </li>
                      ) : (
                        <li key={c.id} className="group">
                          <p className="text-[11.5px] text-ink-2">{tglPendek(c.tgl)} · komentar</p>
                          <div className="mt-0.5 flex items-start gap-1 rounded-xl border border-line bg-card px-3 py-2 shadow-[0_1px_0_rgba(0,0,0,.04)]">
                            <p className="flex-1 whitespace-pre-wrap text-[13px]">{c.teks}</p>
                            <button type="button" onClick={() => hapusFu(c.id)} className="px-1 text-[12px] text-ink-2 opacity-40 hover:opacity-100" aria-label="Hapus komentar">✕</button>
                          </div>
                        </li>
                      ),
                    )}
                  </ol>
                  {!nFu && <p className="mt-3 text-[12px] text-ink-2">Belum ada aktivitas. Kirim, revisi, dan persetujuan brand tercatat otomatis di sini.</p>}
                </Bagian>
              </aside>
            </div>
          </div>
        )}

        {err && <p className="mt-3 rounded-xl border border-line p-2.5 text-[13px]" role="alert">{err}</p>}
      </form>
    </Modal>
  );
}
