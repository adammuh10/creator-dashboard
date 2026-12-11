"use client";
// Tur fitur untuk pengguna baru: berpindah ke tiap menu dan menjelaskan isinya dalam satu kartu.
// Muncul otomatis sekali saat akun masih kosong; bisa diputar lagi dari Pengaturan.
import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "../ui/Icon";
import { useAuth } from "@/lib/auth";
import { useData } from "@/lib/data-context";
import { useT } from "@/lib/i18n";
import { useLocal } from "@/lib/store";

const LANGKAH: { href?: string; ikon: string; judul: string; isi: string }[] = [
  { ikon: "spark", judul: "Selamat datang di Creator Dashboard!", isi: "Tur singkat ini menunjukkan isi setiap menu, kurang dari 1 menit. Kamu bisa melewatinya kapan saja dan memutarnya lagi dari Pengaturan." },
  { href: "/impor", ikon: "upload", judul: "Impor data", isi: "Mulai dari sini. Unggah file ekspor TikTok atau Instagram, atau screenshot Insight. Angka yang belum ada bisa kamu isi sendiri di tabel Data per periode." },
  { href: "/ringkasan", ikon: "home", judul: "Ringkasan", isi: "Angka utama akunmu untuk 7 hari sampai 1 tahun: views, followers baru, engagement, kunjungan profil, target, dan temuan dalam bahasa sederhana." },
  { href: "/saran", ikon: "spark", judul: "Saran AI", isi: "Rencana konten dan jam unggah terbaik dari pola datamu sendiri. Kirim rencananya ke To-do list sekali tekan." },
  { href: "/postingan", ikon: "grid", judul: "Postingan", isi: "Semua kontenmu dalam kartu, kalender, atau tabel, lengkap dengan views dan engagement tiap postingan." },
  { href: "/audiens", ikon: "users", judul: "Audiens", isi: "Siapa penontonmu: umur, gender, kota dan negara, serta kapan mereka paling aktif." },
  { href: "/tugas", ikon: "check", judul: "To-do list", isi: "Kerjakan konten harian dan endorse dari rate card sampai insight. Ada tampilan Papan, Tabel, dan Kalender. Buka kartu untuk brief, storyline AI, Google Docs, dan checklist." },
  { href: "/ide", ikon: "bulb", judul: "Ide & Tren", isi: "Pastikan niche-mu, lalu lihat tren dan berita yang masuk niche, kata kunci yang dicari orang, dan inspo langsung di TikTok dan Instagram." },
  { href: "/cuan", ikon: "wallet", judul: "Endorsement", isi: "Catat kerja sama brand, buat invoice dan kwitansi PDF, susun rate card, dan pantau mana yang sudah dibayar." },
  { href: "/laporan", ikon: "file", judul: "Laporan", isi: "Laporan bulanan, media kit, dan laporan kampanye untuk brand, siap diunduh PDF." },
  { href: "/pengaturan", ikon: "gear", judul: "Pengaturan", isi: "Akun, bahasa, tema warna, dan Apa yang baru. Tur ini bisa diputar lagi dari sini." },
];

const Ctx = createContext<{ mulai: () => void }>({ mulai: () => {} });
export const useTur = () => useContext(Ctx);

