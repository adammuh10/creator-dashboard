"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { Insight } from "../ui/Insight";
import { Pill, Toast, btnCls, btnGhost } from "../ui/Modal";
import { PageHeader } from "./PageHeader";
import { PLATFORM_LABEL, PLATFORMS } from "@/lib/platforms";
import { uid, useLocal } from "@/lib/store";
import type { Platform } from "@/lib/types";

const PANDUAN: Record<Platform, string> = {
  tiktok: "TikTok Studio (web) → Analitik → Konten → Unduh data",
  instagram: "Meta Business Suite → Insight → Konten → Ekspor data",
  youtube: "YouTube Studio → Analitik → Mode lanjutan → Ekspor (CSV)",
};
const CONTOH: Record<Platform, string> = {
  tiktok: "Video title,Post time,Video views,Likes,Comments,Shares,Saves,Average watch time,Watched full video\nHair oil part 7,2026-11-25 19:00,18420,1602,140,212,388,14.2,0.41\nOOTD hujan,2026-11-23 12:00,4210,301,22,18,40,9.8,0.33\nRambut rontok setelah begadang,2026-11-21 20:00,22950,2010,180,330,610,16.1,0.45",
  instagram: "Description,Publish time,Post type,Reach,Views,Likes,Comments,Shares,Saves,Profile visits,Follows\nOOTD hujan,2026-11-24 12:00,Reels,3820,5120,402,31,25,66,58,21\nSkincare malam (carousel),2026-11-22 20:00,Carousel,2410,3005,260,18,30,190,41,12",
  youtube: "Content,Video publish time,Views,Watch time (hours),Subscribers,Impressions,Impressions click-through rate (%),Average view duration\nSkincare malam 5 menit,2026-11-20,2310,41.2,38,51200,4.5,0:01:04\nHair oil vs serum,2026-11-14,1840,22.0,21,30100,6.1,0:00:43",
};
const KUNCI: [RegExp, string][] = [
  [/title|description|content|judul/i, "Judul"],
  [/time|date|tanggal/i, "Tanggal"],
  [/type|format/i, "Format"],
  [/views|tayangan|plays/i, "Views"],
  [/reach|jangkauan/i, "Jangkauan"],
  [/like|suka/i, "Suka"],
  [/comment|komentar/i, "Komentar"],
  [/share|bagikan/i, "Bagikan"],
  [/save|simpan/i, "Simpan"],
  [/profile/i, "Kunjungan profil"],
  [/follow|subscriber/i, "Followers baru"],
  [/watched full|completion/i, "Ditonton habis"],
  [/watch time|view duration/i, "Waktu tonton"],
  [/impression.*click|ctr/i, "CTR"],
  [/impression/i, "Impresi"],
];

function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === "," || c === ";" || c === "\t") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

interface Hasil { platform: Platform; file: string; head: string[]; rows: string[][]; map: (string | null)[] }
interface Riwayat { id: string; platform: Platform; file: string; baris: number; tanggal: string }

