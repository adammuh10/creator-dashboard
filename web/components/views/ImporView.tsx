"use client";

import { Icon } from "../ui/Icon";
import { DataPeriode } from "./DataPeriode";
import { IlUnggah } from "../ui/Ilustrasi";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { SumberData } from "./SumberData";
import { Card, CardHead } from "../ui/Card";
import { Toast, btnCls, btnGhost } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { HubungkanAkun } from "./HubungkanAkun";
import { PanduanScreenshot } from "./Kelengkapan";
import { PageHeader } from "./PageHeader";
import { useAuth } from "@/lib/auth";
import { tgl } from "@/lib/cuan";
import { useData, type ImpLog } from "@/lib/data-context";
import { AI_STUDIO, bacaGemini, kunciGemini, simpanKunciGemini, tesKunciGemini } from "@/lib/gemini";
import { analyze, gabungAud, mergeDaily, mergePosts, readFile, type Analisis, type ImpAud, type ImpDaily, type ImpPost } from "@/lib/importer";
import { AKUN, labelPeriode, selisihHari, tambahHari, type AkunKey, type AudMeta, type Periode } from "@/lib/periode";
import { PLATFORM_LABEL, PLATFORMS } from "@/lib/platforms";
import { bacaSS, dariTeksAI, isImage, ssEnabled, tentukanPeriode, terapkan, type Ekstrak, type Konteks, type Terapan } from "@/lib/screenshot";
import { perintahAI } from "@/lib/screenshot-prompt";
import { uid } from "@/lib/store";
import type { Platform } from "@/lib/types";

const TIKTOK_STUDIO = "https://www.tiktok.com/tiktokstudio/analytics";

const CARA: Record<Platform, { langkah: string[]; file: string }> = {
  tiktok: {
    langkah: [
      "Buka TikTok Studio di browser laptop: tiktok.com/tiktokstudio",
      "Masuk ke Analitik. Di tiap tab (Ikhtisar, Konten, Pengikut) klik Unduh data",
      "Pilih rentang tanggal terpanjang, lalu upload semua file sekaligus di sini",
    ],
    file: "Overview, Content, FollowerHistory, FollowerActivity, FollowerGender, FollowerTopTerritories (.xlsx / .csv)",
  },
  instagram: {
    langkah: ["Buka Meta Business Suite di browser: business.facebook.com", "Insight → Konten, pilih akun Instagram, klik Ekspor data", "Untuk audiens: Insight → Audiens → Ekspor"],
    file: "file .csv dari Meta Business Suite",
  },
  youtube: {
    langkah: ["Buka YouTube Studio → Analitik → Mode lanjutan", "Tab Konten → klik ikon unduh → CSV atau Excel", "Untuk audiens: tab Usia, Gender, Geografi → unduh"],
    file: "file .csv / .xlsx dari YouTube Studio",
  },
  facebook: {
    langkah: ["Buka Meta Business Suite di browser: business.facebook.com", "Insight → Konten, pilih Halaman Facebook, klik Ekspor data", "Untuk audiens: Insight → Audiens → Ekspor"],
    file: "file .csv dari Meta Business Suite",
  },
};

type Hasil = Analisis & { id: string; status: "tersimpan" | "dilewati" | "perlu-platform" | "gagal"; pesan?: string; catatan?: string[] };
/** Satu screenshot yang menunggu dicek. */
type Item = { id: string; nama: string; url?: string; e: Ekstrak | Error; ikut: boolean; platform?: Platform; rentang?: { days: number; end: string } };
type Cek = { items: Item[]; pilihan: Record<string, "ganti" | "biarkan"> };
type Isi = { posts: ImpPost[]; daily: ImpDaily[]; aud: ImpAud; audMeta: Partial<Record<Platform, AudMeta>>; periode: Periode[]; log: ImpLog[] };
type Cadangan = { user: string; label: string; at: string; d: Isi };

const UNDO = "cd-impor-undo";
const today = () => new Date().toLocaleDateString("sv-SE");
const JENIS: Record<Ekstrak["kind"], string> = { video: "Analitik satu video", posts: "Daftar postingan", account: "Angka akun", followers: "Followers & audiens", viewers: "Penonton", other: "Tidak dikenali" };

/** Platform belum pasti: tidak ada tulisan khas di layar dan pengguna belum memilih. */
const platformBelumPasti = (it: Item) => !(it.e instanceof Error) && !it.platform && !("bukti" in (it.e.platformDari as object));

/** Jalankan semua screenshot berurutan tanpa menyimpan apa pun: hasilnya untuk layar cek dan untuk disimpan. */
function rencanakan(cek: Cek, base: Konteks) {
  const kx: Konteks = { ...base, pilihan: cek.pilihan };
  // platform pilihan pengguna menang; rentang dihitung ulang karena angka kembar dicocokkan per platform
  // rentang pilihan pengguna juga menang, dan ikut jadi pembanding angka kembar screenshot lain
  const mentah = cek.items.flatMap((it): Ekstrak[] => {
    if (it.e instanceof Error) return [];
    const e: Ekstrak = it.platform ? { ...it.e, platform: it.platform, platformDari: "pengguna" } : it.e;
    if (!it.rentang) return [e];
    const { days, end } = it.rentang;
    return [{ ...e, period: { start: tambahHari(end, 1 - days), end, days, bukti: [], dipilih: true } }];
  });
  const siap = tentukanPeriode(mentah, base.periode, base.today);
  let u = 0;
  const baris = cek.items.map((it) => {
    if (it.e instanceof Error) return { it, e: null, t: { gagal: it.e.message } as Terapan, perlu: false };
    const e = siap[u++];
    const perlu = platformBelumPasti(it);
    if (!it.ikut) return { it, e, t: null, perlu: false };
    if (e.platform === "unknown") return { it, e, t: null, perlu };
    const t = terapkan(e, kx);
    if (!("gagal" in t)) {
      if (t.posts) kx.posts = mergePosts(kx.posts, t.posts);
      if (t.aud) kx.aud = { ...kx.aud, [t.platform]: gabungAud(kx.aud[t.platform], t.aud) };
      if (t.audMeta) kx.audMeta = { ...kx.audMeta, [t.platform]: t.audMeta };
      if (t.periode) kx.periode = t.periode;
    }
    return { it, e, t, perlu };
  });
  return { baris, akhir: kx };
}

