"use client";

import { IlUnggah } from "../ui/Ilustrasi";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { Toast, btnCls, btnGhost } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { HubungkanAkun } from "./HubungkanAkun";
import { PanduanScreenshot } from "./Kelengkapan";
import { PageHeader } from "./PageHeader";
import { useAuth } from "@/lib/auth";
import { tgl } from "@/lib/cuan";
import { useData } from "@/lib/data-context";
import { analyze, mergeDaily, mergePosts, readFile, type Analisis } from "@/lib/importer";
import { PLATFORM_LABEL, PLATFORMS } from "@/lib/platforms";
import { bacaSS, dariTeksAI, isImage, ssEnabled, terapkan, warisiRentang, type Ekstrak, type Konteks } from "@/lib/screenshot";
import { AKUN, labelPeriode, type AkunKey } from "@/lib/periode";
import { perintahAI } from "@/lib/screenshot-prompt";
import { uid } from "@/lib/store";
import type { Platform } from "@/lib/types";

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

export function ImporView() {
  const { demo } = useAuth();
  const { posts, daily, aud, log, setPosts, setDaily, setAud, setLog, periode, setPeriode, audMeta, setAudMeta } = useData();
  const [hasil, setHasil] = useState<Hasil[]>([]);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cara, setCara] = useState<Platform>("tiktok");
  const [konfirmasi, setKonfirmasi] = useState<Platform | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [ssOn, setSsOn] = useState(false);
  const [progres, setProgres] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ssEnabled().then(setSsOn);
  }, []);
  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 3000);
  };

  const simpan = (a: Analisis, platform: Platform) => {
    if (a.posts?.length) setPosts((l) => mergePosts(l, a.posts!.map((p) => ({ ...p, platform, k: p.k.replace(/^[^|]+/, platform) }))));
    if (a.daily?.length) setDaily((l) => mergeDaily(l, a.daily!.map((d) => ({ ...d, platform }))));
    if (a.aud) setAud((x) => ({ ...x, [platform]: { ...x[platform], ...a.aud } }));
    setLog((l) => [{ id: uid(), platform, file: a.file, kind: a.ringkas, rows: a.n, at: new Date().toLocaleDateString("sv-SE") }, ...l].slice(0, 40));
  };

  const gagal = (file: string, pesan: string): Hasil => ({ file, platform: null, kind: "unknown", n: 0, ringkas: "", id: uid(), status: "gagal", pesan });

  /** Screenshot dibaca paralel (3 sekaligus), lalu diterapkan berurutan supaya pencocokan video memakai data terbaru. */
  const prosesGambar = async (img: File[]): Promise<Hasil[]> => {
    if (demo) return img.map((f) => gagal(f.name, "Mode demo: screenshot tidak dibaca. Masuk dengan akunmu untuk memakai fitur ini."));
    if (!ssOn) return img.map((f) => gagal(f.name, "Screenshot dibaca lewat AI-mu sendiri: pakai kotak “Baca screenshot pakai AI-mu” di bawah."));
    const baca: (Ekstrak | Error)[] = new Array(img.length);
    let selesai = 0;
    setProgres(`Membaca screenshot 0 dari ${img.length}…`);
    let i = 0;
    await Promise.all(
      Array.from({ length: Math.min(3, img.length) }, async () => {
        while (i < img.length) {
          const k = i++;
          baca[k] = await bacaSS(img[k]).catch((e) => (e instanceof Error ? e : new Error("Screenshot belum bisa dibaca.")));
          setProgres(`Membaca screenshot ${++selesai} dari ${img.length}…`);
        }
      }),
    );
    setProgres(null);
    const urut = warisiRentang(baca.filter((x): x is Ekstrak => !(x instanceof Error)));
    let u = 0;
    return terapkanSemua(img.map((f, k) => ({ nama: f.name, e: baca[k] instanceof Error ? baca[k] : urut[u++] })));
  };

  /** Terapkan hasil baca berurutan: tiap hasil dicek dengan data tersimpan plus hasil sebelumnya di batch yang sama. */
  const terapkanSemua = (list: { nama: string; e: Ekstrak | Error }[]): Hasil[] => {
    const kx: Konteks = { posts, daily, aud, audMeta, periode, today: new Date().toLocaleDateString("sv-SE") };
    return list.map(({ nama, e }) => {
      if (e instanceof Error) return gagal(nama, e.message);
      const t = terapkan(e, kx);
      if ("gagal" in t) return gagal(nama, t.gagal);
      if (t.posts) {
        const ps = t.posts;
        kx.posts = mergePosts(kx.posts, ps);
        setPosts((l) => mergePosts(l, ps));
      }
      if (t.aud) {
        const a = t.aud;
        kx.aud = { ...kx.aud, [t.platform]: { ...kx.aud[t.platform], ...a } };
        setAud((x) => ({ ...x, [t.platform]: { ...x[t.platform], ...a } }));
      }
      if (t.audMeta) {
        const m = t.audMeta;
        kx.audMeta = { ...kx.audMeta, [t.platform]: m };
        setAudMeta((x) => ({ ...x, [t.platform]: m }));
      }
      if (t.periode) {
        const p = t.periode;
        kx.periode = p;
        setPeriode(() => p);
      }
      if (t.status === "tersimpan")
        setLog((l) => [{ id: uid(), platform: t.platform, file: nama, kind: `screenshot: ${t.ringkas}`, rows: 1, at: kx.today }, ...l].slice(0, 40));
      return { file: nama, platform: t.platform, kind: "unknown", n: 1, ringkas: t.ringkas, id: uid(), status: t.status, catatan: t.catatan } as Hasil;
    });
  };

  const proses = async (files: FileList | File[]) => {
    const all = [...files];
    if (!all.length) return;
    const img = all.filter(isImage);
    const list = all.filter((f) => !isImage(f));
    setBusy(true);
    const out: Hasil[] = [];
    for (const f of list) {
      try {
        const a = analyze(f.name, await readFile(f));
        if (a.kind === "unknown" || !a.n) {
          out.push({ ...a, id: uid(), status: "gagal", pesan: a.kind === "unknown" ? "Kolomnya belum dikenali. Kirim file ini ke tim kami supaya bisa didukung." : "Tidak ada baris yang bisa dibaca." });
        } else if (!a.platform) {
          out.push({ ...a, id: uid(), status: "perlu-platform" });
        } else {
          simpan(a, a.platform);
          out.push({ ...a, id: uid(), status: "tersimpan" });
        }
      } catch (e) {
        out.push(gagal(f.name, e instanceof Error ? e.message : "File tidak bisa dibaca"));
      }
    }
    if (img.length) out.push(...(await prosesGambar(img)));
    setHasil((h) => [...out, ...h]);
    setBusy(false);
    const ok = out.filter((x) => x.status === "tersimpan").length;
    if (ok) flash(demo ? "Mode demo: file terbaca, tapi grafik tetap memakai data contoh." : `${ok} ${img.length && !list.length ? "screenshot" : "file"} tersimpan. Dashboard sudah diperbarui.`);
  };

  const pilihPlatform = (h: Hasil, p: Platform) => {
    simpan(h, p);
    setHasil((l) => l.map((x) => (x.id === h.id ? { ...x, platform: p, status: "tersimpan" } : x)));
  };

  const hapus = (p: Platform) => {
    if (konfirmasi !== p) {
      setKonfirmasi(p);
      setTimeout(() => setKonfirmasi(null), 4000);
      return;
    }
    setKonfirmasi(null);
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

  const tersimpan = hasil.some((h) => h.status === "tersimpan");

  return (
    <>
      <PageHeader title="Impor data" sub="Hubungkan akun supaya data masuk otomatis, atau upload file ekspor insight. Jenis file dikenali sendiri." />
      {demo && <p className="mb-3 rounded-xl border border-line bg-card px-3 py-2 text-[13px] text-ink">Mode demo: file bisa dicoba, tapi grafik tetap memakai data contoh.</p>}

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
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed bg-card px-5 py-10 text-center text-ink ${drag ? "border-accent bg-accent-soft" : "border-line hover:border-accent"}`}
      >
        <IlUnggah drag={drag} busy={busy} className="h-24 w-32 sm:h-28 sm:w-36" />
        <span className="font-display text-[22px] font-bold">{busy ? progres ?? "Membaca file…" : ssOn ? "Tarik file ekspor atau screenshot ke sini" : "Tarik semua file ekspor ke sini"}</span>
        <span className="max-w-lg text-[14px] text-ink-2">
          {ssOn
            ? "File .xlsx/.csv dari laptop, atau screenshot analitik dari HP. Boleh dicampur dan banyak sekaligus; jenisnya dikenali sendiri."
            : "TikTok, Instagram, YouTube, atau Facebook. Boleh banyak file sekaligus, format .xlsx atau .csv."}
        </span>
        <span className={`${btnCls} mt-2`}>Pilih file</span>
        <input ref={input} id="impor-file" type="file" multiple accept={`.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet${ssOn ? ",image/png,image/jpeg,image/webp,image/heic" : ""}`} className="hidden" onChange={(e) => { if (e.target.files) proses(e.target.files); e.target.value = ""; }} />
      </motion.label>

      <AnimatePresence>
        {hasil.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
            <Card>
              <CardHead
                title="Hasil impor"
                right={
                  tersimpan && !demo ? (
                    <div className="flex gap-2">
                      <Link href="/ringkasan" className={btnCls}>Lihat Ringkasan</Link>
                      <Link href="/audiens" className={btnGhost}>Audiens</Link>
                    </div>
                  ) : null
                }
              />
              <ul className="divide-y divide-line">
                <AnimatePresence initial={false}>
                  {hasil.map((h) => (
                    <motion.li key={h.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3 text-[13.5px]">
                      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-bold ${h.status === "tersimpan" ? "bg-accent text-on-accent" : "border-2 border-line text-ink-2"}`} aria-hidden>
                        {h.status === "tersimpan" ? "✓" : h.status === "gagal" ? "!" : h.status === "dilewati" ? "=" : "?"}
                      </span>
                      <span className="min-w-0 max-w-[260px] truncate font-semibold" title={h.file}>{h.file}</span>
                      {h.platform && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11.5px] font-semibold text-link">{PLATFORM_LABEL[h.platform]}</span>}
                      <span className="min-w-0 flex-1 text-ink-2">
                        {h.status === "gagal" ? h.pesan : h.status === "perlu-platform" ? `${h.ringkas}. File ini dari platform mana?` : h.ringkas}
                      </span>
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
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {ssOn && !demo && (
        <Card className="mt-3">
          <CardHead title="Cara screenshot dari HP" sub="Untuk data yang tidak ikut lewat login TikTok. Upload semua screenshot sekaligus di kotak atas." />
          <PanduanScreenshot />
        </Card>
      )}
      {!ssOn && !demo && (
        <BacaPakaiAI
          onSimpan={(teks) => {
            let list: Ekstrak[];
            try {
              list = dariTeksAI(teks);
            } catch (e) {
              setHasil((h) => [gagal("Balasan AI", e instanceof Error ? e.message : "Tidak terbaca"), ...h]);
              return false;
            }
            const out = terapkanSemua(list.map((e, i) => ({ nama: `Screenshot ${i + 1} (via AI-mu)`, e })));
            setHasil((h) => [...out, ...h]);
            const ok = out.filter((x) => x.status === "tersimpan").length;
            if (ok) flash(`${ok} screenshot tersimpan. Dashboard sudah diperbarui.`);
            return ok > 0;
          }}
        />
      )}

      <div className="mt-3 grid gap-3 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHead title="Cara mengambil file ekspor" sub="Lakukan di browser laptop; aplikasi HP biasanya tidak bisa ekspor" />
          <div className="scroll-x -mx-1 px-1">
            <Segmented<Platform> size="sm" label="Platform" value={cara} onChange={setCara} options={PLATFORMS.map((p) => ({ value: p, label: PLATFORM_LABEL[p] }))} />
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={cara} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3">
              <ol className="space-y-2">
                {CARA[cara].langkah.map((l, i) => (
                  <li key={l} className="flex gap-3 text-[14px]">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-[12px] font-bold text-on-accent">{i + 1}</span>
                    <span>{l}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-3 rounded-xl bg-hl-soft p-3 text-[12.5px] text-ink-2">File yang dikenali: {CARA[cara].file}. Nama menu bisa sedikit berbeda tergantung versi aplikasi.</p>
            </motion.div>
          </AnimatePresence>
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
                      <span className="font-semibold text-ink">{labelPeriode(x)}:</span>{" "}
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
                    <span className="truncate">{PLATFORM_LABEL[h.platform]} · {h.file}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Card>
      </div>
      <Toast text={toast} />
    </>
  );
}

const AI_GRATIS = [
  { nama: "ChatGPT", url: "https://chatgpt.com/" },
  { nama: "Gemini", url: "https://gemini.google.com/app" },
  { nama: "Claude", url: "https://claude.ai/new" },
];

/** Baca screenshot gratis: pengguna memakai AI miliknya sendiri lewat salin–tempel. */
function BacaPakaiAI({ onSimpan }: { onSimpan: (teks: string) => boolean }) {
  const [teks, setTeks] = useState("");
  const [disalin, setDisalin] = useState(false);
  const salin = async () => {
    const p = perintahAI(new Date().toLocaleDateString("sv-SE"));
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
  const no = (n: number) => <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-[12px] font-bold text-on-accent">{n}</span>;
  return (
    <div id="pakai-ai" className="scroll-mt-4"><Card className="mt-3">
      <CardHead title="Baca screenshot pakai AI-mu (gratis)" sub="Untuk data yang tidak ada di login akun atau file ekspor. Bisa dari HP, pakai ChatGPT, Gemini, atau Claude versi gratis." />
      <ol className="space-y-4 text-[14px]">
        <li className="flex gap-3">
          {no(1)}
          <div className="min-w-0 flex-1">
            <p>Screenshot halaman analitik di aplikasi TikTok atau Instagram.</p>
            <details className="mt-1 text-[13px]">
              <summary className="cursor-pointer font-semibold text-link">Halaman mana saja yang perlu di-screenshot?</summary>
              <div className="mt-2"><PanduanScreenshot /></div>
            </details>
          </div>
        </li>
        <li className="flex gap-3">
          {no(2)}
          <div className="min-w-0 flex-1">
            <p>Salin perintah, buka AI-mu, tempel perintahnya, lampirkan semua screenshot, lalu kirim.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={btnCls} onClick={salin}>{disalin ? "Tersalin ✓" : "Salin perintah"}</button>
              {AI_GRATIS.map((a) => (
                <a key={a.nama} href={a.url} target="_blank" rel="noopener noreferrer" className={btnGhost}>Buka {a.nama} ↗</a>
              ))}
            </div>
          </div>
        </li>
        <li className="flex gap-3">
          {no(3)}
          <div className="min-w-0 flex-1">
            <p>Salin seluruh balasan AI, tempel di sini.</p>
            <textarea
              value={teks}
              onChange={(e) => setTeks(e.target.value)}
              rows={4}
              placeholder='[{"kind":"video","platform":"tiktok", ...}]'
              className="mt-2 w-full rounded-xl border border-line bg-card px-3 py-2 font-mono text-[12.5px] outline-none focus:border-accent"
            />
            <button type="button" className={`${btnCls} mt-2`} disabled={!teks.trim()} onClick={() => onSimpan(teks) && setTeks("")}>Simpan ke dashboard</button>
          </div>
        </li>
      </ol>
      <p className="mt-4 rounded-xl bg-hl-soft p-3 text-[12.5px] text-ink-2">AI hanya menyalin angka yang terlihat di screenshot. Cek sekilas hasilnya di Postingan atau Audiens setelah disimpan.</p>
    </Card></div>
  );
}
