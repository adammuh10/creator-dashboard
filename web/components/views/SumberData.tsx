"use client";
// "Data apa dari mana": tabel data per sumber (hubungkan akun, file ekspor, screenshot + AI).
// Dashboard hanya menampilkan data yang benar-benar ada dari salah satu sumber ini, jadi panel ini
// menjelaskan kenapa sebuah grafik belum muncul.
import { useState } from "react";
import { ASAL, JALUR, instagramCoverage, tiktokCoverage, type Jalur } from "@/lib/coverage";
import type { ImpAud } from "@/lib/importer";
import { Card, CardHead } from "../ui/Card";
import { Segmented } from "../ui/Segmented";
import { Tanda } from "./Kelengkapan";

type Pf = "tiktok" | "instagram";

/** Daftar data sama dengan Kelengkapan data, supaya nama dan urutannya cocok. */
const BARIS: Record<Pf, { key: string; label: string; group: string }[]> = {
  tiktok: tiktokCoverage([], [], {} as ImpAud),
  instagram: instagramCoverage([], [], {} as ImpAud),
};

const CARA: Record<Pf, Record<Jalur, string>> = {
  tiktok: {
    akun: "Impor data → Hubungkan TikTok. Tersinkron sendiri tiap dashboard dibuka.",
    file: "Laptop: tiktok.com/tiktokstudio → Analitik → Unduh data, lalu upload filenya di Impor data.",
    ss: "HP: TikTok Studio → Analitik. Kirim screenshot ke ChatGPT, Gemini, atau Claude dengan perintah dari Impor data, lalu tempel tabel balasannya.",
  },
  instagram: {
    akun: "Impor data → Hubungkan Instagram. Khusus akun Kreator atau Bisnis.",
    file: "Laptop: Meta Business Suite → Insight → Ekspor data, lalu upload filenya di Impor data.",
    ss: "HP: Dasbor profesional → Insight. Kirim screenshot ke ChatGPT, Gemini, atau Claude dengan perintah dari Impor data, lalu tempel tabel balasannya.",
  },
};

const GRAFIK: { g: string; dari: string }[] = [
  { g: "Views per hari", dari: "File ekspor (Overview TikTok, ekspor harian Instagram) atau sinkron Instagram. Screenshot tidak memuat angka per hari." },
  { g: "Naik turun followers per hari", dari: "File FollowerHistory TikTok, file ekspor Instagram, atau sinkron Instagram." },
  { g: "Penonton TikTok (gender, umur, lokasi)", dari: "Screenshot tab Penonton (Viewers)." },
  { g: "Pengikut / followers (gender, umur, lokasi)", dari: "Screenshot tab Pengikut (TikTok) atau Audience (Instagram), file Follower… TikTok, atau sinkron Instagram." },
  { g: "Jam aktif", dari: "Screenshot (pilih satu hari, ulangi untuk hari lain), file FollowerActivity TikTok, atau sinkron Instagram." },
  { g: "Dari mana views-mu", dari: "Screenshot Performance Instagram (views dari followers, per jenis konten) atau sinkron Instagram." },
  { g: "Postingan teratas, kalender posting", dari: "Sinkron akun atau file Content." },
];

export function SumberData() {
  const [pf, setPf] = useState<Pf>("tiktok");
  const asal = ASAL[pf];
  const baris = BARIS[pf];
  const groups = [...new Set(baris.map((b) => b.group))];
  const jumlah = (j: Jalur) => baris.filter((b) => asal[b.key]?.[j] === "ya").length;
  return (
    <div id="sumber-data" className="mt-3 scroll-mt-4">
      <Card>
        <CardHead
          title="Data apa dari mana"
          sub={`Tiap cara memberi data yang berbeda. Hubungkan akun paling praktis, tapi ${pf === "tiktok" ? "TikTok" : "Instagram"} tidak membagikan semuanya lewat login. Grafik yang datanya belum ada tidak ditampilkan.`}
          right={<Segmented<Pf> size="sm" label="Platform" value={pf} onChange={setPf} options={[{ value: "tiktok", label: "TikTok" }, { value: "instagram", label: "Instagram" }]} />}
        />
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-line align-bottom">
              <th className="py-2 pr-2 text-left text-[12px] font-semibold text-ink-2">Data</th>
              {JALUR.map((j) => (
                <th key={j.k} className="w-[64px] px-1 py-2 text-center text-[12px] font-semibold leading-tight sm:w-[132px]">
                  {j.label}
                  <span className="mt-0.5 block font-normal text-ink-2">{`${jumlah(j.k)} data`}</span>
                </th>
              ))}
            </tr>
          </thead>
          {groups.map((g) => (
            <tbody key={g}>
              <tr>
                <td colSpan={4} className="pb-1 pt-3 text-[12px] font-semibold uppercase tracking-wide text-ink-2">
                  {pf === "instagram" && g === "Per video" ? "Per postingan" : g}
                </td>
              </tr>
              {baris.filter((b) => b.group === g).map((b) => {
                const a = asal[b.key] ?? {};
                return (
                  <tr key={b.key} className="border-t border-line/60">
                    <td className="py-1.5 pr-2">
                      {b.label}
                      {a.ket && <span className="block text-[12px] text-ink-2">{a.ket}</span>}
                    </td>
                    {JALUR.map((j) => (
                      <td key={j.k} className="px-1 py-1.5 text-center">
                        <span className="inline-grid"><Tanda s={a[j.k] === "ya" ? "ada" : a[j.k] ? "kira" : "tidak"} sr={a[j.k] === "ya" ? "ada" : a[j.k] ? "sebagian" : "tidak ada"} /></span>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-2">
          <span className="inline-flex items-center gap-1"><Tanda s="ada" sr="" /> ada</span>
          <span className="inline-flex items-center gap-1"><Tanda s="kira" sr="" /> sebagian</span>
          <span className="inline-flex items-center gap-1"><Tanda s="tidak" sr="" /> tidak ada</span>
          <span>{pf === "tiktok" ? "Angka per video dari screenshot hanya melengkapi video yang sudah masuk lewat akun atau file." : "Angka per postingan dari screenshot hanya melengkapi postingan yang sudah masuk lewat akun atau file."}</span>
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {JALUR.map((j) => (
            <div key={j.k} className="rounded-xl bg-hl-soft px-3 py-2 text-[12.5px]">
              <p className="font-semibold">{j.label}</p>
              <p className="mt-0.5 text-ink-2">{CARA[pf][j.k]}</p>
            </div>
          ))}
        </div>
        <details className="mt-3">
          <summary className="cursor-pointer text-[13.5px] font-semibold">Grafik di dashboard butuh data dari mana?</summary>
          <ul className="mt-2 divide-y divide-line">
            {GRAFIK.map((x) => (
              <li key={x.g} className="grid gap-0.5 py-2 text-[12.5px] sm:grid-cols-[220px_1fr] sm:gap-3">
                <span className="font-semibold">{x.g}</span>
                <span className="text-ink-2">{x.dari}</span>
              </li>
            ))}
          </ul>
        </details>
      </Card>
    </div>
  );
}