/** Data yang sudah basi atau belum ada, dengan satu langkah untuk memperbaikinya. */
function perluDiperbarui(posts: ImpPost[], daily: ImpDaily[], aud: ImpAud, audMeta: Partial<Record<Platform, AudMeta>>, periode: Periode[], hariIni: string) {
  const out: { key: string; teks: string; sub: string; href?: string; ss?: boolean }[] = [];
  const ada = (p: Platform) => posts.some((x) => x.platform === p) || daily.some((x) => x.platform === p);
  if (ada("tiktok")) {
    const harian = daily.filter((d) => d.platform === "tiktok" && (d.views > 0 || d.interactions !== undefined)).map((d) => d.date).sort();
    const akhir = harian.at(-1);
    const telat = akhir ? selisihHari(hariIni, akhir) - 1 : 0;
    const pilih = [7, 28, 60, 365].find((n) => n >= telat + 1) ?? 365;
    if (!akhir)
      out.push({ key: "tt-harian", teks: "TikTok: belum ada angka views per hari", sub: "Unduh file Overview dan FollowerHistory dari TikTok Studio di laptop, rentang 60 hari, lalu upload di sini.", href: TIKTOK_STUDIO });
    else if (telat >= 3)
      out.push({ key: "tt-harian", teks: `TikTok: data harian berhenti di ${tgl(akhir)}`, sub: `${telat} hari terakhir masih kosong. Unduh Overview dan FollowerHistory dari TikTok Studio, pilih ${pilih} hari, lalu upload di sini.`, href: TIKTOK_STUDIO });
  }
  if (ada("instagram") || periode.some((p) => p.platform === "instagram")) {
    const m = audMeta.instagram;
    if (!m && !aud.instagram?.age?.length)
      out.push({ key: "ig-aud", teks: "Instagram: umur, gender, dan kota followers belum ada", sub: "Screenshot tab Audiens di Insight Instagram (HP), lalu upload di sini.", ss: true });
    else if (m && selisihHari(hariIni, m.asOf) > 30)
      out.push({ key: "ig-aud", teks: `Instagram: data audiens per ${tgl(m.asOf)}`, sub: "Sudah lebih dari sebulan. Screenshot ulang tab Audiens supaya terbaru.", ss: true });
    const akhir = periode.filter((p) => p.platform === "instagram").map((p) => p.end).sort().at(-1);
    if (!akhir)
      out.push({ key: "ig-akun", teks: "Instagram: angka total akun belum ada", sub: "Views, kunjungan profil, dan followers bersih. Screenshot halaman Insight → 30 hari terakhir, bagian atas yang ada tanggalnya ikut.", ss: true });
    else if (selisihHari(hariIni, akhir) > 14)
      out.push({ key: "ig-akun", teks: `Instagram: angka total akun terakhir sampai ${tgl(akhir)}`, sub: "Screenshot ulang Insight → 30 hari terakhir, bagian atas yang ada tanggalnya ikut.", ss: true });
  }
  return out;
}

