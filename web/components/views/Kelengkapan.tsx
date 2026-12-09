"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Modal, btnCls, btnGhost } from "../ui/Modal";
import { SUMBER, tiktokCoverage, type Item, type Status } from "@/lib/coverage";
import { useData } from "@/lib/data-context";
import { usePrefs } from "@/lib/prefs";
import { useLocal } from "@/lib/store";

function useCoverage() {
  const { posts, daily, aud, log } = useData();
  return useMemo(() => {
    const items = tiktokCoverage(posts, daily, aud);
    const kurang = items.filter((i) => i.status === "tidak");
    const kira = items.filter((i) => i.status === "kira");
    const hasData = posts.some((p) => p.platform === "tiktok");
    const viaKoneksi = log.some((l) => l.platform === "tiktok" && /Akun terhubung|Sinkron akun/.test(l.file));
    return { items, kurang, kira, ada: items.length - kurang.length - kira.length, hasData, viaKoneksi };
  }, [posts, daily, aud, log]);
}

const MARK: Record<Status, { t: string; cls: string; sr: string }> = {
  ada: { t: "✓", cls: "bg-accent text-on-accent", sr: "terbaca" },
  kira: { t: "≈", cls: "bg-accent-soft text-accent", sr: "sebagian" },
  tidak: { t: "–", cls: "border border-line text-ink-2", sr: "belum ada" },
};

function Rincian({ open, onClose }: { open: boolean; onClose: () => void }) {
  const c = useCoverage();
  const groups = ["Per video", "Akun", "Audiens"] as const;
  const tabs = [...new Set(c.kurang.map((i) => SUMBER[i.key]).filter(Boolean))];
  return (
    <Modal open={open} onClose={onClose} title="Kelengkapan data TikTok" wide>
      <p className="text-[13.5px] text-ink-2">
        <b className="text-ink">{c.ada} dari {c.items.length}</b> data terbaca
        {c.kira.length ? `, ${c.kira.length} sebagian` : ""}, {c.kurang.length} belum ada.
        {c.viaKoneksi && c.kurang.length ? " Login TikTok hanya membagikan data dasar (views, suka, komentar, bagikan, followers). Sisanya hanya ada di TikTok Studio." : ""}
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {groups.map((g) => (
          <div key={g}>
            <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-ink-2">{g}</p>
            <ul className="space-y-1.5">
              {c.items.filter((i) => i.group === g).map((i: Item) => (
                <li key={i.key} className="flex items-start gap-2 text-[13px]">
                  <span className={`mt-[1px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full text-[11px] font-bold ${MARK[i.status].cls}`} aria-hidden>{MARK[i.status].t}</span>
                  <span className={i.status === "tidak" ? "text-ink-2" : "text-ink"}>
                    {i.label}
                    <span className="sr-only"> ({MARK[i.status].sr})</span>
                    {i.status === "kira" && i.note && <span className="block text-[11.5px] text-ink-2">{i.note}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {c.kurang.length > 0 && (
        <div className="mt-5 rounded-2xl bg-hl-soft p-4 text-[13px]">
          <p className="font-semibold">Cara melengkapi</p>
          <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-ink-2">
            <li>Buka TikTok Studio di laptop (tiktok.com/tiktokstudio) → Analitik.</li>
            <li>Di tab {tabs.join(", ")}, klik <b>Unduh data</b> dengan rentang terpanjang.</li>
            <li>Upload semua file sekaligus di Impor data. Sinkron berikutnya tidak menghapusnya.</li>
          </ol>
          <p className="mt-2 text-[12px] text-ink-2">Segera: hubungkan Akun Bisnis TikTok supaya data ini ikut masuk otomatis tanpa file.</p>
        </div>
      )}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button className={btnGhost} onClick={onClose}>Tutup</button>
        {c.kurang.length > 0 && <Link href="/impor" className={btnCls} onClick={onClose}>Upload file ekspor</Link>}
      </div>
    </Modal>
  );
}

/** Pemberitahuan di halaman analitik kalau sebagian data TikTok belum terbaca. */
export function KelengkapanBanner() {
  const c = useCoverage();
  const { platform } = usePrefs();
  const [open, setOpen] = useState(false);
  const sig = c.kurang.map((i) => i.key).join(",");
  const [tutup, setTutup] = useLocal<string>("notice-kelengkapan", "");
  if (!c.hasData || !c.kurang.length || (platform !== "all" && platform !== "tiktok") || tutup === sig) return null;
  const contoh = c.kurang.slice(0, 4).map((i) => i.label.toLowerCase().replace(/ \(.*\)/, ""));
  return (
    <>
      <div role="status" className="relative mb-3 flex flex-col gap-3 rounded-2xl border border-line bg-card px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="min-w-0 flex-1 pr-8 sm:pr-0">
          <p className="text-[13.5px] font-semibold">
            {c.kurang.length} dari {c.items.length} data TikTok belum terbaca
          </p>
          <p className="text-[12.5px] text-ink-2">
            {c.viaKoneksi ? "Login TikTok hanya membagikan data dasar. " : ""}
            Belum ada: {contoh.join(", ")}{c.kurang.length > 4 ? `, dan ${c.kurang.length - 4} lainnya` : ""}. Kartu yang memakai data ini tampil “–”.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button className={`${btnGhost} !px-3 !py-1.5 !text-[12.5px]`} onClick={() => setOpen(true)}>Lihat rincian</button>
          <Link href="/impor" className={`${btnCls} !px-3 !py-1.5 !text-[12.5px]`}>Lengkapi</Link>
          <button className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg text-ink-2 hover:bg-hl-soft sm:static" aria-label="Sembunyikan pemberitahuan" onClick={() => setTutup(sig)}>×</button>
        </div>
      </div>
      <Rincian open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Satu baris ringkas di kartu TikTok pada halaman Impor. */
export function KelengkapanRingkas() {
  const c = useCoverage();
  const [open, setOpen] = useState(false);
  if (!c.hasData) return null;
  return (
    <>
      <button className="text-left text-[12px] text-ink-2 underline-offset-2 hover:underline" onClick={() => setOpen(true)}>
        Terbaca {c.ada} dari {c.items.length} data{c.kurang.length ? ` · ${c.kurang.length} belum ada, lihat rincian` : " · lengkap"}
      </button>
      <Rincian open={open} onClose={() => setOpen(false)} />
    </>
  );
}