export function ImporView() {
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [drag, setDrag] = useState<Platform | null>(null);
  const [riwayat, setRiwayat] = useLocal<Riwayat[]>("impor", [
    { id: "h1", platform: "tiktok", file: "tiktok-studio-nov-w3.csv", baris: 12, tanggal: "19 Nov 2026" },
    { id: "h2", platform: "instagram", file: "meta-insight-nov-w3.csv", baris: 9, tanggal: "19 Nov 2026" },
  ]);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2600); };

  const baca = (platform: Platform, file: string, text: string) => {
    const rows = parseCsv(text);
    if (rows.length < 2) return flash("File kosong atau bukan CSV");
    const head = rows[0];
    setHasil({ platform, file, head, rows: rows.slice(1), map: head.map((h) => KUNCI.find(([re]) => re.test(h))?.[1] ?? null) });
  };
  const ambil = (platform: Platform, f?: File | null) => {
    if (!f) return;
    if (/\.xlsx?$/i.test(f.name)) return flash("File Excel: simpan sebagai CSV dulu (Excel → Save As → CSV)");
    const rd = new FileReader();
    rd.onload = () => baca(platform, f.name, String(rd.result));
    rd.readAsText(f);
  };

  return (
    <>
      <PageHeader title="Impor data" sub="Upload file ekspor dari tiap platform. Tidak perlu menyambungkan akun, cukup file." />
      <div className="grid gap-3 md:grid-cols-3">
        {PLATFORMS.map((p) => (
          <Card key={p}>
            <h3 className="text-[15px] font-semibold">{PLATFORM_LABEL[p]}</h3>
            <p className="mt-0.5 text-[12px] text-ink-2">{PANDUAN[p]}</p>
            <motion.label
              onDragOver={(e) => { e.preventDefault(); setDrag(p); }}
              onDragLeave={() => setDrag(null)}
              onDrop={(e) => { e.preventDefault(); setDrag(null); ambil(p, e.dataTransfer.files[0]); }}
              animate={{ scale: drag === p ? 1.03 : 1 }}
              className={`mt-3 grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed p-6 text-center text-[13px] ${drag === p ? "border-accent bg-accent-soft" : "border-line"}`}
            >
              <span className="font-semibold text-accent">Pilih file</span>
              <span className="text-ink-2">atau tarik ke sini (.csv)</span>
              <input id={`impor-${p}`} type="file" accept=".csv,.xlsx,.xls,text/csv" className="hidden" onChange={(e) => ambil(p, e.target.files?.[0])} />
            </motion.label>
            <button onClick={() => baca(p, `contoh-${p}.csv`, CONTOH[p])} className="mt-2 w-full text-[12.5px] font-semibold text-accent">Coba dengan file contoh</button>
          </Card>
        ))}
      </div>

      <AnimatePresence>
        {hasil && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className="mt-3">
            <Card>
              <CardHead title={`Pratinjau: ${hasil.file}`} sub={`${PLATFORM_LABEL[hasil.platform]} · ${hasil.rows.length} baris · kolom dikenali otomatis`} />
              <div className="scroll-x">
                <table className="w-full min-w-[640px] text-[12.5px]">
                  <thead>
                    <tr className="border-b border-line">
                      {hasil.head.map((h, i) => (
                        <th key={i} className="px-2 py-1.5 text-left align-bottom font-medium">
                          <span className="block text-[11px] text-ink-2">{h}</span>
                          {hasil.map[i] ? <Pill>{hasil.map[i]}</Pill> : <Pill tone="line">dilewati</Pill>}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {hasil.rows.slice(0, 8).map((r, ri) => (
                      <motion.tr key={ri} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: ri * 0.04 }} className="border-b border-line/60">
                        {hasil.head.map((_, i) => (
                          <td key={i} className="tnum whitespace-nowrap px-2 py-1.5">{r[i] ?? ""}</td>
                        ))}
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className={btnCls}
                  onClick={() => {
                    setRiwayat((l) => [{ id: uid(), platform: hasil.platform, file: hasil.file, baris: hasil.rows.length, tanggal: "26 Nov 2026" }, ...l]);
                    setHasil(null);
                    flash("Tersimpan. Mode demo: grafik masih memakai data contoh.");
                  }}
                >
                  Simpan {hasil.rows.length} baris
                </button>
                <button className={btnGhost} onClick={() => setHasil(null)}>Batal</button>
              </div>
              <Insight>{hasil.map.filter(Boolean).length} dari {hasil.head.length} kolom dikenali. Kolom yang dilewati tidak disimpan.</Insight>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <Card className="mt-3">
        <CardHead title="Riwayat impor" />
        <ul className="divide-y divide-line">
          <AnimatePresence initial={false}>
            {riwayat.map((h) => (
              <motion.li layout key={h.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex flex-wrap items-center gap-3 py-2.5 text-[13px]">
                <span className="font-medium">{h.file}</span>
                <span className="text-ink-2">{PLATFORM_LABEL[h.platform]} · {h.baris} baris</span>
                <span className="ml-auto text-ink-2">{h.tanggal}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </Card>
      <Toast text={toast} />
    </>
  );
}
