"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Card, CardHead } from "../ui/Card";
import { Insight } from "../ui/Insight";
import { Pill, Toast, btnCls, btnGhost } from "../ui/Modal";
import { PageHeader } from "./PageHeader";
import { useAuth } from "@/lib/auth";
import { tgl } from "@/lib/cuan";
import { useData } from "@/lib/data-context";
import { num as fmt } from "@/lib/format";
import {
  detectKind,
  FIELD_LABEL,
  KIND_LABEL,
  mapColumns,
  mergeDaily,
  mergePosts,
  parseCsv,
  readFile,
  splitTable,
  toDaily,
  toPosts,
  toShares,
  type Kind,
} from "@/lib/importer";
import { PLATFORM_LABEL, PLATFORMS } from "@/lib/platforms";
import { uid } from "@/lib/store";
import type { Platform } from "@/lib/types";

const PANDUAN: Record<Platform, string[]> = {
  tiktok: ["Buka TikTok Studio di browser (tiktok.com/tiktokstudio)", "Analitik → pilih rentang tanggal", "Klik Unduh data / Export, pilih CSV atau Excel", "Untuk audiens: tab Penonton/Followers → unduh"],
  instagram: ["Buka Meta Business Suite di browser", "Insight → Konten → pilih Instagram", "Klik Ekspor data (CSV)", "Untuk audiens: Insight → Audiens → ekspor"],
  youtube: ["Buka YouTube Studio → Analitik", "Klik Mode lanjutan", "Tab Konten → Ekspor → CSV atau Excel", "Untuk audiens: tab Usia, Gender, Geografi → ekspor"],
  facebook: ["Buka Meta Business Suite di browser", "Insight → Konten → pilih Halaman Facebook", "Klik Ekspor data (CSV)", "Untuk audiens: Insight → Audiens → ekspor"],
};
const CONTOH: Record<Platform, string> = {
  tiktok: "Video title,Post time,Video views,Likes,Comments,Shares,Saves,Average watch time,Watched full video\nHair oil part 7,2026-11-25 19:00,18420,1602,140,212,388,14.2,41%\nOOTD hujan,2026-11-23 12:00,4210,301,22,18,40,9.8,33%",
  instagram: "Description,Publish time,Post type,Reach,Views,Likes,Comments,Shares,Saves,Profile visits,Follows\nOOTD hujan,2026-11-24 12:00,IG reel,3820,5120,402,31,25,66,58,21\nSkincare malam,2026-11-22 20:00,IG carousel,2410,3005,260,18,30,190,41,12",
  youtube: "Content,Video publish time,Views,Watch time (hours),Subscribers,Impressions,Impressions click-through rate (%),Average view duration\nTotal,,4150,63.2,59,81300,5.1,0:00:55\nSkincare malam 5 menit,Nov 20 2026,2310,41.2,38,51200,4.5,0:01:04\nHair oil vs serum,Nov 14 2026,1840,22.0,21,30100,6.1,0:00:43",
  facebook: "Title,Publish time,Post type,Reach,Views,Reactions,Comments,Shares\nPromo hair oil,2026-11-24 19:00,Video,5100,6900,320,41,28\nTips keramas,2026-11-20 12:00,Photo,2200,0,140,12,9",
};

interface Pratinjau {
  platform: Platform;
  file: string;
  head: string[];
  body: string[][];
  kind: Kind;
}

