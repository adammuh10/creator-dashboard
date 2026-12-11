"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Field, Modal, btnCls, btnGhost, inputCls } from "../ui/Modal";
import { JamInput } from "../ui/JamInput";
import { Icon } from "../ui/Icon";
import { Sampul } from "../ui/Sampul";
import { Segmented } from "../ui/Segmented";
import { addDays, subtotal, tgl, TODAY, type Deal } from "@/lib/cuan";
import { HARI_PANJANG, num, rupiah } from "@/lib/format";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { uid, useLocal } from "@/lib/store";
import { simpanGambar } from "@/lib/gambar";
import { useAuth } from "@/lib/auth";
import { PROFILE } from "@/lib/demo";
import { akunDari, useAkunSaya } from "@/lib/akun";
import { bacaBrief } from "@/lib/brief";
import { akunGoogle, batalTunda, eksporDocs, eksporTertunda, IzinDrive, mintaIzinDrive, salinKeDocs, tokenDrive } from "@/lib/gdocs";
import { AI_STUDIO, kunciGemini, simpanKunciGemini, tesKunciGemini, tulisGemini } from "@/lib/gemini";
import { GAYA, gayaKet, naskahLama, perintahBagian, perintahGaya, perintahStoryline } from "@/lib/storyline";
import {
  aksiBerikut,
  ALUR,
  beres,
  catat,
  disetujui,
  dueOf,
  idxLangkah,
  keLangkah as pindahKe,
  KOLOM,
  kolomOf,
  labelTayang,
  langkahOf,
  macetHari,
  maju,
  mintaRevisi,
  pesanMacet,
  platformsOf,
  postDariLink,
  selisihHari,
  telatHari,
  VERSI_ALUR,
  type Alur,
  type Konten,
  type Prioritas,
  jamSekarang,
} from "@/lib/tugas";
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
const MERAH = "#e5484d";
const PILIH_PF: { v: Platform | "mirror"; l: string; warna: string[] }[] = [
  { v: "tiktok", l: "TikTok", warna: [PLATFORM_COLOR.tiktok] },
  { v: "instagram", l: "Instagram", warna: [PLATFORM_COLOR.instagram] },
  { v: "mirror", l: "TikTok + Instagram (mirroring)", warna: [PLATFORM_COLOR.tiktok, PLATFORM_COLOR.instagram] },
  { v: "youtube", l: "YouTube", warna: [PLATFORM_COLOR.youtube] },
  { v: "facebook", l: "Facebook", warna: [PLATFORM_COLOR.facebook] },
];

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

const kosong = (): Konten => ({ id: "", title: "", platform: "tiktok", format: "Video", date: addDays(TODAY, 4), stage: 0, v: VERSI_ALUR, alur: "daily", prioritas: "sedang" });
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
const kecil = "!px-3 !py-2 !text-[13px]";

type ModeAi = "baru" | "gaya" | "bagian";

/** Teks panjang yang sudah terisi: tampil beberapa baris dulu, ketuk untuk membuka dan mengubah. */
function TeksRingkas({ teks, onBuka, tinggi = "max-h-[132px]" }: { teks: string; onBuka: () => void; tinggi?: string }) {
  const kata = teks.trim().split(/\s+/).length;
  return (
    <button type="button" onClick={onBuka} className="group relative mt-2 block w-full rounded-xl border border-line bg-card px-3 pb-2.5 pt-2.5 text-left hover:border-accent">
      <span className={`relative block overflow-hidden whitespace-pre-wrap text-[13px] leading-relaxed text-ink ${tinggi}`}>
        {teks}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[var(--card)] to-transparent" />
      </span>
      <span className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-semibold text-link">Buka semua & ubah · {kata} kata</span>
    </button>
  );
}

