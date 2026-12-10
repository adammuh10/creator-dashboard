"use client";
// "Angka akun dari screenshot": total dari Insight untuk rentang yang tertulis persis di screenshot.
// Tidak pernah dijumlahkan atau disebar ke data harian. Dua rentang dengan tanggal akhir sama
// (mis. 7 dan 30 hari) dibandingkan: rentang pendek vs sisa hari sebelumnya.
import { motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { useData } from "@/lib/data-context";
import { num, pct, plusNum } from "@/lib/format";
import type { AkunKey, Periode } from "@/lib/periode";
import { PLATFORM_LABEL } from "@/lib/platforms";
import type { Platform } from "@/lib/types";
import { Card, CardHead } from "../ui/Card";
import { Insight } from "../ui/Insight";
import { satuDesimal } from "./Respon";

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const tgl = (s: string) => `${Number(s.slice(8, 10))} ${BULAN[Number(s.slice(5, 7)) - 1]}`;
export const rentangPendek = (p: { start: string; end: string }) => `${tgl(p.start)} – ${tgl(p.end)}`;

const UBIN: { k: AkunKey; label: string; f?: (n: number) => string }[] = [
  { k: "views", label: "Views" },
  { k: "viewers", label: "Penonton unik" },
  { k: "interactions", label: "Interaksi" },
  { k: "profileVisits", label: "Kunjungan profil" },
  { k: "linkTaps", label: "Klik link bio" },
  { k: "netFollowers", label: "Followers bersih", f: plusNum },
  { k: "follows", label: "Follow" },
  { k: "unfollows", label: "Unfollow" },
];
/** Angka yang bisa dikurangkan antar rentang (bertambah seiring hari). Penonton unik tidak. */
const BANDING: { k: AkunKey; label: string }[] = [
  { k: "views", label: "Views" },
  { k: "interactions", label: "Interaksi" },
  { k: "profileVisits", label: "Kunjungan profil" },
  { k: "linkTaps", label: "Klik link bio" },
  { k: "netFollowers", label: "Followers bersih" },
];
const JENIS: Record<string, string> = { Posts: "Postingan", Reels: "Reels", Stories: "Story", "Live videos": "Live", Videos: "Video" };

/** Rentang lain dengan tanggal akhir sama, minimal 2× lebih panjang: sisa harinya jadi "sebelumnya". */
function pasangan(p: Periode, list: Periode[]) {
  const sama = list.filter((x) => x.id !== p.id && x.platform === p.platform && x.end === p.end);
  const ada = (a: Periode, b: Periode) => BANDING.some((r) => a.akun[r.k] !== undefined && b.akun[r.k] !== undefined);
  const panjang = sama.filter((x) => x.days >= p.days * 2 && ada(p, x)).sort((a, b) => a.days - b.days)[0];
  if (panjang) return { pendek: p, panjang };
  const pendek = sama.filter((x) => p.days >= x.days * 2 && ada(p, x)).sort((a, b) => b.days - a.days)[0];
  return pendek ? { pendek, panjang: p } : null;
}

export function AngkaAkun({ platforms }: { platforms: Platform[] }) {
  const { periode, setPeriode } = useData();
  const [hapus, setHapus] = useState(false);
  const reduce = useReducedMotion();
  const list = periode
    .filter((p) => platforms.includes(p.platform) && Object.keys(p.akun).length)
    .sort((a, b) => a.platform.localeCompare(b.platform) || b.end.localeCompare(a.end) || a.days - b.days);
  const [pilih, setPilih] = useState<string | null>(null);
  if (!list.length) return null;
  // bawaan: rentang terbaru yang angkanya paling lengkap
  const p = list.find((x) => x.id === pilih) ?? [...list].sort((a, b) => b.end.localeCompare(a.end) || Object.keys(b.akun).length - Object.keys(a.akun).length)[0];
  const a = p.akun;
  const multi = new Set(list.map((x) => x.platform)).size > 1;
  const ubin = UBIN.filter((u) => a[u.k] !== undefined);
  const fv = a.followerViews, nfv = a.nonFollowerViews;
  const luar = fv !== undefined && nfv !== undefined && fv + nfv > 0 ? nfv / (fv + nfv) : null;

  // views & interaksi per jenis konten (angka dari Insight sering dibulatkan, mis. 11 rb, jadi ditampilkan sebagai persen)
  const tipe = Object.entries(p.viewsByType ?? {}).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
  const totTipe = tipe.reduce((s, [, v]) => s + v, 0);
  const respon = tipe
    .map(([l, v]) => ({ l, v, i: p.interactionsByType?.[l] }))
    .filter((x) => x.i !== undefined && x.v >= 100)
    .map((x) => ({ ...x, per: (x.i! / x.v) * 1000 }))
    .sort((x, y) => y.per - x.per);

  const pr = pasangan(p, list);
  const baris = pr
    ? BANDING.filter((r) => pr.pendek.akun[r.k] !== undefined && pr.panjang.akun[r.k] !== undefined).map((r) => {
        const baru = pr.pendek.akun[r.k]!;
        const lama = pr.panjang.akun[r.k]! - baru;
        const hb = pr.pendek.days, hl = pr.panjang.days - pr.pendek.days;
        const sama = hb === hl;
        return { ...r, baru: sama ? baru : baru / hb, lama: sama ? lama : lama / hl, sama };
      })
    : [];
  const perHari = baris.some((b) => !b.sama);

  const kalimat: ReactNode[] = [];
  if (a.profileVisits !== undefined && a.views)
    kalimat.push(<>Dari tiap 1.000 views, <b>{satuDesimal((a.profileVisits / a.views) * 1000)} orang</b> membuka profilmu.</>);
  if (a.linkTaps !== undefined && a.profileVisits)
    kalimat.push(<><b>{pct(a.linkTaps / a.profileVisits)}</b> pengunjung profil mengeklik link di bio.</>);
  if (luar !== null)
    kalimat.push(
      <>
        <b>{pct(luar, 0)}</b> views dari orang yang belum follow.
        {luar < 0.3 ? " Kontenmu lebih banyak ditonton followers sendiri; konten yang mudah dibagikan membantu menjangkau orang baru." : luar >= 0.5 ? " Lebih dari separuh penonton orang baru: peluang menambah followers." : ""}
      </>,
    );
  if (respon.length >= 2 && respon[0].per > respon[respon.length - 1].per * 1.5)
    kalimat.push(<><b>{JENIS[respon[0].l] ?? respon[0].l}</b> paling memancing interaksi: {satuDesimal(respon[0].per)} per 1.000 views, dibanding {JENIS[respon[respon.length - 1].l] ?? respon[respon.length - 1].l} {satuDesimal(respon[respon.length - 1].per)}.</>);

  return (
    <Card className="mt-3 min-w-0">
      <CardHead
        title="Angka akun dari screenshot"
        sub="Total dari Insight untuk rentang yang tertulis. Tidak dicampur dengan angka per hari di grafik lain."
      />
      <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Pilih rentang">
        {list.map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={x.id === p.id}
            onClick={() => { setPilih(x.id); setHapus(false); }}
            className={`shrink-0 rounded-xl border px-3 py-1.5 text-left text-[12px] leading-tight ${x.id === p.id ? "border-accent bg-accent text-on-accent" : "border-line bg-card text-ink hover:border-ink-2"}`}
          >
            <b className="block">{multi ? `${PLATFORM_LABEL[x.platform]} · ` : ""}{x.days} hari</b>
            <span className="opacity-80">{rentangPendek(x)}</span>
          </button>
        ))}
      </div>

      {ubin.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" key={p.id}>
          {ubin.map((u, i) => (
            <motion.div
              key={u.k}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="rounded-xl bg-hl-soft px-3 py-2"
            >
              <p className="text-[11.5px] text-ink-2">{u.label}</p>
              <p className={`tnum text-[17px] font-bold ${u.k === "netFollowers" && a[u.k]! < 0 ? "text-bad" : ""}`}>{(u.f ?? num)(a[u.k]!)}</p>
            </motion.div>
          ))}
        </div>
      )}
      {a.followers !== undefined && (
        <p className="mt-2 text-[12px] text-ink-2">Total followers per {tgl(p.end)}: <b className="text-ink">{num(a.followers)}</b></p>
      )}

      {(luar !== null || tipe.length > 1) && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {luar !== null && (
            <div>
              <p className="mb-1 text-[12px] font-semibold">Views dari followers vs bukan followers</p>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-hl-soft" role="img" aria-label={`Followers ${pct(1 - luar, 0)}, bukan followers ${pct(luar, 0)}`}>
                <span className="block h-full" style={{ width: `${(1 - luar) * 100}%`, background: "var(--c1)" }} />
                <span className="block h-full" style={{ width: `${luar * 100}%`, background: "var(--c3)" }} />
              </div>
              <p className="mt-1 flex justify-between text-[11.5px] text-ink-2">
                <span>Followers {pct(1 - luar, 0)} · {num(fv!)}</span>
                <span>Bukan followers {pct(luar, 0)} · {num(nfv!)}</span>
              </p>
            </div>
          )}
          {tipe.length > 1 && (
            <div>
              <p className="mb-1 text-[12px] font-semibold">Views per jenis konten</p>
              <ul className="space-y-1">
                {tipe.map(([l, v]) => (
                  <li key={l} className="grid grid-cols-[64px_1fr_40px] items-center gap-2 text-[11.5px]">
                    <span className="truncate text-ink-2">{JENIS[l] ?? l}</span>
                    <span className="block h-1.5 overflow-hidden rounded-full bg-hl-soft">
                      <span className="block h-full rounded-full" style={{ width: `${(v / totTipe) * 100}%`, background: "var(--c1)" }} />
                    </span>
                    <span className="tnum text-right">{pct(v / totTipe, 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {pr && baris.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <p className="mb-1 text-[12px] font-semibold">
            {pr.pendek.days} hari terakhir vs {pr.panjang.days - pr.pendek.days} hari sebelumnya{perHari ? " (rata-rata per hari)" : ""}
          </p>
          <table className="w-full min-w-[300px] text-[12.5px]">
            <thead>
              <tr className="text-left text-[11.5px] text-ink-2">
                <th className="pb-1 font-medium" />
                <th className="pb-1 pl-2 text-right font-medium">{rentangPendek(pr.pendek)}</th>
                <th className="pb-1 pl-2 text-right font-medium">{rentangPendek({ start: pr.panjang.start, end: prevEnd(pr.pendek.start) })}</th>
                <th className="pb-1 pl-2 text-right font-medium">Perubahan</th>
              </tr>
            </thead>
            <tbody>
              {baris.map((b) => {
                // rata-rata per hari yang kecil (mis. 0,86 klik) butuh dua desimal supaya perubahannya terlihat
                const rata = (n: number) => (Math.abs(n) < 10 ? Math.abs(n).toFixed(2).replace(".", ",") : satuDesimal(Math.abs(n)));
                const f = (n: number) => (b.sama ? (b.k === "netFollowers" ? plusNum(n) : num(n)) : `${b.k === "netFollowers" ? (n < 0 ? "−" : "+") : ""}${rata(n)}`);
                const ubah = b.k === "netFollowers" ? null : b.lama > 0 ? (b.baru - b.lama) / b.lama : null;
                return (
                  <tr key={b.k} className="border-t border-line">
                    <td className="py-1.5 pr-2">{b.label}</td>
                    <td className="tnum py-1.5 pl-2 text-right font-semibold">{f(b.baru)}</td>
                    <td className="tnum py-1.5 pl-2 text-right text-ink-2">{f(b.lama)}</td>
                    <td className={`tnum py-1.5 pl-2 text-right ${ubah === null ? "text-ink-2" : ubah >= 0 ? "text-good" : "text-bad"}`}>
                      {ubah === null ? (b.baru === b.lama ? "sama" : b.baru > b.lama ? "membaik" : "menurun") : `${ubah >= 0 ? "+" : "−"}${pct(Math.abs(ubah), 0)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {kalimat.length > 0 && (
        <Insight>
          {kalimat.map((k, i) => <span key={i}>{i > 0 && " "}{k}</span>)}
        </Insight>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-end gap-2 text-[12px]">
        {hapus ? (
          <>
            <span className="text-ink-2">Hapus angka {p.days} hari ({rentangPendek(p)})? Screenshot lain tidak ikut terhapus.</span>
            <button type="button" className="font-semibold text-ink-2 hover:text-ink" onClick={() => setHapus(false)}>Batal</button>
            <button
              type="button"
              className="rounded-lg border border-bad px-2.5 py-1 font-semibold text-bad"
              onClick={() => { setPeriode((l) => l.filter((x) => x.id !== p.id)); setPilih(null); setHapus(false); }}
            >
              Ya, hapus
            </button>
          </>
        ) : (
          <button type="button" className="text-ink-2 underline-offset-2 hover:text-ink hover:underline" onClick={() => setHapus(true)}>
            Rentang ini salah? Hapus
          </button>
        )}
      </div>
    </Card>
  );
}

const prevEnd = (start: string) => new Date(new Date(start + "T00:00:00Z").getTime() - 864e5).toISOString().slice(0, 10);
