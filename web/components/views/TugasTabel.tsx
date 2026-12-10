"use client";
import Link from "next/link";
import { useState } from "react";
import { addDays, subtotal, tgl, TODAY, type Deal, type Invoice, type StatusBayar } from "@/lib/cuan";
import { rupiah } from "@/lib/format";
import { PLATFORM_COLOR } from "@/lib/platforms";
import { ALUR, beres, KOLOM, kolomOf, labelTayang, langkahOf, platformsOf, telatHari, type Konten } from "@/lib/tugas";
import type { Format, Platform } from "@/lib/types";

const tglPendek = (iso: string) => tgl(iso).replace(` ${TODAY.slice(0, 4)}`, "");
const tint = (c: string, n: number) => `color-mix(in oklab, ${c} ${n}%, var(--card))`;
const BAYAR: { v: StatusBayar; l: string; c: string }[] = [
  { v: "Belum", l: "Belum ditagih", c: "#8b8d98" },
  { v: "Ditagih", l: "Sudah ditagih", c: "#3e7bfa" },
  { v: "Lunas", l: "Lunas", c: "#30a46c" },
  { v: "Telat", l: "Telat bayar", c: "#e5484d" },
];
/** Pilihan kolom Platform, sama seperti di tabel Notion kreator. */
const JENIS: { v: string; l: string; ubah: Partial<Konten> }[] = [
  { v: "tiktok", l: "TikTok", ubah: { platform: "tiktok", format: "Video", tayang: undefined } },
  { v: "reels", l: "Reels", ubah: { platform: "instagram", format: "Reels", tayang: undefined } },
  { v: "carousel", l: "Carousel IG", ubah: { platform: "instagram", format: "Carousel", tayang: undefined } },
  { v: "carousel-tt", l: "Carousel TikTok", ubah: { platform: "tiktok", format: "Carousel", tayang: undefined } },
  { v: "foto", l: "Foto IG", ubah: { platform: "instagram", format: "Foto", tayang: undefined } },
  { v: "mirror", l: "Mirroring", ubah: { platform: "tiktok", format: "Video", tayang: "mirror" } },
  { v: "owning", l: "Owning", ubah: { tayang: "owning" } },
];
function jenisOf(k: Konten): string {
  if (k.tayang) return k.tayang;
  const f = k.format as Format | undefined;
  if (k.platform === "instagram") return f === "Carousel" ? "carousel" : f === "Foto" ? "foto" : "reels";
  if (k.platform === "tiktok") return f === "Carousel" || f === "Foto" ? "carousel-tt" : "tiktok";
  return "lain";
}
/** Nilai pilihan status: "3" = langkah ke-3, "3w" = sudah dikirim dan menunggu brand, "beres". */
const statusOf = (k: Konten) => (beres(k) ? "beres" : `${k.stage}${k.menunggu ? "w" : ""}`);

const sel = "w-full cursor-pointer appearance-none rounded-md border border-transparent bg-transparent px-1.5 py-1 text-[12.5px] font-semibold outline-none hover:border-line focus:border-accent";
const th = "whitespace-nowrap px-2.5 py-2 text-left text-[11.5px] font-semibold text-ink-2";

type Saring = "semua" | "endorse" | "daily";