/** Form konten. Baru: stepper 3 langkah. Ubah: detail dengan status, storyline, komentar. */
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
  onBuka,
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
  /** semua konten: untuk contoh naskah lama */
  semua?: Konten[];
  /** buka tugas lain (mis. tugas yang sudah dibuat otomatis dari Endorsement) */
  onBuka?: (k: Konten) => void;
}) {
  const { demo, session } = useAuth();
  const saya = useAkunSaya();
  const [mk] = useLocal<{ niche?: string; bio?: string; user?: string }>("mediakit", demo ? { niche: PROFILE.niche, user: PROFILE.handle } : {});
  const [nc] = useLocal<{ nama: string; kata: string[] } | null>("niche", null);
  const nicheNama = nc?.nama || mk.niche || "";
  const [k, setK] = useState<Konten>(awal ?? kosong());
  const [bukaInfo, setBukaInfo] = useState(false);
  const [semuaLangkah, setSemuaLangkah] = useState(false);
  const [ai, setAi] = useState<{ status: "diam" | "kunci" | "jalan" | "hasil" | "gagal" | "salin"; teks?: string; pesan?: string; mode?: ModeAi; rentang?: [number, number] }>({ status: "diam" });
  const [kunciAi, setKunciAi] = useState("");
  const [pakai, setPakai] = useState<string[]>([]); // id naskah lama yang dijadikan contoh gaya
  const [salin, setSalin] = useState<string | null>(null);
  const [ubahDocs, setUbahDocs] = useState(false);
  const [docs, setDocs] = useState<{ status: "diam" | "jalan" | "izin" | "manual" | "gagal"; pesan?: string }>({ status: "diam" });
  const [brief, setBrief] = useState<{ status: "diam" | "jalan" | "gagal"; pesan?: string }>({ status: "diam" });
  const [pilih, setPilih] = useState<[number, number]>([0, 0]); // teks yang diblok di editor
  const [gayaLain, setGayaLain] = useState(false);
  const [fuBaru, setFuBaru] = useState("");
  const [komen, setKomen] = useState(""); // catatan revisi dari brand
  const [jadwal, setJadwal] = useState<{ date: string; jam: string } | null>(null);
  const [lk, setLk] = useState({ link: "", link2: "" });
  const [ubahAkun, setUbahAkun] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [unggah, setUnggah] = useState(false);
  const [info, setInfo] = useState<{ teks: string; lama: Konten } | null>(null);
  const [buka, setBuka] = useState(false); // buka kunci tanggal yang diambil dari Endorsement
  const [step, setStep] = useState(0); // langkah stepper untuk tugas baru
  // teks panjang yang sudah terisi tampil ringkas dulu supaya tidak perlu scroll jauh
  const [lipat, setLipat] = useState({ brief: false, naskah: false });
  const file = useRef<HTMLInputElement>(null);
  const fileBrief = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) {
      const a = awal ?? kosong();
      // catatan lama digabung ke daftar catatan supaya hanya ada satu tempat catatan
      const nk = a.catatan ? { ...a, catatan: undefined, fu: [{ id: "lama", tgl: a.date, teks: a.catatan }, ...(a.fu ?? [])] } : a;
      dibuka.current = nk;
      setK(nk);
      setErr(null);
      setFuBaru("");
      setKomen("");
      setJadwal(null);
      setLk({ link: a.link ?? "", link2: a.link2 ?? "" });
      setInfo(null);
      setBuka(false);
      setStep(0);
      setLipat({ brief: (a.deskripsi?.length ?? 0) > 400, naskah: (a.naskah?.length ?? 0) > 700 });
      setBukaInfo(false);
      setSemuaLangkah(false);
      setAi(a.aiSaran ? { status: "hasil", ...a.aiSaran } : { status: "diam" });
      setDocs({ status: "diam" });
      setBrief({ status: "diam" });
      setUbahDocs(false);
      setUbahAkun(false);
      setGayaLain(!!a.gaya && !GAYA.some((g) => g.v === a.gaya));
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
  const alur: Alur = k.alur ?? "daily";
  const e = alur === "endorse";
  const langkah = ALUR[alur];
  const deal = deals.find((d) => d.id === k.dealId);
  const kunci = !!deal && !buka;
  const post = postDariLink(posts, k.link);
  const nFu = k.fu?.length ?? 0;
  const l = langkahOf(k);
  const tuntas = beres(k);
  const lama = naskahLama(semua, k.id);
  const kolInfo = KOLOM.find((c) => c.id === kolomOf(k))!;
  const otomatis = akunDari({ ...k, akun: undefined, tayang: k.tayang === "owning" ? undefined : k.tayang }, saya);
  const akunTampil = akunDari(k, saya);

  /** Aksi status langsung tersimpan, lalu tampil pesan + tombol urungkan. */
  const terapkan = (nk: Konten, teks: string) => {
    setInfo({ teks, lama: k });
    setK(nk);
    onSave(nk);
    setJadwal(null);
    setKomen("");
  };
  const kabar = (nk: Konten) => `Status sekarang: ${beres(nk) ? "Selesai" : `${langkahOf(nk)?.nama}${nk.revisi ? " (revisi)" : ""}`}`;
  const lanjut = (teks: string, extra?: Partial<Konten>) => {
    const nk = maju(k, teks, extra);
    terapkan(nk, kabar(nk));
  };
  const revisi = () => {
    const nk = mintaRevisi(k, komen.trim() || undefined);
    terapkan(nk, kabar(nk));
  };
  const setuju = () => {
    const nk = disetujui(k, komen.trim() || undefined);
    terapkan(nk, kabar(nk));
  };
  const siapPosting = () => {
    if (!jadwal?.date) return;
    const ex = { date: jadwal.date, jam: jadwal.jam || undefined };
    const teks = `Jadwal posting ${tglPendek(jadwal.date)}${jadwal.jam ? `, jam ${jadwal.jam}` : ""}`;
    if (l?.id === "posting") return terapkan({ ...k, ...ex, fu: catat(k, teks) }, teks);
    const nk = k.menunggu ? disetujui(k, komen.trim() || undefined, ex) : maju(k, "Video siap diposting", ex);
    terapkan({ ...nk, fu: catat(nk, teks) }, kabar(nk));
  };
  const konfirmasiSelesai = () => {
    if (!lk.link.trim()) return;
    const nk = maju(k, "Sudah terposting", { link: lk.link.trim(), link2: lk.link2.trim() || undefined, revisi: false });
    terapkan(nk, kabar(nk));
  };
  const mundur = () => {
    const nama = langkah[k.stage - 1]?.nama;
    const nk = pindahKe(k, k.stage - 1, `Mundur ke "${nama}"`);
    terapkan(nk, kabar(nk));
  };

  const tambahFu = () => {
    if (!fuBaru.trim()) return;
    const nk = { ...k, fu: [...(k.fu ?? []), { id: uid(), tgl: TODAY, jam: jamSekarang(), teks: fuBaru.trim() }] };
    setK(nk);
    if (edit) onSave(nk);
    setFuBaru("");
  };
  const hapusFu = (id: string) => {
    const nk = { ...k, fu: (k.fu ?? []).filter((x) => x.id !== id) };
    setK(nk);
    if (edit) onSave(nk);
  };
  /** Tombol cepat: gulir ke bagian itu (dan buka Info konten kalau perlu). */
  const lompat = (id: string, info = false, fokus?: string) => {
    if (info) setBukaInfo(true);
    setTimeout(() => {
      const el = document.getElementById(id);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (fokus) (el?.querySelector(`[aria-label="${fokus}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
    }, 60);
  };
  const perintah = () => perintahStoryline(k, { niche: nc ? `${nc.nama} (kata kunci: ${nc.kata.join(", ")})` : nicheNama, bio: mk.bio, pilar: pilarList.slice(0, 8), contoh: (k.gaya || "saya") === "saya" ? lama.filter((x) => pakai.includes(x.id)) : [] });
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

  /** AI menulis storyline baru, mengganti gaya, atau menulis ulang bagian yang diblok. Hasilnya saran dulu. */
  const jalankanAi = async (mode: ModeAi) => {
    if (!kunciGemini()) return setAi({ status: "kunci", mode });
    const [a, b] = pilih;
    const bagian = (k.naskah ?? "").slice(a, b);
    if (mode === "bagian" && !bagian.trim()) return;
    setAi({ status: "jalan", mode });
    try {
      const p = mode === "baru" ? perintah() : mode === "gaya" ? perintahGaya(k) : perintahBagian(k, bagian);
      const teks = (await tulisGemini(p)).replace(/\*\*/g, "").trim();
      // storyline pertama langsung masuk editor (bisa diurungkan); selebihnya jadi saran yang disimpan di tugas
      if (mode === "baru" && !(k.naskah ?? "").trim()) {
        setAi({ status: "diam" });
        setInfo({ teks: "Storyline dari AI sudah masuk ke editor.", lama: k });
        setK((x) => ({ ...x, naskah: teks, aiSaran: undefined }));
        return;
      }
      const saran = { mode, teks, rentang: mode === "bagian" ? ([a, b] as [number, number]) : undefined };
      setAi({ status: "hasil", ...saran });
      setK((x) => ({ ...x, aiSaran: saran }));
    } catch (x) {
      setAi({ status: "gagal", mode, pesan: x instanceof Error ? x.message : "Gemini belum bisa menulis. Coba lagi." });
    }
  };
  const terimaAi = () => {
    if (!ai.teks) return;
    const n = k.naskah ?? "";
    setK((x) => ({ ...x, naskah: ai.mode === "bagian" && ai.rentang ? n.slice(0, ai.rentang[0]) + ai.teks + n.slice(ai.rentang[1]) : ai.teks, aiSaran: undefined }));
    setAi({ status: "diam" });
    setPilih([0, 0]);
  };

  const unggahBrief = async (f: File) => {
    setBrief({ status: "jalan" });
    try {
      const teks = (await bacaBrief(f)).trim();
      if (!teks) throw new Error("Dokumen ini tidak berisi teks yang bisa dibaca.");
      setK((x) => {
        // ganti dokumen: hanya isi dokumen lama yang diganti, tulisan sendiri tetap
        const sendiri = (x.briefTeks ? (x.deskripsi ?? "").replace(x.briefTeks, "") : x.briefFile ? "" : x.deskripsi ?? "").trim();
        return { ...x, briefFile: f.name, briefTeks: teks, deskripsi: sendiri ? `${sendiri}\n\n${teks}` : teks };
      });
      setLipat((l) => ({ ...l, brief: teks.length > 400 }));
      setBrief({ status: "diam" });
    } catch (x) {
      setBrief({ status: "gagal", pesan: x instanceof Error ? x.message : "Dokumen tidak bisa dibaca." });
    }
  };

  const hapusBrief = () => {
    const sisa = (k.briefTeks ? (k.deskripsi ?? "").replace(k.briefTeks, "") : "").trim();
    terapkan({ ...k, briefFile: undefined, briefTeks: undefined, deskripsi: sisa || undefined }, `Dokumen ${k.briefFile} dan isinya dihapus dari brief.`);
  };

  const manualDocs = async () => {
    const ok = await salinKeDocs(k.title, (k.naskah ?? "").trim());
    setDocs({ status: "manual", pesan: ok ? "Storyline sudah disalin. Di tab Google Docs yang terbuka, tekan Ctrl/Cmd + V, lalu tempel link dokumennya di bawah." : "Tab Google Docs sudah dibuka. Salin storyline dari editor, tempel di sana, lalu tempel link dokumennya di bawah." });
  };
  /** Export ke Google Docs: langsung lewat Drive kalau akun Google sudah memberi izin, selain itu salin-tempel. */
  const eksporDoc = async () => {
    const teks = (k.naskah ?? "").trim();
    if (!teks) return;
    const token = tokenDrive(session);
    if (!token) return akunGoogle(session) && !demo ? setDocs({ status: "izin" }) : void manualDocs();
    setDocs({ status: "jalan" });
    try {
      const link = await eksporDocs(token, k.title, teks, k.docs);
      batalTunda();
      setK((x) => ({ ...x, docs: link, fu: catat(x, x.docs === link ? "Isi Google Docs diperbarui" : "Storyline diekspor ke Google Docs") }));
      setDocs({ status: "diam" });
      setSalin("Tersimpan di Google Docs. Link-nya ada di tugas ini.");
      setTimeout(() => setSalin(null), 3500);
    } catch (x) {
      batalTunda();
      setDocs(x instanceof IzinDrive ? { status: "izin", pesan: x.message } : { status: "gagal", pesan: x instanceof Error ? x.message : "Gagal mengekspor." });
    }
  };
  // kembali dari halaman izin Google: lanjutkan ekspor yang tadi diminta
  useEffect(() => {
    if (!open || !edit || !session || eksporTertunda() !== k.id) return;
    if (tokenDrive(session)) void eksporDoc();
    else {
      batalTunda();
      setDocs({ status: "izin", pesan: "Izin Google Drive belum diberikan." });
    }
  }, [open, session, k.id]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Brand yang diketik sama dengan kerja sama di Endorsement: langsung tersambung tanpa pilih manual. */
  const dealCocok = (brand: string) => {
    const b = brand.trim().toLowerCase();
    if (!b) return undefined;
    const dipakai = new Set(semua.filter((x) => x.id !== k.id && x.dealId).map((x) => x.dealId));
    const jarak = (d: Deal) => Math.abs(+new Date(d.postDate) - +new Date(TODAY));
    return deals.filter((d) => d.brand.trim().toLowerCase() === b && !dipakai.has(d.id) && d.konten !== "Posted").sort((x, y) => jarak(x) - jarak(y))[0];
  };
  /** Kerja sama yang sudah punya tugas lain di To-do list: tidak bisa dipilih lagi, cukup ubah tugas itu. */
  const tugasDari = (dealId: string) => semua.find((x) => x.id !== k.id && x.dealId === dealId);
  const dealBebas = deals.filter((d) => !tugasDari(d.id));
  const dealTerpakai = deals.filter((d) => tugasDari(d.id));
  const brandKetik = (k.brand ?? "").trim().toLowerCase();
  // brand yang diketik tidak punya kerja sama aktif yang bebas, tapi sudah punya tugas: arahkan ke tugas itu
  const tugasSama =
    !edit && !k.dealId && brandKetik && !dealCocok(brandKetik)
      ? dealTerpakai
          .filter((d) => d.brand.trim().toLowerCase() === brandKetik)
          .map((d) => tugasDari(d.id)!)
          .sort((x, y) => Number(x.stage >= ALUR.endorse.length) - Number(y.stage >= ALUR.endorse.length))[0]
      : undefined;
  /** Status awal dari Endorsement: sudah deal/invoice berarti langsung Tulis storyline. */
  const tahapDeal = (d: Deal) => {
    const i = (id: string) => idxLangkah("endorse", id);
    return d.konten === "Posted" ? ALUR.endorse.length : d.konten === "Approved" ? i("posting") : d.konten === "Draft" || d.konten === "Revisi" ? i("draft") : 0;
  };
  const pakaiDeal = (d: Deal) => setK((x) => ({ ...x, dealId: d.id, brand: d.brand, date: d.postDate, akun: x.akun || d.akun || undefined, stage: edit ? x.stage : tahapDeal(d) }));
  const isiBrand = (v: string) => {
    const d = !k.dealId ? dealCocok(v) : undefined;
    if (d) pakaiDeal(d);
    else set("brand", v || undefined);
  };

  const pilihJenis = (
    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <Segmented<Alur>
        label="Jenis konten"
        value={alur}
        onChange={(v) => {
          if (v === alur) return;
          if (edit && k.stage > 0 && !confirm("Ganti jenis konten? Statusnya mulai lagi dari Tulis storyline.")) return;
          setK((x) => ({ ...x, alur: v, stage: 0, v: VERSI_ALUR, menunggu: false, sejak: undefined, tenggat: undefined, revisi: false, dealId: v === "daily" ? undefined : x.dealId, tayang: v === "daily" && x.tayang === "owning" ? undefined : x.tayang }));
        }}
        options={[{ value: "daily", label: "Non-endorse" }, { value: "endorse", label: "Endorse" }]}
      />
      <p className="text-[12px] text-ink-2">{e ? "Konten dari brand: storyline, approval brand, take, edit, kirim draft, posting." : "Konten sendiri: storyline, take, edit, posting."}</p>
    </div>
  );

  const isiJudul = (
    <>
      {!edit && (
        <Field label="Judul *" className="col-span-2">
          <input className={inputCls} value={k.title} onChange={(ev) => set("title", ev.target.value)} placeholder={e ? "mis. Reels Kopi Kerja" : "mis. Hair oil part 8"} autoFocus />
        </Field>
      )}
      {e && (
        <>
          <Field label={kunci ? "Brand · dari Endorsement" : "Brand *"} className="col-span-2 sm:col-span-1">
            <input className={inputCls} list="brand-list" disabled={kunci} value={k.brand ?? ""} onChange={(ev) => isiBrand(ev.target.value)} placeholder="mis. Kopi Kerja" />
            <datalist id="brand-list">{Array.from(new Set(deals.map((d) => d.brand))).map((b) => <option key={b} value={b} />)}</datalist>
          </Field>
          <div className="col-span-2 sm:col-span-1">
            <span className="mb-1 block text-[12px] font-medium text-ink-2">Kerja sama di Endorsement</span>
            {deal ? (
              <div className="flex min-h-[42px] items-center gap-2 rounded-xl bg-hl-soft px-3 py-2 text-[13px]">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: HIJAU }} />
                <span className="min-w-0 flex-1">{deal.items.map((i) => i.desc).join(", ")} · <b className="tnum">{rupiah(subtotal(deal.items))}</b></span>
                <button type="button" onClick={() => { setK((x) => ({ ...x, dealId: undefined })); setBuka(false); }} className="shrink-0 text-[12px] font-semibold text-link">Lepas</button>
              </div>
            ) : dealBebas.length ? (
              <select
                className={inputCls}
                value=""
                onChange={(ev) => {
                  const d = dealBebas.find((x) => x.id === ev.target.value);
                  if (d) pakaiDeal(d);
                }}
              >
                <option value="">Belum terhubung (masih nego)</option>
                {[...dealBebas].sort((a, b) => Number(b.brand === k.brand) - Number(a.brand === k.brand)).map((d) => (
                  <option key={d.id} value={d.id}>{d.brand} · {d.items.map((i) => i.desc).join(", ")} · {tglPendek(d.postDate)}</option>
                ))}
                {dealTerpakai.length > 0 && (
                  <optgroup label="Sudah ada di To-do list">
                    {dealTerpakai.map((d) => (
                      <option key={d.id} value={d.id} disabled>{d.brand} · {d.items.map((i) => i.desc).join(", ")}</option>
                    ))}
                  </optgroup>
                )}
              </select>
            ) : deals.length ? (
              <p className="flex min-h-[42px] items-center rounded-xl bg-hl-soft px-3 py-2 text-[12px] text-ink-2">Semua kerja sama sudah punya tugas di To-do list. Ubah langsung tugasnya di tabel.</p>
            ) : (
              <p className="flex min-h-[42px] items-center rounded-xl bg-hl-soft px-3 text-[12px] text-ink-2">Belum ada. Catat di Endorsement setelah deal.</p>
            )}
            {deal && !edit && <p className="mt-1 text-[11.5px] text-ink-2">Tersambung otomatis dari nama brand. Tanggal posting ikut tanggal di Endorsement.</p>}
          </div>
          {tugasSama && (
            <div className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-[var(--accent)] bg-accent-soft px-3 py-2.5">
              <p className="min-w-[200px] flex-1 text-[13px]">
                Kerja sama <b>{tugasSama.brand}</b> sudah punya tugas <b>“{tugasSama.title}”</b> di To-do list{tugasSama.asal === "Endorsement" ? ", dibuat otomatis saat kamu mencatatnya di Endorsement" : ""}. Cukup lanjutkan tugas itu supaya tidak dobel.
              </p>
              {onBuka && (
                <button type="button" className={btnCls} onClick={() => onBuka(tugasSama)}>
                  <Icon name="arrow" className="h-4 w-4 shrink-0" />Buka tugas itu
                </button>
              )}
            </div>
          )}
        </>
      )}
    </>
  );

  const pfVal = k.tayang === "mirror" ? "mirror" : k.platform;
  const pilihPf = (v: Platform | "mirror") =>
    setK((x) =>
      v === "mirror"
        ? { ...x, tayang: "mirror", platform: "tiktok", format: FORMAT.tiktok.includes(x.format as Format) ? x.format : "Video" }
        : { ...x, tayang: x.tayang === "mirror" ? undefined : x.tayang, platform: v, format: FORMAT[v].includes(x.format as Format) ? x.format : FORMAT[v][0] },
    );
  const isiAkun =
    k.tayang === "owning" ? (
      <Field label="Akun brand yang mengunggah" className="col-span-2 sm:col-span-1">
        <input className={inputCls} value={k.akun ?? ""} onChange={(ev) => set("akun", ev.target.value || undefined)} placeholder="@akunbrand" />
      </Field>
    ) : otomatis && (!k.akun || k.akun === otomatis) && !ubahAkun ? (
      <div className="col-span-2 sm:col-span-1">
        <span className="mb-1 block text-[12px] font-medium text-ink-2">Akun</span>
        <p className="flex min-h-[42px] flex-wrap items-center gap-x-2 rounded-xl bg-hl-soft px-3 py-2 text-[13.5px] font-semibold">
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{otomatis}</span>
          <button type="button" onClick={() => setUbahAkun(true)} className="text-[12px] font-semibold text-link">Ganti</button>
        </p>
        <p className="mt-1 text-[11.5px] text-ink-2">Otomatis dari akun yang tersambung ke dashboard.</p>
      </div>
    ) : (
      <Field label="Akun" className="col-span-2 sm:col-span-1">
        <input className={inputCls} value={k.akun ?? ""} onChange={(ev) => set("akun", ev.target.value || undefined)} placeholder={otomatis || "@akunmu"} />
        {otomatis ? (
          <button type="button" onClick={() => { set("akun", undefined); setUbahAkun(false); }} className="mt-1 block text-left text-[11.5px] font-semibold text-link">Pakai akun tersambung: {otomatis}</button>
        ) : (
          <span className="mt-1 block text-[11.5px] text-ink-2">Sambungkan TikTok/Instagram di <Link href="/impor" className="font-semibold text-link">Impor data</Link> supaya terisi sendiri.</span>
        )}
      </Field>
    );

  const isiTayang = (
    <>
      <div className="col-span-2">
        <span className="mb-1 block text-[12px] font-medium text-ink-2">Platform</span>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Platform">
          {PILIH_PF.map((p) => {
            const on = pfVal === p.v;
            const mati = p.v === "mirror" && k.tayang === "owning";
            return (
              <button
                key={p.v}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={mati}
                onClick={() => pilihPf(p.v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-semibold disabled:opacity-40 ${on ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line hover:bg-hl-soft"}`}
              >
                {p.warna.map((w, i) => <span key={i} className="h-2 w-2 rounded-full ring-1 ring-white/60" style={{ background: w }} />)}
                {p.l}
              </button>
            );
          })}
        </div>
        {k.tayang === "mirror" && <p className="mt-1 text-[11.5px] text-ink-2">Video yang sama diunggah di TikTok dan Instagram. Link keduanya dicatat saat selesai.</p>}
      </div>
      {e && (
        <label className="col-span-2 flex items-start gap-2 text-[13px]">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--c1)]" checked={k.tayang === "owning"} disabled={k.tayang === "mirror"} onChange={(ev) => setK((x) => ({ ...x, tayang: ev.target.checked ? "owning" : undefined }))} />
          <span>
            <b>Owning</b>: video diserahkan dan diunggah di akun brand{k.tayang === "mirror" ? " (pilih satu platform dulu)" : ""}
          </span>
        </label>
      )}
      <Field label="Format" className="col-span-2 sm:col-span-1">
        <select className={inputCls} value={k.format} onChange={(ev) => set("format", ev.target.value as Format)}>
          {FORMAT[k.platform].map((f) => <option key={f}>{f}</option>)}
        </select>
      </Field>
      {isiAkun}
    </>
  );

  /** Saran "Kamis jam 18–21": isi jam mulai, dan hari Kamis terdekat kalau tanggal belum dikunci Endorsement. */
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
          {kunci ? "Tanggal posting · dari Endorsement" : "Tanggal posting"}
          {kunci && <button type="button" onClick={() => setBuka(true)} className="font-semibold text-link">Ubah</button>}
        </span>
        <input type="date" aria-label="Tanggal posting" disabled={kunci} className={inputCls} value={k.date} onChange={(ev) => set("date", ev.target.value)} />
        {deal && buka && <p className="mt-1 text-[11px] text-ink-2">Tanggal di Endorsement ikut berubah.</p>}
      </div>
      <Field label="Jam unggah">
        <JamInput value={k.jam} onChange={(v) => set("jam", v)} />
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
  const LANGKAH_BARU = ["Jenis & judul", "Platform & akun", "Jadwal"];
  const cekStep = (i: number) => {
    if (i >= 1 && !k.title.trim()) return "Judul wajib diisi.";
    if (i >= 1 && e && !k.brand?.trim()) return "Isi nama brand untuk konten endorse.";
    return null;
  };
  useEffect(() => {
    if (!edit && err && !cekStep(step + 1)) setErr(null);
  }, [k.title, k.brand]); // eslint-disable-line react-hooks/exhaustive-deps
  const keStep = (i: number) => {
    const x = cekStep(i);
    setErr(x);
    if (!x) setStep(i);
  };
  const ringkas = [k.title.trim(), e && k.brand, k.tayang === "mirror" ? "TikTok + Instagram" : PLATFORM_LABEL[k.platform], k.format].filter(Boolean).join(" · ");
  const stepper = (
    <>
      <ol className="mb-4 grid grid-cols-3 gap-2" aria-label="Langkah">
        {LANGKAH_BARU.map((n, i) => (
          <li key={n}>
            <button type="button" onClick={() => keStep(i)} aria-current={i === step ? "step" : undefined} className="block w-full text-left">
              <span className={`block h-1.5 rounded-full ${i <= step ? "bg-[var(--btn)]" : "bg-[var(--grid)]"}`} />
              <span className={`mt-1.5 block text-[11.5px] font-semibold leading-tight ${i === step ? "" : "text-ink-2"}`}>{i + 1}. {n}</span>
            </button>
          </li>
        ))}
      </ol>
      {step > 0 && ringkas && <p className="mb-3 rounded-xl bg-hl-soft px-3 py-2 text-[12.5px] font-semibold [overflow-wrap:anywhere]">{ringkas}</p>}
      {step === 0 && (
        <>
          {pilihJenis}
          <div className="grid grid-cols-2 gap-3">{isiJudul}</div>
        </>
      )}
      {step === 1 && <div className="grid grid-cols-2 gap-3">{isiTayang}</div>}
      {step === 2 && (
        <>
          <div className="grid grid-cols-2 gap-3">{isiJadwal}</div>
          <p className="mt-4 rounded-xl bg-hl-soft px-3 py-2.5 text-[12.5px] text-ink-2">
            Status awal: <b className="text-ink">{langkah[k.stage]?.nama ?? "Selesai"}</b>. Brief, storyline dengan AI, dan Google Docs ada di detail tugas setelah dibuat.
          </p>
        </>
      )}
    </>
  );

  // ===== isi panel status (detail) =====
  const id = l?.id;
  const hariDi = k.sejak ? Math.max(0, selisihHari(k.sejak, TODAY)) : 0;
  const macet = macetHari(k);
  const adaStoryline = !!(k.naskah?.trim() || k.docs);
  const sisa = selisihHari(TODAY, k.date);
  const linkLabel = (f: "link" | "link2") => (k.tayang === "owning" ? "Link postingan di akun brand" : k.tayang === "mirror" ? (f === "link" ? "Link TikTok" : "Link Instagram") : `Link video ${PLATFORM_LABEL[k.platform]}`);
  const linkContoh = (f: "link" | "link2") => (f === "link2" || k.platform === "instagram" ? "https://www.instagram.com/reel/…" : "https://www.tiktok.com/@kamu/video/…");
  const ket = "text-[13px] leading-relaxed text-ink-2";
  const baris = "mt-3 flex flex-wrap gap-2";

  const formJadwal = jadwal && (
    <div className="rounded-xl bg-hl-soft p-3">
      <p className="text-[13.5px] font-semibold">{id === "posting" ? "Ubah jadwal posting" : "Kapan video ini diposting?"}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Field label="Tanggal">
          <input type="date" className={inputCls} value={jadwal.date} onChange={(ev) => setJadwal({ ...jadwal, date: ev.target.value })} />
        </Field>
        <Field label="Jam">
          <JamInput value={jadwal.jam || undefined} onChange={(v) => setJadwal({ ...jadwal, jam: v ?? "" })} />
        </Field>
      </div>
      {deal && <p className="mt-1.5 text-[11.5px] text-ink-2">Tanggal posting di Endorsement ikut berubah.</p>}
      <div className={baris}>
        <button type="button" className={`${btnCls} ${kecil}`} disabled={!jadwal.date} onClick={siapPosting}><Icon name="check" className="h-4 w-4 shrink-0" />Konfirmasi jadwal</button>
        <button type="button" className={`${btnGhost} ${kecil}`} onClick={() => setJadwal(null)}>Batal</button>
      </div>
    </div>
  );

  const inputLink = (f: "link" | "link2", nilai: string, ubah: (v: string) => void) => (
    <Field label={linkLabel(f)} className="mt-2">
      <input type="url" className={inputCls} value={nilai} onChange={(ev) => ubah(ev.target.value)} placeholder={linkContoh(f)} />
    </Field>
  );

  const isiStatus = tuntas ? (
    <div>
      {inputLink("link", k.link ?? "", (v) => set("link", v || undefined))}
      {k.tayang === "mirror" && inputLink("link2", k.link2 ?? "", (v) => set("link2", v || undefined))}
      {k.link &&
        (post ? (
          <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-hl-soft p-2.5 text-center sm:grid-cols-4">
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
  ) : jadwal ? (
    formJadwal
  ) : id === "storyline" ? (
    <>
      <p className={ket}>
        {e && !adaStoryline
          ? "Tulis storyline dulu di bagian Storyline di bawah (bisa dibantu AI). Setelah ada, tombol Kirim storyline ke brand muncul di sini."
          : e
            ? `Storyline sudah ada. Kirim ke brand${k.docs ? " (link Google Docs-nya bisa disalin di bawah)" : ", sebaiknya lewat Google Docs supaya brand bisa komentar"}, lalu konfirmasi di sini.`
            : "Tulis rencana kontennya di bagian Storyline. Kalau sudah siap, lanjut take konten."}
      </p>
      <div className={baris}>
        {!k.naskah?.trim() && <button type="button" className={`${btnGhost} ${kecil}`} onClick={() => lompat("bag-story", false, "Isi storyline")}>Tulis storyline</button>}
        {e && k.docs && <button type="button" className={`${btnGhost} ${kecil}`} onClick={() => kopi(k.docs!, "Link Google Docs disalin. Tempel di chat ke brand.")}>Salin link Google Docs</button>}
        {(!e || adaStoryline) && (
          <button type="button" className={`${btnCls} ${kecil}`} onClick={() => lanjut(e ? "Storyline dikirim ke brand" : "Storyline selesai")}>
            <Icon name={e ? "send" : "arrow"} className="h-4 w-4 shrink-0" />{aksiBerikut(k)}
          </button>
        )}
      </div>
    </>
  ) : l?.tunggu ? (
    <>
      <p className={ket}>
        {id === "kirim-sl" ? "Storyline" : "Draft video"} dikirim {k.sejak ? tglPendek(k.sejak) : ""}
        {hariDi ? `, sudah ${hariDi} hari menunggu balasan brand.` : ", hari ini."}
        {hariDi >= 2 ? " Coba follow up lewat chat." : ""}
      </p>
      <Field label="Catatan revisi dari brand (kalau ada)" className="mt-2.5">
        <textarea className={`${inputCls} min-h-[72px] [field-sizing:content]`} value={komen} onChange={(ev) => setKomen(ev.target.value)} placeholder={id === "kirim-sl" ? "mis. Hook diganti, sebut promo 10%" : "mis. Musik diganti, logo tampil lebih lama"} />
      </Field>
      <div className={baris}>
        <button type="button" className={`${btnGhost} ${kecil}`} onClick={revisi}>{id === "kirim-sl" ? "Revisi storyline" : "Revisi"}</button>
        {id === "kirim-sl" ? (
          <button type="button" className={`${btnCls} ${kecil}`} onClick={setuju}><Icon name="arrow" className="h-4 w-4 shrink-0" />Take konten</button>
        ) : (
          <button type="button" className={`${btnCls} ${kecil}`} onClick={() => setJadwal({ date: k.date, jam: k.jam ?? "" })}><Icon name="calendar" className="h-4 w-4 shrink-0" />Video siap diposting</button>
        )}
      </div>
      <p className="mt-2 text-[11.5px] text-ink-2">
        {id === "kirim-sl" ? "Revisi storyline: kembali ke Tulis storyline dengan tanda revisi." : "Revisi: kembali ke Edit draft video dengan tanda revisi."} Catatannya tersimpan di aktivitas.
      </p>
    </>
  ) : id === "take" ? (
    <>
      <p className={ket}>Ambil semua footage-nya. Kalau take sudah selesai, konfirmasi supaya status pindah ke {langkah[k.stage + 1]?.nama}.</p>
      <div className={baris}>
        <button type="button" className={`${btnCls} ${kecil}`} onClick={() => lanjut("Take konten selesai")}><Icon name="arrow" className="h-4 w-4 shrink-0" />{aksiBerikut(k)}</button>
      </div>
    </>
  ) : id === "draft" ? (
    <>
      <p className={ket}>{e ? "Edit videonya. Kalau draft sudah dikirim ke brand, konfirmasi di sini." : "Edit videonya. Kalau sudah siap, atur kapan diposting."}</p>
      <div className={baris}>
        {e ? (
          <button type="button" className={`${btnCls} ${kecil}`} onClick={() => lanjut("Draft dikirim ke brand")}><Icon name="send" className="h-4 w-4 shrink-0" />Kirim draft ke brand</button>
        ) : (
          <button type="button" className={`${btnCls} ${kecil}`} onClick={() => setJadwal({ date: k.date, jam: k.jam ?? "" })}><Icon name="calendar" className="h-4 w-4 shrink-0" />Video siap diposting</button>
        )}
      </div>
    </>
  ) : id === "posting" ? (
    <>
      <p className="text-[13.5px]">
        Jadwal tayang <b>{tgl(k.date)}{k.jam ? `, jam ${k.jam}` : ""}</b>
        <span className="text-ink-2"> · {sisa > 0 ? `${sisa} hari lagi` : sisa === 0 ? "hari ini" : `lewat ${-sisa} hari`} · </span>
        <button type="button" className="font-semibold text-link" onClick={() => setJadwal({ date: k.date, jam: k.jam ?? "" })}>Ubah</button>
      </p>
      <p className="mt-1 text-[12.5px] text-ink-2">{sisa > 0 ? "Sudah terposting lebih cepat? Tempel link videonya untuk konfirmasi." : "Sudah terposting? Tempel link videonya untuk konfirmasi selesai."} Postingan dari sinkron akun juga tersambung sendiri.</p>
      {inputLink("link", lk.link, (v) => setLk((x) => ({ ...x, link: v })))}
      {k.tayang === "mirror" && inputLink("link2", lk.link2, (v) => setLk((x) => ({ ...x, link2: v })))}
      <div className={baris}>
        <button type="button" className={`${btnCls} ${kecil}`} disabled={!lk.link.trim()} onClick={konfirmasiSelesai}><Icon name="check" className="h-4 w-4 shrink-0" />Konfirmasi selesai</button>
      </div>
    </>
  ) : null;

  // warna status sama dengan label di tabel: biru dikerjakan, kuning menunggu brand, merah telat, hijau selesai
  const warnaStatus = tuntas ? HIJAU : macet > 0 || telatHari(k) > 0 ? MERAH : k.menunggu ? KUNING : "#3e7bfa";
  const panelStatus = (
    <div className="rounded-2xl border p-4 sm:p-5" style={{ background: tint(warnaStatus, 9), borderColor: tint(warnaStatus, 35) }}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-2">
        <span className="flex items-center gap-1.5 font-bold uppercase tracking-wide" style={{ color: `color-mix(in oklab, ${warnaStatus} 60%, var(--ink))` }}>
          <span className="h-2 w-2 rounded-full" style={{ background: warnaStatus }} />
          Status sekarang
        </span>
        <span className="tnum">{tuntas ? `Semua ${langkah.length} langkah selesai` : `Langkah ${k.stage + 1} dari ${langkah.length}`}</span>
        {k.menunggu && (
          <span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: `color-mix(in oklab, ${KUNING} 22%, var(--card))`, color: `color-mix(in oklab, ${KUNING} 40%, var(--ink))` }}>
            Menunggu brand{hariDi ? ` · ${hariDi} hari` : ""}
          </span>
        )}
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--grid)]">
        <motion.div className="h-full rounded-full" style={{ background: warnaStatus }} initial={false} animate={{ width: `${(Math.min(k.stage + 0.5, langkah.length) / langkah.length) * 100}%` }} transition={{ type: "spring", stiffness: 140, damping: 20 }} />
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.p key={`${k.stage}-${k.revisi}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className="mt-3 flex flex-wrap items-center gap-2 font-display text-[26px] font-bold leading-tight">
          {tuntas ? "Selesai 🎉" : l?.nama}
          {k.revisi && !tuntas && <span className="rounded-md px-2 py-0.5 text-[12px] font-bold" style={{ background: tint("var(--c2)", 25) }}>Revisi</span>}
        </motion.p>
      </AnimatePresence>
      {macet > 0 ? (
        <p className="mt-2 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold" style={{ background: tint(MERAH, 14), color: `color-mix(in oklab, ${MERAH} 70%, var(--ink))` }}>
          {pesanMacet(k, macet)}. Batasnya {l?.maks} hari, segera kerjakan.
        </p>
      ) : (
        !tuntas && l?.maks && <p className="mt-1 text-[12px] text-ink-2">Hari ke-{hariDi + 1} dari maksimal {l.maks} hari.</p>
      )}
      <div className="mt-3">{isiStatus}</div>
      <AnimatePresence>
        {info && (
          <motion.div key={info.teks + k.stage} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 flex flex-wrap items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px]" style={{ background: tint(HIJAU, 14) }} role="status">
            <span style={{ color: HIJAU }} aria-hidden>✓</span>
            <span className="flex-1">{info.teks}</span>
            <button type="button" onClick={() => { setK(info.lama); onSave(info.lama); setInfo(null); }} className="font-semibold text-link">Urungkan</button>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] font-semibold">
        <button type="button" onClick={() => setSemuaLangkah((v) => !v)} className="text-link">{semuaLangkah ? "Sembunyikan alur" : `Lihat alur ${langkah.length} langkah`}</button>
        {k.stage > 0 && <button type="button" onClick={mundur} className="text-ink-2 hover:text-ink">‹ Mundur ke {langkah[k.stage - 1]?.nama}</button>}
        {deal && (
          <Link href={`/cuan?deal=${deal.id}`} className="flex items-center gap-1 text-link">
            Invoice {deal.brand} di Endorsement <Icon name="arrow" className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      {semuaLangkah && (
        <ol className="mt-2 space-y-0.5">
          {[...langkah.map((x) => x.nama), "Selesai"].map((nama, i) => {
            const now = i === k.stage;
            const done = i < k.stage;
            return (
              <li key={nama} aria-current={now ? "step" : undefined} className={`flex items-center gap-2.5 rounded-lg px-2 py-1 text-[13px] ${now ? "bg-hl-soft font-bold" : ""}`}>
                <span
                  className="tnum grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 text-[10px] font-bold"
                  style={done ? { background: HIJAU, borderColor: HIJAU, color: "#fff" } : now ? { background: "var(--c1)", borderColor: "var(--c1)", color: "var(--on-c1)" } : { borderColor: "var(--line)", color: "var(--ink-2)" }}
                >
                  {done ? "✓" : i + 1}
                </span>
                <span className={`flex-1 ${done ? "text-ink-2" : ""}`}>{nama}</span>
                {now && <span className="text-[10.5px] font-bold uppercase tracking-wide text-link">Sekarang</span>}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );

  // ===== storyline =====
  const gayaNow = k.gaya || "saya";
  const namaGaya = GAYA.find((g) => g.v === gayaNow)?.l.toLowerCase() ?? "pilihanmu";
  const adaPilih = pilih[1] > pilih[0] && !!(k.naskah ?? "").slice(pilih[0], pilih[1]).trim();
  const jalan = ai.status === "jalan";
  const kata = (k.naskah ?? "").trim() ? (k.naskah ?? "").trim().split(/\s+/).length : 0;

  const bagianStoryline = (
    <Bagian id="bag-story" ikon="file" judul="Storyline">
      {/* brief */}
      <div className="rounded-xl border border-line p-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="flex-1 text-[13.5px] font-semibold">{e ? "Brief dari brand" : "Ide & brief"}</p>
          {!k.briefFile && (
            <button type="button" className={`${btnGhost} !px-3 !py-1.5 !text-[12.5px]`} disabled={brief.status === "jalan"} onClick={() => fileBrief.current?.click()}>
              {brief.status === "jalan" ? "Membaca dokumen…" : "Unggah dokumen brief"}
            </button>
          )}
        </div>
        {k.briefFile && (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-hl-soft px-3 py-2 text-[12.5px]">
            <Icon name="file" className="h-4 w-4 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold [overflow-wrap:anywhere]">{k.briefFile}</span>
              <span className="text-[11.5px] text-ink-2">{brief.status === "jalan" ? "Membaca dokumen baru…" : "Isinya sudah masuk ke kotak brief di bawah"}</span>
            </span>
            <button type="button" className="font-semibold text-link disabled:opacity-40" disabled={brief.status === "jalan"} onClick={() => fileBrief.current?.click()}>Ganti</button>
            <button type="button" className="font-semibold text-ink-2 hover:text-ink disabled:opacity-40" disabled={brief.status === "jalan"} onClick={hapusBrief}>Hapus</button>
          </div>
        )}
        {brief.status === "gagal" && <p className="mt-1.5 text-[12.5px] font-semibold" style={{ color: MERAH }} role="alert">{brief.pesan}</p>}
        <div className="mt-2 flex gap-2">
          <input type="url" aria-label="Link brief" className={inputCls} value={k.briefLink ?? ""} onChange={(ev) => set("briefLink", ev.target.value.trim() || undefined)} placeholder="Link brief (Drive, Docs, Notion)" />
          {k.briefLink && <a href={k.briefLink} target="_blank" rel="noreferrer" className={`${btnGhost} shrink-0 !px-3`}>Buka ↗</a>}
        </div>
        {lipat.brief && k.deskripsi ? (
          <TeksRingkas teks={k.deskripsi} onBuka={() => setLipat((l) => ({ ...l, brief: false }))} />
        ) : (
          <>
            <textarea aria-label="Isi brief" className={`${inputCls} mt-2 min-h-[90px] [field-sizing:content]`} value={k.deskripsi ?? ""} onChange={(ev) => set("deskripsi", ev.target.value || undefined)} placeholder={e ? "Isi brief: poin wajib, larangan, tagar, durasi… (terisi sendiri dari dokumen yang diunggah)" : "Poin isi, urutan adegan…"} />
            {(k.deskripsi?.length ?? 0) > 400 && <button type="button" className="mt-1 text-[12px] font-semibold text-link" onClick={() => setLipat((l) => ({ ...l, brief: true }))}>Ringkas tampilan</button>}
          </>
        )}
        <p className="mt-1 text-[11.5px] text-ink-2">Dokumen bisa .docx, .pdf, .txt, atau screenshot brief. PDF dan gambar dibaca dengan Gemini.</p>
      </div>

      {/* gaya tulisan */}
      <div className="mt-3">
        <p className="mb-1.5 text-[12px] font-medium text-ink-2">Gaya tulisan AI</p>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Gaya tulisan">
          {GAYA.map((g) => {
            const on = !gayaLain && gayaNow === g.v;
            return (
              <button key={g.v} type="button" role="radio" aria-checked={on} onClick={() => { setGayaLain(false); set("gaya", g.v === "saya" ? undefined : g.v); }} className={`rounded-full border px-3 py-1.5 text-[12.5px] font-semibold ${on ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line hover:bg-hl-soft"}`}>
                {g.l}
              </button>
            );
          })}
          <button type="button" role="radio" aria-checked={gayaLain} onClick={() => { setGayaLain(true); set("gaya", ""); }} className={`rounded-full border px-3 py-1.5 text-[12.5px] font-semibold ${gayaLain ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line hover:bg-hl-soft"}`}>
            Tulis sendiri
          </button>
        </div>
        {gayaLain ? (
          <input className={`${inputCls} mt-2`} value={k.gaya ?? ""} onChange={(ev) => set("gaya", ev.target.value)} placeholder="mis. seperti kakak ke adik, banyak analogi, kalimat pendek" autoFocus />
        ) : (
          <p className="mt-1 text-[11.5px] text-ink-2">{gayaKet(k.gaya)}</p>
        )}
        {!gayaLain && gayaNow === "saya" &&
          (lama.length > 0 ? (
            <div className="mt-2">
              <p className="text-[11.5px] font-semibold text-ink-2">Naskah lama yang ditiru gayanya</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {lama.map((x) => {
                  const on = pakai.includes(x.id);
                  return (
                    <button key={x.id} type="button" aria-pressed={on} onClick={() => setPakai((p) => (on ? p.filter((y) => y !== x.id) : [...p, x.id]))} className={`rounded-full border px-2.5 py-1 text-left text-[12px] font-semibold ${on ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line bg-card"}`}>
                      {on ? "✓ " : ""}{x.title}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="mt-1 text-[11.5px] text-ink-2">Belum ada naskah lama. Setelah beberapa storyline tersimpan, AI meniru gayamu dari sana.</p>
          ))}
      </div>

      {/* editor */}
      <div className="mt-3 overflow-hidden rounded-2xl border border-line">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-hl-soft px-2.5 py-2">
          <button type="button" className={`${btnCls} !px-3 !py-1.5 !text-[12.5px]`} disabled={jalan} onClick={() => jalankanAi("baru")}>
            <Icon name="spark" className="h-4 w-4 shrink-0" />{jalan && ai.mode === "baru" ? "Menulis…" : k.naskah?.trim() ? "Tulis ulang dari brief" : "Tulis dengan AI"}
          </button>
          {!!k.naskah?.trim() && (
            <>
              <button type="button" className={`${btnGhost} !px-3 !py-1.5 !text-[12.5px]`} disabled={jalan} onClick={() => jalankanAi("gaya")}>{jalan && ai.mode === "gaya" ? "Mengubah…" : `Ubah ke gaya ${namaGaya}`}</button>
              <button type="button" className={`${btnGhost} !px-3 !py-1.5 !text-[12.5px] disabled:opacity-40`} disabled={jalan || !adaPilih} onClick={() => jalankanAi("bagian")} title="Blok sebagian teks dulu">
                {jalan && ai.mode === "bagian" ? "Menulis ulang…" : "Perbaiki bagian terpilih"}
              </button>
            </>
          )}
          <button type="button" className="ml-auto px-1 text-[12px] font-semibold text-link" onClick={() => { const p = perintah(); void kopi(p, "Perintah disalin. Tempel di ChatGPT, Gemini, atau Claude, lalu tempel hasilnya di editor."); setAi({ status: "salin", teks: p }); }}>Pakai AI milikmu</button>
        </div>
        <div className="bg-[color-mix(in_oklab,var(--grid)_55%,var(--card))] p-2 sm:p-4">
          {lipat.naskah && k.naskah ? (
            <div className="mx-auto max-w-[680px]">
              <TeksRingkas teks={k.naskah} onBuka={() => setLipat((l) => ({ ...l, naskah: false }))} tinggi="max-h-[220px]" />
            </div>
          ) : (
          <textarea
            aria-label="Isi storyline"
            className="mx-auto block min-h-[300px] w-full max-w-[680px] resize-y rounded-lg bg-card px-4 py-5 text-[16px] leading-[1.75] text-ink shadow-[0_1px_3px_rgba(0,0,0,.1)] outline-none [field-sizing:content] focus:ring-2 focus:ring-[var(--c1)] sm:px-10 sm:py-8 sm:text-[14.5px]"
            value={k.naskah ?? ""}
            onChange={(ev) => set("naskah", ev.target.value || undefined)}
            onSelect={(ev) => setPilih([ev.currentTarget.selectionStart, ev.currentTarget.selectionEnd])}
            placeholder={"JUDUL:\nHOOK (0-3 detik):\nSCENE 1: Visual … | Ucapan …\nCTA:\nCAPTION:"}
          />
          )}
        </div>
        <p className="border-t border-line px-3 py-1.5 text-[11.5px] text-ink-2">
          {kata > 120 && !lipat.naskah && <button type="button" className="mr-2 font-semibold text-link" onClick={() => setLipat((l) => ({ ...l, naskah: true }))}>Ringkas tampilan</button>}
          {kata} kata{adaPilih ? ` · ${(k.naskah ?? "").slice(pilih[0], pilih[1]).trim().split(/\s+/).length} kata terpilih` : ""} · Blok sebagian teks lalu klik <b>Perbaiki bagian terpilih</b> untuk ditulis ulang AI.
        </p>
      </div>

      {ai.status === "kunci" && (
        <div className="mt-3 rounded-xl border border-line p-3">
          <p className="text-[12.5px]">AI di sini memakai <b>kunci Gemini gratis milikmu</b>. Kunci hanya disimpan di perangkat ini.</p>
          <a href={AI_STUDIO} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[12.5px] font-semibold text-link">Ambil kunci gratis di Google AI Studio ↗</a>
          <div className="mt-2 flex gap-2">
            <input className={inputCls} type="password" autoComplete="off" value={kunciAi} onChange={(ev) => setKunciAi(ev.target.value)} placeholder="Tempel kunci di sini" aria-label="Kunci Gemini" />
            <button
              type="button"
              className={`${btnCls} shrink-0 !py-2`}
              disabled={!kunciAi.trim()}
              onClick={async () => {
                const salah = await tesKunciGemini(kunciAi);
                if (salah) return setAi({ ...ai, status: "kunci", pesan: salah });
                simpanKunciGemini(kunciAi);
                setKunciAi("");
                void jalankanAi(ai.mode ?? "baru");
              }}
            >
              <Icon name="save" className="h-4 w-4 shrink-0" />Simpan & tulis
            </button>
          </div>
          {ai.pesan && <p className="mt-1.5 text-[12px]" style={{ color: MERAH }}>{ai.pesan}</p>}
        </div>
      )}
      {ai.status === "salin" && (
        <div className="mt-3 rounded-xl border border-line p-3">
          <p className="text-[13px] font-semibold">Pakai ChatGPT, Claude, atau Gemini milikmu</p>
          <p className="mt-0.5 text-[12px] text-ink-2">Perintah lengkap (brief, gaya tulisan, contoh naskahmu) sudah disalin. Buka aplikasinya, tempel, lalu salin jawabannya ke editor di atas. Tidak perlu kunci API.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[["ChatGPT", "https://chatgpt.com/"], ["Claude", "https://claude.ai/new"], ["Gemini", "https://gemini.google.com/app"]].map(([n, u]) => (
              <a key={n} href={u} target="_blank" rel="noreferrer" className={`${btnGhost} ${kecil}`}>Buka {n} ↗</a>
            ))}
            <button type="button" className="px-1 text-[12.5px] font-semibold text-ink-2 hover:text-ink" onClick={() => setAi({ status: "diam" })}>Tutup</button>
          </div>
          <details className="mt-2">
            <summary className="cursor-pointer text-[12px] font-semibold text-link">Lihat perintahnya (kalau tidak tersalin otomatis)</summary>
            <textarea readOnly aria-label="Perintah AI" className={`${inputCls} mt-1 min-h-[120px] text-[12.5px]`} value={ai.teks} onFocus={(ev) => ev.currentTarget.select()} />
          </details>
        </div>
      )}
      {ai.status === "gagal" && <p className="mt-3 text-[12.5px]" role="alert">{ai.pesan} Kamu tetap bisa pakai <b>Salin perintah AI</b>.</p>}
      {ai.status === "hasil" && ai.teks && (
        <div className="mt-3 rounded-xl border-2 p-3" style={{ borderColor: "var(--c1)" }}>
          <p className="flex items-center gap-1.5 text-[12.5px] font-bold"><Icon name="spark" className="h-4 w-4" />Saran AI · {ai.mode === "bagian" ? "bagian terpilih" : ai.mode === "gaya" ? `gaya ${namaGaya}` : "storyline dari brief"}</p>
          <p className="mt-0.5 text-[11.5px] text-ink-2">Tersimpan di tugas ini sampai kamu pakai atau buang, walau detailnya ditutup.</p>
          <p className="mt-1.5 max-h-[340px] overflow-y-auto whitespace-pre-wrap text-[13.5px] leading-relaxed">{ai.teks}</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button type="button" className={`${btnCls} ${kecil}`} onClick={terimaAi}><Icon name="check" className="h-4 w-4 shrink-0" />{ai.mode === "bagian" ? "Ganti bagian itu" : k.naskah?.trim() ? "Ganti storyline" : "Pakai storyline ini"}</button>
            <button type="button" className={`${btnGhost} ${kecil}`} onClick={() => jalankanAi(ai.mode ?? "baru")}>Coba lagi</button>
            <button type="button" className={`${btnGhost} ${kecil}`} onClick={() => { setAi({ status: "diam" }); set("aiSaran", undefined); }}>Buang</button>
          </div>
        </div>
      )}

      {/* Google Docs */}
      <div className="mt-3 rounded-xl border border-line p-3">
        <p className="text-[13.5px] font-semibold">Google Docs</p>
        {k.docs ? (
          <>
            <p className="mt-0.5 text-[12px] text-ink-2">Link tersimpan di tugas ini. Brand bisa memberi komentar revisi langsung di dokumennya.</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <a href={k.docs} target="_blank" rel="noreferrer" className={`${btnCls} ${kecil}`}><Icon name="link" className="h-4 w-4 shrink-0" />Buka Google Docs</a>
              <button type="button" className={`${btnGhost} ${kecil}`} onClick={() => kopi(k.docs!, "Link Google Docs disalin. Tempel di chat ke brand.")}>Salin link</button>
              {tokenDrive(session) && !!k.naskah?.trim() && <button type="button" className={`${btnGhost} ${kecil}`} disabled={docs.status === "jalan"} onClick={eksporDoc}>{docs.status === "jalan" ? "Memperbarui…" : "Perbarui isi dokumen"}</button>}
              <button type="button" className="px-1 text-[12.5px] font-semibold text-link" onClick={() => setUbahDocs((v) => !v)}>Ganti link</button>
            </div>
            {ubahDocs && <input type="url" aria-label="Link Google Docs" className={`${inputCls} mt-2`} value={k.docs} onChange={(ev) => set("docs", ev.target.value.trim() || undefined)} />}
          </>
        ) : (
          <>
            <p className="mt-0.5 text-[12px] text-ink-2">Export storyline ke Google Docs. Link dokumennya otomatis tersimpan di tugas ini.</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" className={`${btnCls} ${kecil}`} disabled={!k.naskah?.trim() || docs.status === "jalan"} onClick={eksporDoc}>
                <Icon name="upload" className="h-4 w-4 shrink-0" />{docs.status === "jalan" ? "Mengekspor…" : "Export ke Google Docs"}
              </button>
              {!k.naskah?.trim() && <span className="text-[12px] text-ink-2">Tulis storyline dulu.</span>}
            </div>
          </>
        )}
        {docs.status === "izin" && (
          <div className="mt-3 rounded-lg bg-hl-soft p-3 text-[12.5px]">
            <p>{docs.pesan ? `${docs.pesan} ` : ""}Supaya dokumennya langsung dibuat di Google Drive-mu, dashboard perlu izin <b>membuat file di Drive</b>. Izin ini hanya untuk file yang dibuat dari sini; file lain di Drive-mu tidak bisa dibuka. Kamu dibawa ke halaman Google lalu kembali ke tugas ini.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={`${btnCls} ${kecil}`} onClick={() => mintaIzinDrive(k.id)}><Icon name="arrow" className="h-4 w-4 shrink-0" />Lanjut ke Google</button>
              <button type="button" className={`${btnGhost} ${kecil}`} onClick={manualDocs}>Salin-tempel saja</button>
            </div>
          </div>
        )}
        {docs.status === "gagal" && (
          <div className="mt-3 text-[12.5px]" role="alert">
            <p>{docs.pesan}</p>
            <button type="button" className={`${btnGhost} ${kecil} mt-2`} onClick={manualDocs}>Salin-tempel saja</button>
          </div>
        )}
        {docs.status === "manual" && !k.docs && (
          <div className="mt-3">
            <p className="text-[12.5px]">{docs.pesan}</p>
            <input type="url" aria-label="Link Google Docs" className={`${inputCls} mt-2`} value={k.docs ?? ""} onChange={(ev) => set("docs", ev.target.value.trim() || undefined)} placeholder="Tempel link Google Docs: https://docs.google.com/document/…" />
            <p className="mt-1 text-[11.5px] text-ink-2">Di Google Docs klik <b>Bagikan</b>, ubah akses jadi <b>Siapa saja yang memiliki link</b> sebagai <b>Pemberi komentar</b>, lalu salin link-nya ke sini.</p>
          </div>
        )}
      </div>
    </Bagian>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={edit ? "Detail tugas" : "Tugas baru"}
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
        onSubmit={(ev) => {
          ev.preventDefault();
          if (!edit && step < 2) return keStep(step + 1);
          if (!k.title.trim()) return setErr("Judul wajib diisi.");
          if (e && !k.brand?.trim()) return setErr("Isi nama brand untuk konten endorse.");
          const fu = fuBaru.trim() ? [...(k.fu ?? []), { id: uid(), tgl: TODAY, teks: fuBaru.trim() }] : k.fu;
          onSave({ ...k, fu, id: k.id || uid(), title: k.title.trim(), v: VERSI_ALUR, sejak: k.sejak ?? TODAY });
          onClose();
        }}
      >
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (ev) => {
            const f = ev.target.files?.[0];
            ev.target.value = "";
            if (!f) return;
            setUnggah(true);
            try {
              set("sampul", await simpanGambar(await kecilkan(f), "sampul"));
              setErr(null);
            } catch {
              setErr("Gambar tidak bisa dibaca. Coba JPG atau PNG.");
            } finally {
              setUnggah(false);
            }
          }}
        />
        <input
          ref={fileBrief}
          type="file"
          accept=".docx,.pdf,.txt,.md,image/*,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          className="hidden"
          onChange={(ev) => {
            const f = ev.target.files?.[0];
            ev.target.value = "";
            if (f) void unggahBrief(f);
          }}
        />
        {!edit ? (
          stepper
        ) : (
          <div>
            {/* kepala: jenis (teks biasa), judul, lalu properti sebagai daftar baca saja */}
            <p className="text-[12.5px] text-ink-2">
              {e ? `Endorse${k.brand ? ` · ${k.brand}` : ""}` : "Konten non-endorse"}
              {k.asal ? ` · dari ${k.asal === "Cuan" ? "Endorsement" : k.asal}` : ""}
            </p>
            <textarea
              aria-label="Judul"
              rows={1}
              className="mt-0.5 w-full resize-none rounded-lg bg-transparent px-1 py-0.5 font-display text-[22px] font-bold leading-snug outline-none [field-sizing:content] hover:bg-hl-soft/60 focus:bg-hl-soft"
              value={k.title}
              onChange={(ev) => set("title", ev.target.value.replace(/\n/g, " "))}
              placeholder="Judul konten"
            />
            <dl className="mt-2 flex flex-wrap items-baseline gap-x-6 gap-y-1.5 text-[13px]">
              <div className="flex gap-1.5"><dt className="text-ink-2">Posting</dt><dd className="font-semibold">{tglPendek(k.date)}{k.jam ? `, ${k.jam.replace(":", ".")}` : ""}</dd></div>
              <div className="flex gap-1.5"><dt className="text-ink-2">Platform</dt><dd className="font-semibold">{labelTayang(k)}{k.tayang === "mirror" ? " (TikTok + IG)" : ""}</dd></div>
              {akunTampil && <div className="flex gap-1.5"><dt className="text-ink-2">Akun</dt><dd className="font-semibold">{akunTampil}</dd></div>}
              <div className="flex gap-1.5"><dt className="text-ink-2">Prioritas</dt><dd className="font-semibold">{PRIO.find((p) => p.v === k.prioritas)?.l ?? "Sedang"}</dd></div>
              <button type="button" className="text-[12.5px] font-semibold text-link" onClick={() => lompat("bag-info", true)}>Ubah info</button>
            </dl>

            <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,1fr)_280px]">
              <div className="min-w-0 space-y-6">
                {panelStatus}

                {bagianStoryline}

                <Bagian id="bag-lampiran" ikon="link" judul="Lampiran">
                  <div className="grid gap-3 sm:grid-cols-[96px_1fr]">
                    <div>
                      <span className="mb-1 block text-[12px] font-medium text-ink-2">Sampul</span>
                      <button type="button" onClick={() => file.current?.click()} disabled={unggah} className="relative block w-24" aria-label="Pilih gambar sampul">
                        <Sampul p={{ title: k.title || "Judul kontenmu", topic: k.title || "x", format: k.format ?? "Video", platform: k.platform, cover: k.sampul }} teks={false} className="aspect-[4/5] rounded-xl" />
                        <span className="absolute inset-x-1.5 bottom-1.5 rounded-md bg-black/60 py-0.5 text-center text-[11px] font-semibold text-white">{unggah ? "Mengunggah…" : k.sampul ? "Ganti" : "Upload"}</span>
                      </button>
                      {k.sampul && <button type="button" onClick={() => set("sampul", undefined)} className="mt-1 text-[11.5px] font-semibold text-link">Hapus</button>}
                    </div>
                    <Field label="Link referensi / inspirasi">
                      <div className="flex gap-2">
                        <input type="url" className={inputCls} value={k.referensi ?? ""} onChange={(ev) => set("referensi", ev.target.value || undefined)} placeholder="https://…" />
                        {k.referensi && <a href={k.referensi} target="_blank" rel="noreferrer" className={`${btnGhost} shrink-0 !px-3`} aria-label="Buka referensi">↗</a>}
                      </div>
                    </Field>
                  </div>
                </Bagian>

                <section id="bag-info" className="scroll-mt-4 rounded-2xl border border-line">
                  <button type="button" onClick={() => setBukaInfo((v) => !v)} aria-expanded={bukaInfo} className="flex w-full flex-wrap items-center gap-x-2.5 gap-y-0.5 px-4 py-3 text-left">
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
                    onChange={(ev) => setFuBaru(ev.target.value)}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" && !ev.shiftKey) {
                        ev.preventDefault();
                        tambahFu();
                      }
                    }}
                    placeholder={e ? "Tulis komentar, mis. sudah chat PIC di WA" : "Tulis komentar…"}
                    aria-label="Tulis komentar"
                  />
                  {fuBaru.trim() && <button type="button" className={`${btnCls} mt-2 !py-2`} onClick={tambahFu}><Icon name="save" className="h-4 w-4 shrink-0" />Simpan komentar</button>}
                  {/* timeline: garis vertikal, titik per kejadian, komentar sebagai balon */}
                  {nFu > 0 && (
                    <ol className="relative mt-4 space-y-3.5 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-[var(--line)]">
                      {[...(k.fu ?? [])].reverse().map((c) => {
                        const waktu = `${tglPendek(c.tgl)}${c.jam ? ` · ${c.jam.replace(":", ".")}` : ""}`;
                        return (
                          <li key={c.id} className="group relative pl-6">
                            <span
                              className={`absolute left-0 top-1 grid h-[15px] w-[15px] place-items-center rounded-full ring-4 ring-[var(--card)] ${c.auto ? "bg-[var(--c1)]" : "border-2 border-[var(--btn)] bg-[var(--card)]"}`}
                              aria-hidden
                            >
                              {c.auto && <span className="h-1.5 w-1.5 rounded-full bg-[var(--card)]" />}
                            </span>
                            <p className="text-[11px] text-ink-2">
                              {waktu} · {c.auto ? "aktivitas" : "komentar"}
                            </p>
                            {c.auto ? (
                              <p className="mt-0.5 text-[13px] font-medium leading-snug [overflow-wrap:anywhere]">{c.teks}</p>
                            ) : (
                              <div className="mt-1 flex items-start gap-1 rounded-xl rounded-tl-sm border border-line bg-hl-soft px-3 py-2">
                                <p className="min-w-0 flex-1 whitespace-pre-wrap text-[13px] [overflow-wrap:anywhere]">{c.teks}</p>
                                <button type="button" onClick={() => hapusFu(c.id)} className="px-1 text-[12px] text-ink-2 opacity-50 hover:opacity-100" aria-label="Hapus komentar">✕</button>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  )}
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