export function TurProvider({ children }: { children: ReactNode }) {
  const { demo } = useAuth();
  const { ready, empty } = useData();
  const [st, setSt, siap] = useLocal<{ selesai: boolean }>("tur", { selesai: false });
  const [i, setI] = useState<number | null>(null);
  const router = useRouter();
  const path = usePathname() ?? "";
  const t = useT();
  const otomatis = useRef(false);

  const ke = useCallback(
    (n: number) => {
      setI(n);
      const h = LANGKAH[n]?.href;
      if (h && !path.startsWith(h)) router.push(h);
    },
    [path, router],
  );
  // pengguna baru (akun masih kosong, belum pernah menyelesaikan tur): mulai sekali secara otomatis
  useEffect(() => {
    if (otomatis.current || demo || !siap || !ready || !empty || st.selesai) return;
    otomatis.current = true;
    setI(0);
  }, [demo, siap, ready, empty, st.selesai]);
  const tutup = (keImpor = false) => {
    setI(null);
    setSt({ selesai: true });
    if (keImpor) router.push("/impor");
  };
  const l = i === null ? null : LANGKAH[i];
  const akhir = i === LANGKAH.length - 1;

  // latar digelapkan supaya fokus ke tur; menu yang sedang dibahas tetap terang (lubang sorot)
  const [sorot, setSorot] = useState<DOMRect | null>(null);
  useEffect(() => {
    if (!l?.href) return setSorot(null);
    const ukur = () => {
      const el = [...document.querySelectorAll<HTMLElement>(`[data-nav="${l.href}"]`)].find((x) => x.offsetParent !== null && x.getBoundingClientRect().width > 0);
      setSorot(el ? el.getBoundingClientRect() : null);
    };
    const t = setTimeout(ukur, 60);
    window.addEventListener("resize", ukur);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", ukur);
    };
  }, [l?.href, path]);

  return (
    <Ctx.Provider value={{ mulai: () => ke(0) }}>
      {children}
      <AnimatePresence>
        {l && i !== null && (
          <motion.div key="latar" aria-hidden className="fixed inset-0 z-[55]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {sorot ? (
              <span
                className="absolute rounded-xl ring-2 ring-white transition-all duration-300"
                style={{ left: sorot.left - 4, top: sorot.top - 4, width: sorot.width + 8, height: sorot.height + 8, boxShadow: "0 0 0 200vmax rgba(10,12,20,.6)" }}
              />
            ) : (
              <span className="absolute inset-0 bg-[rgba(10,12,20,.6)]" />
            )}
          </motion.div>
        )}
        {l && i !== null && (
          <div className="pointer-events-none fixed inset-x-0 bottom-[84px] z-[60] flex justify-center px-3 lg:bottom-6 lg:pl-[260px]">
            <motion.div
              key={i}
              role="dialog"
              aria-label={t("Tur fitur")}
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              className="pointer-events-auto w-full max-w-[460px] rounded-3xl border border-line bg-card p-4 text-ink shadow-[0_24px_60px_-20px_rgba(0,0,0,.45)]"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[var(--c1)] text-[var(--on-c1)]">
                  <Icon name={l.ikon} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="tnum text-[11.5px] font-semibold text-ink-2">{t("Tur fitur")} · {i + 1}/{LANGKAH.length}</p>
                  <p className="text-[16px] font-bold leading-snug">{t(l.judul)}</p>
                </div>
                <button type="button" onClick={() => tutup()} aria-label={t("Lewati tur")} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-2 hover:bg-hl-soft">
                  <Icon name="x" className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-[13.5px] leading-relaxed">{t(l.isi)}</p>
              <div className="mt-3 flex gap-1" aria-hidden>
                {LANGKAH.map((_, n) => <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= i ? "bg-[var(--c1)]" : "bg-[var(--grid)]"}`} />)}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button type="button" onClick={() => tutup()} className="rounded-xl px-2 py-2 text-[13px] font-semibold text-ink-2 hover:bg-hl-soft">{t("Lewati tur")}</button>
                <span className="flex-1" />
                {i > 0 && <button type="button" onClick={() => ke(i - 1)} className="rounded-xl border border-line px-3 py-2 text-[13px] font-semibold hover:bg-hl-soft">‹ {t("Kembali")}</button>}
                <button
                  type="button"
                  onClick={() => (akhir ? tutup(empty && !demo) : ke(i + 1))}
                  className="rounded-xl bg-[var(--btn)] px-4 py-2 text-[13px] font-semibold text-[var(--on-btn)]"
                >
                  {akhir ? (empty && !demo ? t("Mulai impor data") : t("Selesai")) : i === 0 ? t("Mulai tur") : `${t("Lanjut")} ›`}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}