export function ImporView() {
  const { demo } = useAuth();
  const { posts, daily, aud, log, setPosts, setDaily, setAud, setLog } = useData();
  const [prev, setPrev] = useState<Pratinjau | null>(null);
  const [drag, setDrag] = useState<Platform | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 3200);
  };

  const buka = (platform: Platform, file: string, rows: string[][]) => {
    const { head, body } = splitTable(rows);
    if (!head.length || !body.length) return flash("File kosong atau formatnya tidak dikenali");
    setPrev({ platform, file, head, body, kind: detectKind(head, body) });
  };
  const ambil = async (platform: Platform, f?: File | null) => {
    if (!f) return;
    setBusy(true);
    try {
      buka(platform, f.name, await readFile(f));
    } catch (e) {
      flash(e instanceof Error ? e.message : "File tidak bisa dibaca");
    } finally {
      setBusy(false);
    }
  };

  const hasil = (() => {
    if (!prev) return null;
    if (prev.kind === "posts") return { n: toPosts(prev.platform, prev.head, prev.body).length, unit: "postingan" };
    if (prev.kind === "daily") return { n: toDaily(prev.platform, prev.head, prev.body).length, unit: "hari" };
    return { n: toShares(prev.kind, prev.head, prev.body).length, unit: "baris audiens" };
  })();

  const simpan = () => {
    if (!prev || !hasil?.n) return;
    const { platform, head, body, kind, file } = prev;
    if (kind === "posts") setPosts((l) => mergePosts(l, toPosts(platform, head, body)));
    else if (kind === "daily") setDaily((l) => mergeDaily(l, toDaily(platform, head, body)));
    else setAud((a) => ({ ...a, [platform]: { ...a[platform], [kind]: toShares(kind, head, body) } }));
    setLog((l) => [{ id: uid(), platform, file, kind: KIND_LABEL[kind], rows: hasil.n, at: new Date().toLocaleDateString("sv-SE") }, ...l].slice(0, 30));
    setPrev(null);
    flash(demo ? "Mode demo: data impor tidak dipakai grafik." : `Tersimpan: ${hasil.n} ${hasil.unit} ${PLATFORM_LABEL[platform]}. Grafik sudah diperbarui.`);
  };

  const hapus = (p: Platform) => {
    if (!confirmDel(p)) return;
    setPosts((l) => l.filter((x) => x.platform !== p));
    setDaily((l) => l.filter((x) => x.platform !== p));
    setAud((a) => {
      const n = { ...a };
      delete n[p];
      return n;
    });
    flash(`Data ${PLATFORM_LABEL[p]} dihapus`);
  };
  const [konfirmasi, setKonfirmasi] = useState<Platform | null>(null);
  const confirmDel = (p: Platform) => {
    if (konfirmasi === p) {
      setKonfirmasi(null);
      return true;
    }
    setKonfirmasi(p);
    setTimeout(() => setKonfirmasi(null), 4000);
    return false;
  };

  const map = prev && (prev.kind === "posts" || prev.kind === "daily") ? mapColumns(prev.head) : null;

  return (
    <>
      <PageHeader title="Impor data" sub="Upload file ekspor insight (CSV atau Excel). Tidak perlu menyambungkan akun atau memberi kata sandi." />
      {demo && <p className="mb-3 rounded-xl border border-line bg-card px-3 py-2 text-[13px] text-ink">Mode demo: file bisa dicoba, tapi grafik tetap memakai data contoh.</p>}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {PLATFORMS.map((p) => (
          <Card key={p}>
            <h3 className="text-[15px] font-semibold">{PLATFORM_LABEL[p]}</h3>
            <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-[12px] text-ink-2">
              {PANDUAN[p].map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
            <motion.label
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(p);
              }}
              onDragLeave={() => setDrag(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(null);
                ambil(p, e.dataTransfer.files[0]);
              }}
              animate={{ scale: drag === p ? 1.03 : 1 }}
              className={`mt-3 grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed p-5 text-center text-[13px] ${drag === p ? "border-accent bg-accent-soft" : "border-line"}`}
            >
              <span className="font-semibold text-accent">{busy ? "Membaca…" : "Pilih file"}</span>
              <span className="text-ink-2">atau tarik ke sini · .csv / .xlsx</span>
              <input id={`impor-${p}`} type="file" accept=".csv,.xlsx,.xls,text/csv" className="hidden" onChange={(e) => ambil(p, e.target.files?.[0])} />
            </motion.label>
            {demo && (
              <button onClick={() => buka(p, `contoh-${p}.csv`, parseCsv(CONTOH[p]))} className="mt-2 w-full text-[12.5px] font-semibold text-accent">
                Coba dengan file contoh
              </button>
            )}
            <p className="mt-2 text-[11.5px] text-ink-2">Nama menu bisa sedikit berbeda tergantung versi aplikasi.</p>
          </Card>
        ))}
      </div>

      <AnimatePresence>
        {prev && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className="mt-3">
            <Card>
              <CardHead
                title={`Pratinjau: ${prev.file}`}
                sub={`${PLATFORM_LABEL[prev.platform]} · ${prev.body.length} baris di file`}
                right={
                  <label className="flex items-center gap-2 text-[12.5px]">
                    Jenis data
                    <select id="impor-jenis" className="rounded-lg border border-line bg-card px-2 py-1.5 text-[13px]" value={prev.kind} onChange={(e) => setPrev({ ...prev, kind: e.target.value as Kind })}>
                      {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
                        <option key={k} value={k}>{KIND_LABEL[k]}</option>
                      ))}
                    </select>
                  </label>
                }
              />
              <div className="scroll-x">
                <table className="w-full min-w-[640px] text-[12.5px]">
                  <thead>
                    <tr className="border-b border-line">
                      {prev.head.map((h, i) => (
                        <th key={i} className="px-2 py-1.5 text-left align-bottom font-medium">
                          <span className="block text-[11px] text-ink-2">{h}</span>
                          {map ? map[i] ? <Pill>{FIELD_LABEL[map[i]!]}</Pill> : <Pill tone="line">dilewati</Pill> : null}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {prev.body.slice(0, 8).map((r, ri) => (
                      <tr key={ri} className="border-b border-line/60">
                        {prev.head.map((_, i) => (
                          <td key={i} className="tnum max-w-[220px] truncate whitespace-nowrap px-2 py-1.5">{r[i] ?? ""}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {prev.kind !== "posts" && prev.kind !== "daily" && (
                <ul className="mt-3 flex flex-wrap gap-1.5 text-[12.5px]">
                  {toShares(prev.kind, prev.head, prev.body).slice(0, 12).map((s) => (
                    <li key={s.label} className="rounded-full bg-accent-soft px-2.5 py-1">{s.label} <b>{Math.round(s.pct * 100)}%</b></li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button className={btnCls} onClick={simpan} disabled={!hasil?.n}>
                  Simpan {hasil?.n ?? 0} {hasil?.unit}
                </button>
                <button className={btnGhost} onClick={() => setPrev(null)}>Batal</button>
              </div>
              <Insight>
                {hasil?.n
                  ? prev.kind === "posts"
                    ? "Postingan yang sama (judul + tanggal, atau link) diperbarui, bukan digandakan. Kolom bertanda 'dilewati' tidak disimpan."
                    : prev.kind === "daily"
                      ? "Data harian dipakai untuk grafik views, jangkauan, dan followers per hari."
                      : "Data audiens menggantikan data jenis yang sama untuk platform ini."
                  : "Tidak ada baris yang bisa dibaca. Pastikan ada kolom tanggal dan views (untuk postingan), atau ganti Jenis data."}
              </Insight>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Card>
          <CardHead title="Data tersimpan" sub={demo ? "Mode demo" : "Tersimpan di akunmu"} />
          <ul className="divide-y divide-line">
            {PLATFORMS.map((p) => {
              const ps = posts.filter((x) => x.platform === p);
              const ds = daily.filter((x) => x.platform === p);
              const au = Object.keys(aud[p] ?? {});
              const dates = ps.map((x) => x.date).sort();
              if (!ps.length && !ds.length && !au.length) return null;
              return (
                <li key={p} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-[13px]">
                  <b className="w-20">{PLATFORM_LABEL[p]}</b>
                  <span className="text-ink-2">
                    {ps.length ? `${fmt(ps.length)} postingan (${tgl(dates[0])} – ${tgl(dates.at(-1)!)})` : ""}
                    {ds.length ? ` · ${ds.length} hari` : ""}
                    {au.length ? ` · audiens: ${au.length} jenis` : ""}
                  </span>
                  <button onClick={() => hapus(p)} className="ml-auto text-[12.5px] font-semibold text-accent">
                    {konfirmasi === p ? "Klik lagi untuk hapus" : "Hapus"}
                  </button>
                </li>
              );
            })}
          </ul>
          {!posts.length && !daily.length && !Object.keys(aud).length && <p className="text-[13px] text-ink-2">Belum ada data. Upload file pertamamu di atas.</p>}
        </Card>
        <Card>
          <CardHead title="Riwayat impor" />
          <ul className="divide-y divide-line">
            {log.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-x-3 py-2.5 text-[13px]">
                <span className="max-w-[220px] truncate font-medium">{h.file}</span>
                <span className="text-ink-2">{PLATFORM_LABEL[h.platform]} · {h.kind} · {h.rows} baris</span>
                <span className="ml-auto text-ink-2">{tgl(h.at)}</span>
              </li>
            ))}
          </ul>
          {!log.length && <p className="text-[13px] text-ink-2">Belum ada impor.</p>}
        </Card>
      </div>
      <Toast text={toast} />
    </>
  );
}