export function ImporView() {
  const { demo, session } = useAuth();
  const { posts, daily, aud, log, setPosts, setDaily, setAud, setLog, periode, setPeriode, audMeta, setAudMeta } = useData();
  const [hasil, setHasil] = useState<Hasil[]>([]);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cara, setCara] = useState<Platform>("tiktok");
  const [konfirmasi, setKonfirmasi] = useState<Platform | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [ssOn, setSsOn] = useState(false);
  const [gemini, setGemini] = useState("");
  const [progres, setProgres] = useState<string | null>(null);
  const [cek, setCek] = useState<Cek | null>(null);
  /** screenshot yang menunggu cara baca (belum ada kunci Gemini) */
  const [tunda, setTunda] = useState<File[]>([]);
  const [undo, setUndo] = useState<Cadangan | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const user = session?.user.id ?? "demo";
  const hariIni = today();

  useEffect(() => {
    ssEnabled().then(setSsOn);
    setGemini(kunciGemini());
  }, []);
  useEffect(() => {
    try {
      const c = JSON.parse(localStorage.getItem(UNDO) ?? "null") as Cadangan | null;
      setUndo(c && c.user === user ? c : null);
    } catch {}
  }, [user]);
  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 3000);
  };

  /** Simpan keadaan sebelum impor supaya bisa dibatalkan satu klik (di perangkat ini). */
  const cadangkan = (label: string) => {
    const c: Cadangan = { user, label, at: new Date().toISOString(), d: { posts, daily, aud, audMeta, periode, log } };
    setUndo(c);
    try {
      localStorage.setItem(UNDO, JSON.stringify(c));
    } catch {}
  };
  const batalkan = () => {
    if (!undo) return;
    const d = undo.d;
    setPosts(() => d.posts);
    setDaily(() => d.daily);
    setAud(() => d.aud);
    setAudMeta(() => d.audMeta);
    setPeriode(() => d.periode);
    setLog(() => d.log);
    setUndo(null);
    setHasil([]);
    try {
      localStorage.removeItem(UNDO);
    } catch {}
    flash("Impor terakhir dibatalkan. Data kembali seperti sebelumnya.");
  };

  const simpanFile = (a: Analisis, platform: Platform) => {
    if (a.posts?.length) setPosts((l) => mergePosts(l, a.posts!.map((p) => ({ ...p, platform, k: p.k.replace(/^[^|]+/, platform) }))));
    if (a.daily?.length) setDaily((l) => mergeDaily(l, a.daily!.map((d) => ({ ...d, platform }))));
    if (a.aud) {
      // tab Penonton hanya ada di TikTok; platform lain menyimpannya sebagai audiens biasa
      const inc = platform === "tiktok" || !a.aud.penonton ? a.aud : { ...a.aud, ...a.aud.penonton, penonton: undefined };
      setAud((x) => ({ ...x, [platform]: gabungAud(x[platform], inc) }));
    }
    setLog((l) => [{ id: uid(), platform, file: a.file, kind: a.ringkas, rows: a.n, at: hariIni }, ...l].slice(0, 40));
  };
  const gagal = (file: string, pesan: string): Hasil => ({ file, platform: null, kind: "unknown", n: 0, ringkas: "", id: uid(), status: "gagal", pesan });

  /** Buka layar cek untuk hasil baca screenshot. Rentang ditentukan dari bukti, bukan dari urutan. */
  const bukaCek = (list: { nama: string; file?: File; e: Ekstrak | Error }[]) => {
    setCek((c) => {
      c?.items.forEach((it) => it.url && URL.revokeObjectURL(it.url));
      return {
        pilihan: {},
        items: list.map((x, i) => ({ id: uid(), nama: x.nama || `Screenshot ${i + 1}`, url: x.file ? URL.createObjectURL(x.file) : undefined, e: x.e, ikut: true })),
      };
    });
    setTimeout(() => document.getElementById("layar-cek")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };
  const tutupCek = () => {
    cek?.items.forEach((it) => it.url && URL.revokeObjectURL(it.url));
    setCek(null);
  };

  /** Baca screenshot: Gemini milik pengguna, atau server kalau aktif, atau tunggu pengguna memilih cara. */
  const bacaGambar = async (img: File[], kunci = gemini) => {
    if (demo) {
      setHasil((h) => [...img.map((f) => gagal(f.name, "Mode demo: screenshot tidak dibaca. Masuk dengan akunmu untuk memakai fitur ini.")), ...h]);
      return;
    }
    if (!kunci && !ssOn) {
      setTunda(img);
      setTimeout(() => document.getElementById("cara-baca")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
      return;
    }
    setBusy(true);
    let baca: (Ekstrak | Error)[];
    try {
      if (kunci) baca = await bacaGemini(img, hariIni, setProgres);
      else {
        baca = [];
        for (const [k, f] of img.entries()) {
          setProgres(`Membaca screenshot ${k + 1} dari ${img.length}…`);
          baca.push(await bacaSS(f).catch((e) => (e instanceof Error ? e : new Error("Screenshot belum bisa dibaca."))));
        }
      }
    } catch (e) {
      baca = img.map(() => (e instanceof Error ? e : new Error("Screenshot belum bisa dibaca.")));
    }
    setProgres(null);
    setBusy(false);
    setTunda([]);
    bukaCek(img.map((f, k) => ({ nama: f.name, file: f, e: baca[k] })));
  };

  const proses = async (files: FileList | File[]) => {
    const all = [...files];
    if (!all.length) return;
    const img = all.filter(isImage);
    const list = all.filter((f) => !isImage(f));
    const out: Hasil[] = [];
    if (list.length) {
      setBusy(true);
      const siap: { a: Analisis; p: Platform }[] = [];
      for (const f of list) {
        try {
          const a = analyze(f.name, await readFile(f));
          if (a.kind === "unknown" || !a.n) out.push({ ...a, id: uid(), status: "gagal", pesan: a.kind === "unknown" ? "Kolomnya belum dikenali. Kirim file ini ke tim kami supaya bisa didukung." : "Tidak ada baris yang bisa dibaca." });
          else if (!a.platform) out.push({ ...a, id: uid(), status: "perlu-platform" });
          else {
            siap.push({ a, p: a.platform });
            out.push({ ...a, id: uid(), status: "tersimpan" });
          }
        } catch (e) {
          out.push(gagal(f.name, e instanceof Error ? e.message : "File tidak bisa dibaca"));
        }
      }
      if (siap.length) {
        cadangkan(`${siap.length} file`);
        siap.forEach(({ a, p }) => simpanFile(a, p));
      }
      setBusy(false);
      setHasil((h) => [...out, ...h]);
      const ok = out.filter((x) => x.status === "tersimpan").length;
      if (ok) flash(demo ? "Mode demo: file terbaca, tapi grafik tetap memakai data contoh." : `${ok} file tersimpan. Dashboard sudah diperbarui.`);
    }
    if (img.length) await bacaGambar(img);
  };

  const pilihPlatform = (h: Hasil, p: Platform) => {
    cadangkan(h.file);
    simpanFile(h, p);
    setHasil((l) => l.map((x) => (x.id === h.id ? { ...x, platform: p, status: "tersimpan" } : x)));
  };

  const hapus = (p: Platform) => {
    if (konfirmasi !== p) {
      setKonfirmasi(p);
      setTimeout(() => setKonfirmasi(null), 4000);
      return;
    }
    setKonfirmasi(null);
    cadangkan(`hapus data ${PLATFORM_LABEL[p]}`);
    setPosts((l) => l.filter((x) => x.platform !== p));
    setDaily((l) => l.filter((x) => x.platform !== p));
    setAud((a) => {
      const n = { ...a };
      delete n[p];
      return n;
    });
    setPeriode((l) => l.filter((x) => x.platform !== p));
    setAudMeta((m) => {
      const n = { ...m };
      delete n[p];
      return n;
    });
    flash(`Data ${PLATFORM_LABEL[p]} dihapus`);
  };

  const rencana = useMemo(() => (cek ? rencanakan(cek, { posts, daily, aud, audMeta, periode, today: hariIni }) : null), [cek, posts, daily, aud, audMeta, periode, hariIni]);

  const simpanCek = () => {
    if (!rencana) return;
    const { akhir, baris } = rencana;
    const jadi = baris.flatMap(({ it, t }) => (t && !("gagal" in t) && t.status === "tersimpan" ? [{ it, t }] : []));
    if (jadi.length) {
      cadangkan(`${jadi.length} screenshot`);
      setPosts(() => akhir.posts);
      setAud(() => akhir.aud);
      setAudMeta(() => akhir.audMeta);
      setPeriode(() => akhir.periode);
      setLog((l) => [...jadi.map(({ it, t }) => ({ id: uid(), platform: t.platform, file: it.nama, kind: `screenshot: ${t.ringkas}`, rows: 1, at: hariIni })), ...l].slice(0, 40));
    }
    setHasil((h) => [
      ...baris.map(({ it, t }): Hasil =>
        !t ? { ...gagal(it.nama, "Tidak ikut disimpan."), status: "dilewati", ringkas: "Tidak ikut disimpan" } : "gagal" in t ? gagal(it.nama, t.gagal) : { file: it.nama, platform: t.platform, kind: "unknown", n: 1, ringkas: t.ringkas, id: uid(), status: t.status, catatan: t.catatan },
      ),
      ...h,
    ]);
    tutupCek();
    flash(jadi.length ? `${jadi.length} screenshot tersimpan. Dashboard sudah diperbarui.` : "Tidak ada data baru yang disimpan.");
  };

  const perlu = useMemo(() => (demo ? [] : perluDiperbarui(posts, daily, aud, audMeta, periode, hariIni)), [demo, posts, daily, aud, audMeta, periode, hariIni]);
  const tersimpan = hasil.some((h) => h.status === "tersimpan");
  const pilihFile = () => input.current?.click();

  return (
    <>
      <PageHeader title="Impor data" sub="Taruh file ekspor atau screenshot insight di satu tempat. Jenisnya dikenali sendiri, dan screenshot dicek dulu sebelum disimpan." />
      {demo && <p className="mb-3 rounded-xl border border-line bg-card px-3 py-2 text-[13px] text-ink">Mode demo: file bisa dicoba, tapi grafik tetap memakai data contoh.</p>}

      {perlu.length > 0 && (
        <Card className="mb-3">
          <CardHead title="Perlu diperbarui" sub="Lengkapi ini supaya angka di dashboard tidak bolong." />
          <ul className="divide-y divide-line">
            {perlu.map((x) => (
              <li key={x.key} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--c2)]" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold">{x.teks}</p>
                  <p className="text-[12.5px] text-ink-2">{x.sub}</p>
                </div>
                {x.href ? (
                  <a href={x.href} target="_blank" rel="noopener noreferrer" className={`${btnGhost} !px-3 !py-1.5 !text-[12.5px]`}>Buka TikTok Studio ↗</a>
                ) : (
                  <button type="button" onClick={pilihFile} className={`${btnGhost} !px-3 !py-1.5 !text-[12.5px]`}>Upload screenshot</button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Suspense fallback={null}>
        <HubungkanAkun onInfo={flash} />
      </Suspense>

      <motion.label
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          proses(e.dataTransfer.files);
        }}
        animate={{ scale: drag ? 1.01 : 1 }}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed bg-card px-5 py-8 text-center text-ink ${drag ? "border-accent bg-accent-soft" : "border-line hover:border-accent"}`}
      >
        <IlUnggah drag={drag} busy={busy} className="h-20 w-28 sm:h-24 sm:w-32" />
        <span className="font-display text-[21px] font-bold">{busy ? progres ?? "Membaca file…" : "Taruh file ekspor atau screenshot di sini"}</span>
        <span className="max-w-lg text-[13.5px] text-ink-2">File .xlsx/.csv dari laptop, atau screenshot insight dari HP. Boleh dicampur dan banyak sekaligus.</span>
        <span className={`${btnCls} mt-1`}>Pilih file</span>
        <input ref={input} id="impor-file" type="file" multiple accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/png,image/jpeg,image/webp,image/heic" className="hidden" onChange={(e) => { if (e.target.files) proses(e.target.files); e.target.value = ""; }} />
      </motion.label>
      {!demo && (
        <AturGemini
          kunci={gemini}
          tunda={tunda.length}
          onKunci={(k) => {
            setGemini(k);
            if (k && tunda.length) bacaGambar(tunda, k);
          }}
          onSalinTempel={() => document.getElementById("pakai-ai")?.querySelector("details")?.setAttribute("open", "")}
        />
      )}

      {cek && rencana && (
        <LayarCek
          cek={cek}
          rencana={rencana}
          onUbah={setCek}
          onBatal={tutupCek}
          onSimpan={simpanCek}
        />
      )}

      <AnimatePresence>
        {(hasil.length > 0 || undo) && !cek && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
            <Card>
              <CardHead
                title={hasil.length ? "Hasil impor" : "Impor terakhir"}
                sub={undo ? `Salah impor? Kembalikan data ke sebelum ${undo.label} (${new Date(undo.at).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}).` : undefined}
                right={
                  <div className="flex flex-wrap gap-2">
                    {undo && <button type="button" onClick={batalkan} className={btnGhost}>Batalkan impor ini</button>}
                    {tersimpan && !demo && <Link href="/ringkasan" className={btnCls}><Icon name="arrow" className="h-4 w-4 shrink-0" />Lihat Ringkasan</Link>}
                  </div>
                }
              />
              {hasil.length > 0 && (
                <ul className="divide-y divide-line">
                  {hasil.map((h) => (
                    <li key={h.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3 text-[13.5px]">
                      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-bold ${h.status === "tersimpan" ? "bg-accent text-on-accent" : "border-2 border-line text-ink-2"}`} aria-hidden>
                        {h.status === "tersimpan" ? "✓" : h.status === "gagal" ? "!" : h.status === "dilewati" ? "=" : "?"}
                      </span>
                      <span className="min-w-0 [overflow-wrap:anywhere] font-semibold" title={h.file}>{h.file}</span>
                      {h.platform && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11.5px] font-semibold text-link">{PLATFORM_LABEL[h.platform]}</span>}
                      <span className="min-w-0 flex-1 text-ink-2">{h.status === "gagal" ? h.pesan : h.status === "perlu-platform" ? `${h.ringkas}. File ini dari platform mana?` : h.ringkas}</span>
                      {!!h.catatan?.length && (
                        <ul className="w-full space-y-0.5 pl-9 text-[12.5px] text-ink-2">
                          {h.catatan.map((c) => <li key={c}>• {c}</li>)}
                        </ul>
                      )}
                      {h.status === "perlu-platform" && (
                        <span className="flex flex-wrap gap-1.5">
                          {PLATFORMS.map((p) => (
                            <button key={p} onClick={() => pilihPlatform(h, p)} className="rounded-lg border border-line px-2.5 py-1 text-[12.5px] font-semibold hover:border-accent">
                              {PLATFORM_LABEL[p]}
                            </button>
                          ))}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-3 grid gap-3 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHead title="Bantuan" sub="Buka yang kamu perlukan saja." />
          <div className="divide-y divide-line">
            <details className="group py-2.5">
              <summary className="cursor-pointer text-[14px] font-semibold">Cara mengambil file ekspor (laptop)</summary>
              <div className="mt-3">
                <div className="scroll-x -mx-1 px-1">
                  <Segmented<Platform> size="sm" label="Platform" value={cara} onChange={setCara} options={PLATFORMS.map((p) => ({ value: p, label: PLATFORM_LABEL[p] }))} />
                </div>
                <ol className="mt-3 space-y-2">
                  {CARA[cara].langkah.map((l, i) => (
                    <li key={l} className="flex gap-3 text-[13.5px]">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-[12px] font-bold text-on-accent">{i + 1}</span>
                      <span>{l}</span>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 rounded-xl bg-hl-soft p-3 text-[12.5px] text-ink-2">File yang dikenali: {CARA[cara].file}. Nama menu bisa sedikit berbeda tergantung versi aplikasi.</p>
              </div>
            </details>
            <details className="py-2.5">
              <summary className="cursor-pointer text-[14px] font-semibold">Halaman mana yang perlu di-screenshot (HP)</summary>
              <div className="mt-3">
                <p className="mb-2 rounded-xl bg-hl-soft p-3 text-[12.5px] text-ink-2">Satu periode per upload: pilih 30 hari, screenshot semuanya, upload. Baru ganti ke 60 hari. Ikutkan bagian atas yang ada tulisan tanggalnya.</p>
                <PanduanScreenshot />
              </div>
            </details>
            {!demo && (
              <div id="pakai-ai" className="scroll-mt-4">
                <details className="py-2.5">
                  <summary className="cursor-pointer text-[14px] font-semibold">Baca screenshot tanpa kunci (salin-tempel ke ChatGPT/Gemini/Claude)</summary>
                  <SalinTempel
                    onBaca={(teks) => {
                      let list: Ekstrak[];
                      try {
                        list = dariTeksAI(teks);
                      } catch (e) {
                        setHasil((h) => [gagal("Balasan AI", e instanceof Error ? e.message : "Tidak terbaca"), ...h]);
                        return false;
                      }
                      const foto = tunda.length === list.length ? tunda : [];
                      bukaCek(list.map((e, i) => ({ nama: foto[i]?.name ?? `Screenshot ${i + 1} (via AI-mu)`, file: foto[i], e })));
                      setTunda([]);
                      return true;
                    }}
                  />
                </details>
              </div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHead title="Data tersimpan" sub={demo ? "Mode demo" : "Di akunmu, bisa dihapus per platform"} />
          <ul className="divide-y divide-line">
            {PLATFORMS.map((p) => {
              const ps = posts.filter((x) => x.platform === p);
              const ds = daily.filter((x) => x.platform === p);
              const a = aud[p] ?? {};
              const bagian = [
                ps.length ? `${ps.length} postingan` : "",
                ds.some((d) => d.views) ? `views harian ${ds.filter((d) => d.views).length} hari` : "",
                ds.some((d) => d.followers) ? "riwayat followers" : "",
                a.active ? "jam aktif" : "",
                a.gender ? "gender" : "",
                a.age ? "umur" : "",
                a.countries ? "negara" : "",
                a.cities ? "kota" : "",
              ].filter(Boolean);
              if (!bagian.length && !periode.some((x) => x.platform === p)) return null;
              return (
                <li key={p} className="py-2.5 text-[13px]">
                  <div className="flex items-center gap-2">
                    <b>{PLATFORM_LABEL[p]}</b>
                    <button onClick={() => hapus(p)} className="ml-auto text-[12.5px] font-semibold text-link">{konfirmasi === p ? "Yakin? Klik lagi" : "Hapus"}</button>
                  </div>
                  <p className="text-ink-2">{bagian.join(" · ")}</p>
                  {periode.filter((x) => x.platform === p).sort((x, y) => (x.end === y.end ? x.days - y.days : y.end.localeCompare(x.end))).map((x) => (
                    <p key={x.id} className="mt-1 text-[12px] text-ink-2">
                      <span className="font-semibold text-ink">{labelPeriode(x)}</span> <span className="text-[11px]">({x.sinkron?.length ? "akun terhubung" : "screenshot"})</span>:{" "}
                      {(Object.keys(x.akun) as AkunKey[]).map((k) => `${AKUN[k]} ${x.akun[k]!.toLocaleString("id-ID")}`).join(" · ")}
                    </p>
                  ))}
                </li>
              );
            })}
          </ul>
          {!posts.length && !daily.length && !Object.keys(aud).length && !periode.length && <p className="text-[13px] text-ink-2">Belum ada data.</p>}
          {log.length > 0 && (
            <details className="mt-3 text-[13px]">
              <summary className="cursor-pointer font-semibold text-link">Riwayat impor ({log.length})</summary>
              <ul className="mt-2 space-y-1 text-ink-2">
                {log.map((h) => (
                  <li key={h.id} className="flex gap-2">
                    <span className="shrink-0">{tgl(h.at)}</span>
                    <span className="[overflow-wrap:anywhere]">{PLATFORM_LABEL[h.platform]} · {h.file}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Card>
      </div>
      <DataPeriode />
      <SumberData />
      <Toast text={toast} />
    </>
  );
}

/* ---------- Kunci Gemini milik pengguna ---------- */
function AturGemini({ kunci, tunda, onKunci, onSalinTempel }: { kunci: string; tunda: number; onKunci: (k: string) => void; onSalinTempel: () => void }) {
  const [buka, setBuka] = useState(false);
  const [isi, setIsi] = useState("");
  const [cekKunci, setCekKunci] = useState(false);
  const [salah, setSalah] = useState<string | null>(null);
  const terbuka = buka || tunda > 0;
  const simpan = async () => {
    setCekKunci(true);
    setSalah(null);
    const err = await tesKunciGemini(isi);
    setCekKunci(false);
    if (err) return setSalah(err);
    simpanKunciGemini(isi);
    setIsi("");
    setBuka(false);
    onKunci(isi.trim());
  };
  if (kunci && !buka)
    return (
      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-[12.5px] text-ink-2">
        <span className="h-2 w-2 rounded-full bg-[#30a46c]" aria-hidden />
        Screenshot dibaca otomatis oleh Gemini-mu (gratis).
        <button type="button" className="font-semibold text-link" onClick={() => setBuka(true)}>Ganti kunci</button>
        <button type="button" className="font-semibold text-link" onClick={() => { simpanKunciGemini(null); onKunci(""); }}>Hapus kunci</button>
      </p>
    );
  if (!terbuka)
    return (
      <p className="mt-2 px-1 text-[12.5px] text-ink-2">
        Mau screenshot langsung terbaca tanpa salin-tempel?{" "}
        <button type="button" className="font-semibold text-link" onClick={() => setBuka(true)}>Setel baca otomatis (gratis, ±1 menit)</button>
      </p>
    );
  return (
    <div id="cara-baca" className="mt-3 scroll-mt-4">
      <Card>
        <CardHead
          title={tunda ? `${tunda} screenshot menunggu dibaca` : "Baca screenshot otomatis (gratis)"}
          sub="Sekali setel, setelah itu cukup pilih screenshot. Memakai kuota gratis Gemini milikmu sendiri."
          right={!tunda && <button type="button" className="text-[12.5px] font-semibold text-link" onClick={() => setBuka(false)}>Tutup</button>}
        />
        <ol className="space-y-3 text-[13.5px]">
          <li className="flex gap-3">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-[12px] font-bold text-on-accent">1</span>
            <div>
              <p>Buka Google AI Studio, masuk dengan akun Google, klik <b>Create API key</b>, lalu salin kuncinya.</p>
              <a href={AI_STUDIO} target="_blank" rel="noopener noreferrer" className={`${btnGhost} mt-2 !px-3 !py-1.5 !text-[12.5px]`}>Buka Google AI Studio ↗</a>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-[12px] font-bold text-on-accent">2</span>
            <div className="min-w-0 flex-1">
              <p>Tempel kuncinya di sini.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  value={isi}
                  onChange={(e) => setIsi(e.target.value)}
                  placeholder="AQ.… atau AIza…"
                  autoComplete="off"
                  spellCheck={false}
                  className="min-w-0 flex-1 rounded-xl border border-line bg-card px-3 py-2 font-mono text-[13px] outline-none focus:border-accent"
                />
                <button type="button" className={btnCls} disabled={!isi.trim() || cekKunci} onClick={simpan}><Icon name="save" className="h-4 w-4 shrink-0" />{cekKunci ? "Mengecek…" : tunda ? "Simpan & baca" : "Simpan"}</button>
              </div>
              {salah && <p className="mt-1.5 text-[12.5px] font-semibold text-bad">{salah}</p>}
            </div>
          </li>
        </ol>
        <p className="mt-3 rounded-xl bg-hl-soft p-3 text-[12px] text-ink-2">
          Kunci disimpan di perangkat ini saja dan screenshot dikirim langsung dari browsermu ke Google, tidak lewat server kami. Di paket gratis, Google boleh memakai data yang dikirim untuk meningkatkan layanannya.
          {tunda > 0 && (
            <>
              {" "}Tidak mau pakai kunci?{" "}
              <button type="button" className="font-semibold text-link" onClick={onSalinTempel}>Pakai cara salin-tempel</button>.
            </>
          )}
        </p>
      </Card>
    </div>
  );
}

/* ---------- Angka yang terbaca: tampil apa adanya, bisa diubah sebelum disimpan ---------- */
type Sh = { label: string; pct: number };
const KAT_AUD: { k: "countries" | "cities" | "age" | "gender"; label: string; contoh: string }[] = [
  { k: "countries", label: "Negara", contoh: "Indonesia" },
  { k: "cities", label: "Kota", contoh: "Jakarta" },
  { k: "age", label: "Umur", contoh: "18-24" },
  { k: "gender", label: "Gender", contoh: "Perempuan" },
];
const persen = (x: number) => `${String(Math.round(x * 10) / 10).replace(".", ",")}%`;
const inputKecil = "w-full rounded-lg border border-line bg-card px-2 py-1.5 text-[13px] text-ink outline-none focus:border-accent";

function PeriksaAngka({ e, ubah, onUbah, onGanti }: { e: Ekstrak; ubah: boolean; onUbah: () => void; onGanti: (f: (e: Ekstrak) => Ekstrak) => void }) {
  const akun = (Object.keys(AKUN) as AkunKey[]).filter((k) => e.account[k] !== null);
  const aud = KAT_AUD.filter((c) => e.audience[c.k].length > 0);
  const baru = e.audience.newViewersPct;
  if (!akun.length && !aud.length && baru === null) return null;
  const setAud = (k: (typeof KAT_AUD)[number]["k"], list: Sh[]) => onGanti((x) => ({ ...x, audience: { ...x.audience, [k]: list } }));
  return (
    <div className="mt-2 rounded-xl border border-line p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] font-semibold text-ink-2">Yang terbaca dari screenshot</p>
        <button type="button" className="text-[12.5px] font-semibold text-link" onClick={onUbah} aria-expanded={ubah}>
          {ubah ? "Selesai" : "Ada yang salah? Ubah"}
        </button>
      </div>

      {!ubah ? (
        <dl className="mt-1.5 space-y-1 text-[12.5px]">
          {akun.map((k) => (
            <div key={k} className="flex gap-2">
              <dt className="w-28 shrink-0 text-ink-2">{AKUN[k]}</dt>
              <dd className="tnum min-w-0 font-semibold">{e.account[k]!.toLocaleString("id-ID")}</dd>
            </div>
          ))}
          {aud.map((c) => (
            <div key={c.k} className="flex gap-2">
              <dt className="w-28 shrink-0 text-ink-2">{c.label}{c.k === "cities" && e.audience.citiesOf ? ` di ${e.audience.citiesOf}` : ""}</dt>
              <dd className="min-w-0">{e.audience[c.k].map((x) => `${x.label} ${persen(x.pct)}`).join(" · ")}</dd>
            </div>
          ))}
          {baru !== null && (
            <div className="flex gap-2">
              <dt className="w-28 shrink-0 text-ink-2">Penonton baru</dt>
              <dd className="tnum font-semibold">{persen(baru)}</dd>
            </div>
          )}
        </dl>
      ) : (
        <div className="mt-2 space-y-3">
          {akun.length > 0 && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {akun.map((k) => (
                <label key={k} className="text-[11.5px] text-ink-2">
                  {AKUN[k]}
                  <input
                    type="number"
                    inputMode="numeric"
                    value={e.account[k] ?? ""}
                    onChange={(x) => {
                      const v = x.target.value === "" ? null : Number(x.target.value);
                      onGanti((y) => ({ ...y, account: { ...y.account, [k]: v } }));
                    }}
                    className={`mt-0.5 ${inputKecil}`}
                  />
                </label>
              ))}
            </div>
          )}
          {KAT_AUD.filter((c) => e.audience[c.k].length > 0 || aud.length > 0).map((c) => {
            const list = e.audience[c.k];
            return (
              <fieldset key={c.k}>
                <legend className="text-[12px] font-semibold">{c.label} <span className="font-normal text-ink-2">(persen)</span></legend>
                {c.k === "cities" && (
                  <label className="mt-1 flex items-center gap-1.5 text-[11.5px] text-ink-2">
                    Kota di negara
                    <input
                      value={e.audience.citiesOf ?? ""}
                      placeholder="kosongkan kalau untuk semua penonton"
                      onChange={(v) => onGanti((x) => ({ ...x, audience: { ...x.audience, citiesOf: v.target.value.trim() ? v.target.value : null } }))}
                      className={`min-w-0 flex-1 ${inputKecil}`}
                    />
                  </label>
                )}
                <ul className="mt-1 space-y-1.5">
                  {list.map((x, j) => (
                    <li key={j} className="flex items-center gap-1.5">
                      <input
                        aria-label={`${c.label} ${j + 1}`}
                        value={x.label}
                        onChange={(v) => setAud(c.k, list.map((y, i) => (i === j ? { ...y, label: v.target.value } : y)))}
                        className={`min-w-0 flex-1 ${inputKecil}`}
                      />
                      <input
                        aria-label={`Persen ${x.label || c.label}`}
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0"
                        max="100"
                        value={x.pct}
                        onChange={(v) => setAud(c.k, list.map((y, i) => (i === j ? { ...y, pct: v.target.value === "" ? 0 : Number(v.target.value) } : y)))}
                        className={`!w-20 shrink-0 ${inputKecil}`}
                      />
                      <button type="button" aria-label={`Hapus ${x.label || "baris"}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-2 hover:bg-hl-soft" onClick={() => setAud(c.k, list.filter((_, i) => i !== j))}>×</button>
                    </li>
                  ))}
                </ul>
                <button type="button" className="mt-1 text-[12px] font-semibold text-link" onClick={() => setAud(c.k, [...list, { label: "", pct: 0 }])}>+ Tambah {c.label.toLowerCase()}</button>
              </fieldset>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------- Pilih periode sendiri ---------- */
// pilihan rentang yang ada di aplikasinya masing-masing; tanggal akhir bawaan = kemarin (cara keduanya menghitung)
const PILIHAN_HARI: Partial<Record<Platform, number[]>> = { instagram: [7, 30, 180, 365, 730], tiktok: [7, 28, 60, 365] };

function PilihRentang({ platform, nilai, onPilih, onBatal }: { platform: Platform; nilai?: { days: number; end: string }; onPilih: (r: { days: number; end: string }) => void; onBatal?: () => void }) {
  const kemarin = tambahHari(today(), -1);
  const end = nilai?.end ?? kemarin;
  return (
    <div className="mt-2 border-t border-line pt-2">
      <p className="text-[12px] text-ink-2">Periode yang kamu pilih di {PLATFORM_LABEL[platform]} saat screenshot:</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5" role="group" aria-label="Pilih jumlah hari">
        {(PILIHAN_HARI[platform] ?? [7, 14, 28, 30, 60, 90]).map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={nilai?.days === n}
            onClick={() => onPilih({ days: n, end })}
            className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold ${nilai?.days === n ? "border-accent bg-accent text-on-accent" : "border-line bg-card text-ink hover:border-ink-2"}`}
          >
            {n} hari
          </button>
        ))}
      </div>
      {nilai && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
          <label className="flex items-center gap-1.5 text-ink-2">
            sampai
            <input
              type="date"
              value={end}
              max={today()}
              onChange={(x) => x.target.value && onPilih({ days: nilai.days, end: x.target.value })}
              className="rounded-lg border border-line bg-card px-2 py-1 text-ink"
            />
          </label>
          <span className="text-ink-2">{end === kemarin ? "(kemarin, bawaan aplikasi)" : ""}</span>
        </div>
      )}
      {onBatal && (
        <button type="button" className="mt-1.5 text-[12px] font-semibold text-link underline-offset-2 hover:underline" onClick={onBatal}>
          {nilai ? "Batal pilih" : "Batal"}
        </button>
      )}
    </div>
  );
}

/* ---------- Layar cek sebelum simpan ---------- */
function LayarCek({ cek, rencana, onUbah, onBatal, onSimpan }: { cek: Cek; rencana: ReturnType<typeof rencanakan>; onUbah: (c: Cek) => void; onBatal: () => void; onSimpan: () => void }) {
  const [ubah, setUbah] = useState<string | null>(null);
  const [pilihRentang, setPilihRentang] = useState<string | null>(null);
  const konflik = rencana.baris.filter((b) => b.t && !("gagal" in b.t) && b.t.konflik).length;
  const akanDisimpan = rencana.baris.filter((b) => b.t && !("gagal" in b.t) && b.t.status === "tersimpan").length;
  const perlu = rencana.baris.filter((b) => b.perlu && b.it.ikut).length;
  const setItem = (id: string, f: (it: Item) => Item) => onUbah({ ...cek, items: cek.items.map((it) => (it.id === id ? f(it) : it)) });
  const semuaJadi = (p: Platform) => onUbah({ ...cek, items: cek.items.map((it) => (platformBelumPasti(it) ? { ...it, platform: p } : it)) });
  return (
    <div id="layar-cek" className="mt-3 scroll-mt-4">
      <Card>
        <CardHead title="Cek dulu sebelum disimpan" sub="Belum ada yang tersimpan. Periksa periode dan angkanya; angka total akun hanya disimpan kalau periodenya terbukti dari screenshot." />
        {perlu >= 2 && (
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-bad p-2.5 text-[12.5px]">
            <span className="min-w-0 flex-1"><b>{perlu} screenshot belum pasti platformnya.</b> Semuanya dari:</span>
            {(["tiktok", "instagram"] as Platform[]).map((p) => (
              <button key={p} type="button" className={`${btnGhost} !px-3 !py-1.5 !text-[12.5px]`} onClick={() => semuaJadi(p)}>{PLATFORM_LABEL[p]}</button>
            ))}
          </div>
        )}
        <ul className="space-y-3">
          {rencana.baris.map(({ it, e: eP, t, perlu: belum }, i) => {
            const e = it.e instanceof Error ? null : it.e;
            const ok = t && !("gagal" in t) ? t : null;
            const dari = e?.platformDari;
            const pilih = it.platform ?? (dari && typeof dari === "object" && "bukti" in dari ? e!.platform : undefined);
            return (
              <li key={it.id} className={`rounded-2xl border p-3 ${belum && it.ikut ? "border-bad" : !t || "gagal" in t ? "border-line opacity-80" : ok?.konflik ? "border-bad" : "border-line"}`}>
                <div className="flex gap-3">
                  {it.url ? (
                    <a href={it.url} target="_blank" rel="noopener noreferrer" className="shrink-0" title="Lihat screenshot">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={it.url} alt={`Screenshot ${i + 1}`} className="h-24 w-14 rounded-lg border border-line object-cover object-top sm:h-32 sm:w-20" />
                    </a>
                  ) : (
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-hl-soft text-[13px] font-bold text-ink-2">{i + 1}</span>
                  )}
                  <div className="min-w-0 flex-1 text-[13px]">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <b className="[overflow-wrap:anywhere]">{it.nama}</b>
                      {e && e.kind !== "other" && (
                        <span className="inline-flex rounded-full border border-line p-0.5" role="group" aria-label={`Platform ${it.nama}`}>
                          {(["tiktok", "instagram"] as Platform[]).map((p) => (
                            <button
                              key={p}
                              type="button"
                              aria-pressed={pilih === p}
                              onClick={() => setItem(it.id, (y) => ({ ...y, platform: p }))}
                              className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${pilih === p ? "bg-accent text-on-accent" : "text-ink-2 hover:text-ink"}`}
                            >
                              {PLATFORM_LABEL[p]}
                            </button>
                          ))}
                        </span>
                      )}
                      {e && <span className="text-[12px] text-ink-2">{JENIS[e.kind]}</span>}
                      {e && (
                        <label className="ml-auto flex items-center gap-1.5 text-[12px] text-ink-2">
                          <input type="checkbox" checked={it.ikut} onChange={(x) => setItem(it.id, (y) => ({ ...y, ikut: x.target.checked }))} className="accent-[var(--btn)]" />
                          Ikut disimpan
                        </label>
                      )}
                    </div>

                    {e && e.kind !== "other" && it.ikut && (
                      <p className={`mt-1 text-[12px] ${belum ? "font-semibold text-bad" : "text-ink-2"}`}>
                        {it.platform
                          ? "Platform dipilih olehmu."
                          : dari && typeof dari === "object" && "bukti" in dari
                            ? `✓ Platform terbukti dari layar: ${dari.bukti.slice(0, 2).join(", ")}`
                            : `⚠ Platform belum pasti: tidak ada tulisan khas TikTok/Instagram yang terbaca${eP && eP.platform !== "unknown" ? ` (AI menebak ${PLATFORM_LABEL[eP.platform]})` : ""}. Pilih yang benar.`}
                      </p>
                    )}
                    {!t ? (
                      <p className="mt-1 text-ink-2">{it.ikut && belum ? "Pilih platform dulu untuk melihat angka yang terbaca." : "Tidak ikut disimpan."}</p>
                    ) : "gagal" in t ? (
                      <p className="mt-1 font-semibold text-bad">{t.gagal}</p>
                    ) : (
                      <>
                        {ok?.rentang && (
                          <div className="mt-1.5 rounded-lg bg-hl-soft px-2.5 py-1.5 text-[12.5px]">
                            {"tidak" in ok.rentang ? (
                              <p>
                                <b className="text-bad">⚠ Periode tidak terbukti</b>, angka total akun belum bisa disimpan. {ok.rentang.tidak} Pilih periodenya di bawah sesuai yang kamu pilih di aplikasi, atau screenshot ulang dengan bagian atas yang ada tanggalnya.
                              </p>
                            ) : (
                              <p className="flex flex-wrap items-baseline gap-x-1">
                                <b>{ok.rentang.kira ? "⚠ " : "✓ "}Periode {ok.rentang.label}</b>
                                <span className="text-ink-2">
                                  {ok.rentang.dipilih
                                    ? " · dipilih olehmu"
                                    : `${ok.rentang.bukti.length ? ` · bukti: ${ok.rentang.bukti.join(", ")}` : ""}${ok.rentang.kira ? ` · ${ok.rentang.kira}` : ""}`}
                                </span>
                                {!ok.rentang.dipilih && pilihRentang !== it.id && (
                                  <button type="button" className="font-semibold text-link underline-offset-2 hover:underline" onClick={() => setPilihRentang(it.id)}>
                                    Salah? Pilih sendiri
                                  </button>
                                )}
                              </p>
                            )}
                            {("tidak" in ok.rentang || ok.rentang.dipilih || pilihRentang === it.id) && (
                              <PilihRentang
                                platform={ok.platform}
                                nilai={it.rentang}
                                onPilih={(r) => setItem(it.id, (y) => ({ ...y, rentang: r }))}
                                onBatal={it.rentang || pilihRentang === it.id ? () => { setItem(it.id, (y) => ({ ...y, rentang: undefined })); setPilihRentang(null); } : undefined}
                              />
                            )}
                          </div>
                        )}
                        <p className="mt-1.5 text-ink">{ok!.ringkas}</p>
                        {ok!.catatan.length > 0 && (
                          <ul className="mt-1 space-y-0.5 text-[12px] text-ink-2">
                            {ok!.catatan.map((c) => <li key={c}>• {c}</li>)}
                          </ul>
                        )}
                        {ok?.konflik && (
                          <div className="mt-2 rounded-xl border border-bad p-2.5">
                            <p className="text-[12.5px]"><b>Angka berbeda dengan yang sudah tersimpan</b> untuk {ok.konflik.label}: {ok.konflik.beda.join(", ")}. Pakai yang mana?</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              <button type="button" className={`${btnCls} !px-3 !py-1.5 !text-[12.5px]`} onClick={() => onUbah({ ...cek, pilihan: { ...cek.pilihan, [ok.konflik!.id]: "ganti" } })}><Icon name="save" className="h-4 w-4 shrink-0" />Pakai angka baru</button>
                              <button type="button" className={`${btnGhost} !px-3 !py-1.5 !text-[12.5px]`} onClick={() => onUbah({ ...cek, pilihan: { ...cek.pilihan, [ok.konflik!.id]: "biarkan" } })}>Biarkan yang lama</button>
                            </div>
                          </div>
                        )}
                        {e && it.ikut && (
                          <PeriksaAngka
                            e={e}
                            ubah={ubah === it.id}
                            onUbah={() => setUbah(ubah === it.id ? null : it.id)}
                            onGanti={(f) => setItem(it.id, (y) => (y.e instanceof Error ? y : { ...y, e: f(y.e) }))}
                          />
                        )}
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {/* di HP menu bawah menutupi bagian paling bawah layar, jadi tombol simpan berhenti di atasnya */}
        <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 -mx-4 mt-3 flex flex-wrap items-center gap-2 border-t border-line bg-card px-4 pb-1 pt-3 sm:-mx-5 sm:px-5 lg:bottom-0">
          <p className="w-full min-w-0 text-[12.5px] text-ink-2 sm:w-auto sm:flex-1">
            {perlu ? <b className="text-bad">Pilih dulu platform untuk {perlu} screenshot.</b> : konflik ? <b className="text-bad">Pilih dulu {konflik} angka yang berbeda.</b> : `${akanDisimpan} dari ${cek.items.length} screenshot akan menyimpan data baru.`}
          </p>
          <button type="button" className={btnGhost} onClick={onBatal}>Batal</button>
          <button type="button" className={btnCls} disabled={perlu > 0 || konflik > 0 || !akanDisimpan} onClick={onSimpan}><Icon name="save" className="h-4 w-4 shrink-0" />Simpan ke dashboard</button>
        </div>
      </Card>
    </div>
  );
}

/* ---------- Salin-tempel ke AI milik pengguna ---------- */
const AI_GRATIS = [
  { nama: "ChatGPT", url: "https://chatgpt.com/" },
  { nama: "Gemini", url: "https://gemini.google.com/app" },
  { nama: "Claude", url: "https://claude.ai/new" },
];

function SalinTempel({ onBaca }: { onBaca: (teks: string) => boolean }) {
  const [teks, setTeks] = useState("");
  const [disalin, setDisalin] = useState(false);
  const salin = async () => {
    const p = perintahAI(today());
    try {
      await navigator.clipboard.writeText(p);
    } catch {
      const t = document.createElement("textarea");
      t.value = p;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setDisalin(true);
    setTimeout(() => setDisalin(false), 2500);
  };
  const tempel = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t.trim()) {
        setTeks(t);
        if (onBaca(t)) setTeks("");
      }
    } catch {
      document.getElementById("balasan-ai")?.focus();
    }
  };
  const no = (n: number) => <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-[12px] font-bold text-on-accent">{n}</span>;
  return (
    <ol className="mt-3 space-y-4 text-[13.5px]">
      <li className="flex gap-3">
        {no(1)}
        <div className="min-w-0 flex-1">
          <p>Salin perintah, buka AI-mu, tempel perintahnya, lampirkan semua screenshot, lalu kirim.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={btnCls} onClick={salin}><Icon name="copy" className="h-4 w-4 shrink-0" />{disalin ? "Tersalin ✓" : "Salin perintah"}</button>
            {AI_GRATIS.map((a) => (
              <a key={a.nama} href={a.url} target="_blank" rel="noopener noreferrer" className={btnGhost}>Buka {a.nama} ↗</a>
            ))}
          </div>
        </div>
      </li>
      <li className="flex gap-3">
        {no(2)}
        <div className="min-w-0 flex-1">
          <p>Salin seluruh balasan AI, lalu tekan Tempel. Hasilnya dicek dulu sebelum disimpan.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={btnCls} onClick={tempel}><Icon name="spark" className="h-4 w-4 shrink-0" />Tempel balasan AI</button>
          </div>
          <textarea
            id="balasan-ai"
            value={teks}
            onChange={(e) => setTeks(e.target.value)}
            rows={3}
            placeholder="atau tempel manual di sini"
            className="mt-2 w-full rounded-xl border border-line bg-card px-3 py-2 font-mono text-[12.5px] outline-none focus:border-accent"
          />
          {teks.trim() && <button type="button" className={`${btnGhost} mt-2`} onClick={() => onBaca(teks) && setTeks("")}>Cek hasilnya</button>}
        </div>
      </li>
    </ol>
  );
}