export function TugasTabel({ list, deals, invoices, akunList, onOpen, onUbah, onBayar, onBaru }: {
  list: Konten[];
  deals: Deal[];
  invoices: Invoice[];
  akunList: string[];
  onOpen: (k: Konten) => void;
  onUbah: (k: Konten) => void;
  onBayar: (dealId: string, s: StatusBayar) => void;
  onBaru: (endorse: boolean) => void;
}) {
  const nEndorse = list.filter((k) => k.alur === "endorse").length;
  const [saring, setSaring] = useState<Saring>(nEndorse ? "endorse" : "semua");
  const tampil = list
    .filter((k) => saring === "semua" || (saring === "endorse" ? k.alur === "endorse" : k.alur !== "endorse"))
    .sort((a, b) => Number(beres(a)) - Number(beres(b)) || (beres(a) ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  const dealOf = (k: Konten) => deals.find((d) => d.id === k.dealId);
  const tempo = (d: Deal) => {
    const inv = invoices.filter((v) => v.dealId === d.id).sort((a, b) => b.date.localeCompare(a.date))[0];
    return inv ? addDays(inv.date, inv.dueDays) : undefined;
  };
  const dealTampil = Array.from(new Set(tampil.map(dealOf).filter(Boolean) as Deal[]));
  const totalFee = dealTampil.reduce((a, d) => a + subtotal(d.items), 0);
  const lunas = dealTampil.filter((d) => d.bayar === "Lunas").reduce((a, d) => a + subtotal(d.items), 0);
  const ada = tampil.some((k) => k.alur === "endorse");

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5 text-[12px]">
        {([["endorse", "Endorse", nEndorse], ["daily", "Konten harian", list.length - nEndorse], ["semua", "Semua", list.length]] as [Saring, string, number][]).map(([v, l, n]) => (
          <button key={v} type="button" onClick={() => setSaring(v)} aria-pressed={saring === v} className={`rounded-full border px-2.5 py-1 font-semibold ${saring === v ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line bg-card hover:bg-hl-soft"}`}>
            {l} <span className="opacity-70">{n}</span>
          </button>
        ))}
      </div>

      <div className="-mx-4 overflow-x-auto border-y border-line bg-card sm:mx-0 sm:rounded-2xl sm:border">
        <table className="w-full min-w-[980px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-line">
              <th className={`${th} sticky left-0 z-10 bg-card`}>Brand / konten</th>
              <th className={th}>Status konten</th>
              <th className={th}>Tgl post</th>
              <th className={th}>Platform</th>
              <th className={th}>Akun</th>
              <th className={th}>Status pay</th>
              <th className={th}>Tgl pay</th>
              <th className={`${th} text-right`}>Fee</th>
              <th className={th}>SOW</th>
            </tr>
          </thead>
          <tbody>
            {tampil.map((k) => {
              const d = dealOf(k);
              const kol = KOLOM.find((c) => c.id === kolomOf(k))!;
              const telat = telatHari(k);
              const a = ALUR[k.alur ?? "daily"];
              const jenis = jenisOf(k);
              const b = BAYAR.find((x) => x.v === d?.bayar);
              const jt = d && d.bayar !== "Lunas" ? tempo(d) : undefined;
              return (
                <tr key={k.id} className="group border-b border-line last:border-0 hover:bg-hl-soft/60">
                  <td className="sticky left-0 z-10 max-w-[220px] bg-card px-2.5 py-1.5 group-hover:bg-[color-mix(in_oklab,var(--hl-soft)_60%,var(--card))]">
                    <button type="button" onClick={() => onOpen(k)} className="block w-full text-left" title="Buka detail">
                      <span className="block truncate font-bold">{k.brand || k.title}</span>
                      {k.brand && <span className="block truncate text-[11.5px] text-ink-2">{k.title}</span>}
                    </button>
                  </td>
                  <td className="min-w-[190px] px-1 py-1">
                    <div className="flex items-center gap-1 rounded-md px-1" style={{ background: tint(kol.warna, 18) }}>
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: telat ? "#e5484d" : kol.warna }} />
                      <select
                        aria-label={`Status konten ${k.title}`}
                        className={sel}
                        value={statusOf(k)}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (v === "beres") return onUbah({ ...k, stage: a.length, menunggu: false, sejak: undefined, tenggat: undefined });
                          const w = v.endsWith("w");
                          onUbah({ ...k, stage: parseInt(v), menunggu: w, sejak: w ? (k.menunggu ? k.sejak : TODAY) : undefined, tenggat: undefined });
                        }}
                      >
                        {a.flatMap((l, i) => [
                          <option key={i} value={`${i}`}>{l.nama}</option>,
                          ...(l.tunggu ? [<option key={`${i}w`} value={`${i}w`}>{l.tunggu}</option>] : []),
                        ])}
                        <option value="beres">Beres</option>
                      </select>
                    </div>
                    {telat > 0 && <span className="block px-1 text-[11px] font-bold text-[#e5484d]">Telat {telat} hari</span>}
                  </td>
                  <td className="px-1 py-1">
                    <input type="date" aria-label={`Tanggal posting ${k.title}`} className={`${sel} w-[132px] font-normal`} value={k.date} onChange={(e) => e.target.value && onUbah({ ...k, date: e.target.value })} />
                  </td>
                  <td className="min-w-[150px] px-1 py-1">
                    <div className="flex items-center gap-1 px-1">
                      {platformsOf(k).map((p: Platform) => <span key={p} className="h-2 w-2 shrink-0 rounded-full" style={{ background: PLATFORM_COLOR[p] }} />)}
                      {jenis === "lain" ? (
                        <span className="px-1.5 py-1 text-[12.5px] font-semibold">{labelTayang(k)}</span>
                      ) : (
                        <select aria-label={`Platform ${k.title}`} className={sel} value={jenis} onChange={(e) => onUbah({ ...k, ...JENIS.find((j) => j.v === e.target.value)!.ubah })}>
                          {JENIS.map((j) => <option key={j.v} value={j.v}>{j.l}</option>)}
                        </select>
                      )}
                    </div>
                  </td>
                  <td className="min-w-[130px] px-1 py-1">
                    <input aria-label={`Akun ${k.title}`} list="tabel-akun" className={`${sel} font-normal`} value={k.akun ?? ""} placeholder={d?.akun || "–"} onChange={(e) => onUbah({ ...k, akun: e.target.value || undefined })} />
                  </td>
                  {k.alur !== "endorse" ? (
                    <td colSpan={4} className="px-2.5 py-1.5 text-[12px] text-ink-2">Konten sendiri, tidak ada bayaran</td>
                  ) : !d ? (
                    <td colSpan={4} className="px-2.5 py-1.5 text-[12px] text-ink-2">
                      Belum dicatat di Cuan. <Link href="/cuan" className="font-semibold text-link">Catat kerja sama →</Link>
                    </td>
                  ) : (
                    <>
                      <td className="min-w-[140px] px-1 py-1">
                        <div className="flex items-center gap-1 rounded-md px-1" style={{ background: tint(b?.c ?? "#8b8d98", 16) }}>
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: b?.c }} />
                          <select aria-label={`Status pay ${k.title}`} className={sel} value={d.bayar} onChange={(e) => onBayar(d.id, e.target.value as StatusBayar)}>
                            {BAYAR.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}
                          </select>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-1.5 text-[12.5px]">
                        {d.bayar === "Lunas" ? (d.paidDate ? `Lunas ${tglPendek(d.paidDate)}` : "Lunas") : jt ? <span className={jt < TODAY ? "font-semibold text-[#e5484d]" : ""}>Tempo {tglPendek(jt)}</span> : <span className="text-ink-2">Belum ada invoice</span>}
                      </td>
                      <td className="tnum whitespace-nowrap px-2.5 py-1.5 text-right font-semibold">{rupiah(subtotal(d.items))}</td>
                      <td className="max-w-[220px] px-2.5 py-1.5 text-[12.5px]">
                        <span className="line-clamp-2">{d.items.map((i) => `${i.qty}× ${i.desc}`).join(", ")}</span>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
            {!tampil.length && (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-[13px] text-ink-2">{saring === "endorse" ? "Belum ada konten endorse." : "Belum ada konten."}</td>
              </tr>
            )}
          </tbody>
          {ada && totalFee > 0 && (
            <tfoot>
              <tr className="border-t border-line bg-hl-soft/50 text-[12.5px]">
                <td className="sticky left-0 z-10 bg-[color-mix(in_oklab,var(--hl-soft)_50%,var(--card))] px-2.5 py-2 font-semibold" colSpan={1}>Total</td>
                <td colSpan={6} className="px-2.5 py-2 text-ink-2">Sudah lunas <b className="tnum text-ink">{rupiah(lunas)}</b> · belum dibayar <b className="tnum text-ink">{rupiah(totalFee - lunas)}</b></td>
                <td className="tnum whitespace-nowrap px-2.5 py-2 text-right font-bold">{rupiah(totalFee)}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
        <datalist id="tabel-akun">{akunList.map((x) => <option key={x} value={x} />)}</datalist>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => onBaru(saring !== "daily")} className="rounded-xl px-3 py-2 text-[13px] font-semibold text-ink-2 hover:bg-hl-soft">+ Baris baru</button>
        <p className="text-[12px] text-ink-2">Ubah status, tanggal, platform, akun, dan status bayar langsung di tabel. Ketuk nama untuk membuka detail. Fee dan SOW diambil dari kerja sama di Cuan.</p>
      </div>
    </div>
  );
}
