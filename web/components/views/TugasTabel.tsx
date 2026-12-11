"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { useState } from "react";
import { addDays, subtotal, TODAY, type Deal, type Invoice, type StatusBayar } from "@/lib/cuan";
import { rupiah } from "@/lib/format";
import { akunDari, useAkunSaya } from "@/lib/akun";
import { aksiBerikut, beres, labelTayang, lamaMenunggu, langkahOf, macetHari, pesanMacet, telatHari, type Konten } from "@/lib/tugas";

const tint = (c: string, n: number) => `color-mix(in oklab, ${c} ${n}%, var(--card))`;
const MERAH = "#e5484d";
const BAYAR: { v: StatusBayar; l: string; c: string }[] = [
  { v: "Belum", l: "Belum ditagih", c: "#8b8d98" },
  { v: "Ditagih", l: "Sudah ditagih", c: "#3e7bfa" },
  { v: "Lunas", l: "Lunas", c: "#30a46c" },
  { v: "Telat", l: "Telat bayar", c: "#e5484d" },
];
const sel = "cursor-pointer appearance-none bg-transparent pr-1 text-[12.5px] font-semibold outline-none";

type Saring = "semua" | "endorse" | "daily";

// tanggal ala Notion: 06/01/2026
const tglAngka = (iso?: string) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
const angka = (n: number) => n.toLocaleString("id-ID");
// warna pill platform, seperti label berwarna di Notion
const WARNA_TAYANG: Record<string, string> = { Mirroring: "#30a46c", Owning: "#a18072", TikTok: "#3e7bfa", Reels: "#8e4ec6", Carousel: "#f76b15", Story: "#d6409f" };
const warnaTayang = (l: string) => WARNA_TAYANG[l] ?? Object.entries(WARNA_TAYANG).find(([k]) => l.includes(k))?.[1] ?? "#8b8d98";
const WARNA_AKUN = ["#ffb224", "#e93d82", "#12a594", "#6e56cf", "#0090ff"];
const warnaAkun = (a: string) => WARNA_AKUN[[...a].reduce((h, c) => h + c.charCodeAt(0), 0) % WARNA_AKUN.length];

function Pill({ warna, children, titik }: { warna: string; children: ReactNode; titik?: boolean }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[12.5px] font-medium" style={{ background: tint(warna, 22), color: `color-mix(in oklab, ${warna} 55%, var(--ink))` }}>
      {titik && <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: warna }} />}
      <span className="truncate">{children}</span>
    </span>
  );
}

function Kepala({ ikon, children, kanan }: { ikon: string; children: ReactNode; kanan?: boolean }) {
  return (
    <th className={`whitespace-nowrap border-b border-r border-line px-2.5 py-2 text-[12px] font-medium text-ink-2 last:border-r-0 ${kanan ? "text-right" : "text-left"}`}>
      <span className="mr-1.5 opacity-70" aria-hidden>{ikon}</span>
      {children}
    </th>
  );
}

const sel_td = "whitespace-nowrap border-b border-r border-line px-2.5 py-1.5 align-middle text-[13px] last:border-r-0";

/** Tabel to-do ala database Notion: satu baris per konten, label berwarna, geser ke samping di layar kecil. */
export function TugasTabel({ list, deals, invoices, onOpen, onBayar, onBaru }: {
  list: Konten[];
  deals: Deal[];
  invoices: Invoice[];
  onOpen: (k: Konten) => void;
  onBayar: (dealId: string, s: StatusBayar) => void;
  onBaru: (endorse: boolean) => void;
}) {
  const saya = useAkunSaya();
  const nEndorse = list.filter((k) => k.alur === "endorse").length;
  const [saring, setSaring] = useState<Saring>("semua");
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
  const bayar = saring !== "daily" && tampil.some((k) => k.alur === "endorse");

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5 text-[12px]">
        {([["semua", "Semua", list.length], ["endorse", "Endorse", nEndorse], ["daily", "Non-endorse", list.length - nEndorse]] as [Saring, string, number][]).map(([v, l, n]) => (
          <button key={v} type="button" onClick={() => setSaring(v)} aria-pressed={saring === v} className={`rounded-full border px-2.5 py-1 font-semibold ${saring === v ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line bg-card hover:bg-hl-soft"}`}>
            {l} <span className="opacity-70">{n}</span>
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-card">
        <table className="w-full border-separate border-spacing-0 text-[13px]">
          <thead>
            <tr>
              <th className="sticky left-0 z-[1] whitespace-nowrap border-b border-r border-line bg-card px-2.5 py-2 text-left text-[12px] font-medium text-ink-2">
                <span className="mr-1.5 opacity-70" aria-hidden>Aa</span>
                {bayar ? "Brand / konten" : "Konten"}
              </th>
              <Kepala ikon="◌">Status konten</Kepala>
              <Kepala ikon="▦">Tgl post</Kepala>
              {bayar && <Kepala ikon="◌">Status bayar</Kepala>}
              {bayar && <Kepala ikon="▦">Tgl bayar</Kepala>}
              {bayar && <Kepala ikon="Rp" kanan>Fee</Kepala>}
              <Kepala ikon="▮">Platform</Kepala>
              <Kepala ikon="@">Akun</Kepala>
              {bayar && <Kepala ikon="≡">SOW</Kepala>}
            </tr>
          </thead>
          <tbody>
            {tampil.map((k) => {
              const d = dealOf(k);
              const telat = telatHari(k);
              const macet = macetHari(k);
              const tunggu = lamaMenunggu(k);
              const b = BAYAR.find((x) => x.v === d?.bayar);
              const jt = d && d.bayar !== "Lunas" ? tempo(d) : undefined;
              const akun = akunDari(k, saya);
              const lt = labelTayang(k);
              const catatan = macet > 0 ? pesanMacet(k, macet) : telat > 0 ? `Telat ${telat} hari` : tunggu > 0 ? `Menunggu brand ${tunggu} hari` : "";
              return (
                <tr key={k.id} className="group hover:bg-hl-soft/50">
                  <td className="sticky left-0 z-[1] max-w-[150px] sm:max-w-[240px] border-b border-r border-line bg-card px-2.5 py-1.5 align-middle text-[13px] group-hover:bg-[color-mix(in_oklab,var(--hl-soft)_50%,var(--card))]">
                    <button type="button" onClick={() => onOpen(k)} className="block w-full min-w-[110px] sm:min-w-[150px] text-left" title="Buka detail">
                      <span className="block truncate font-semibold">{k.brand || k.title}</span>
                      {k.brand && <span className="block truncate text-[11.5px] text-ink-2">{k.title}</span>}
                    </button>
                  </td>
                  <td className={sel_td}>
                    <button type="button" onClick={() => onOpen(k)} className="text-left" title={`${aksiBerikut(k)} · buka detail`}>
                      <Pill warna={telat || macet ? MERAH : beres(k) ? "#30a46c" : k.menunggu ? "#ffb224" : "#3e7bfa"} titik>
                        {beres(k) ? "Selesai" : langkahOf(k)?.nama}
                        {k.revisi && !beres(k) ? " (revisi)" : ""}
                      </Pill>
                      {catatan && <span className="mt-0.5 block text-[11px] font-semibold" style={macet || telat ? { color: MERAH } : { color: "var(--ink-2)" }}>{catatan}</span>}
                    </button>
                  </td>
                  <td className={`${sel_td} tnum`}>
                    {tglAngka(k.date)}
                    {k.jam && <span className="ml-1.5 text-[11.5px] text-ink-2">{k.jam}</span>}
                  </td>
                  {bayar && (
                    <td className={sel_td}>
                      {d ? (
                        <span className="inline-flex items-center gap-1.5 rounded-md pl-1.5" style={{ background: tint(b?.c ?? "#8b8d98", 22) }}>
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: b?.c }} />
                          <select aria-label={`Status bayar ${k.brand || k.title}`} className={`${sel} py-0.5`} value={d.bayar} onChange={(e) => onBayar(d.id, e.target.value as StatusBayar)}>
                            {BAYAR.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}
                          </select>
                        </span>
                      ) : k.alur === "endorse" ? (
                        <Link href="/cuan" className="text-[12px] font-semibold text-link">Catat kerja sama →</Link>
                      ) : null}
                    </td>
                  )}
                  {bayar && (
                    <td className={`${sel_td} tnum`}>
                      {d?.bayar === "Lunas" ? tglAngka(d.paidDate) : jt ? <span className={`text-[12px] ${jt < TODAY ? "font-semibold text-[#e5484d]" : "text-ink-2"}`}>tempo {tglAngka(jt)}</span> : null}
                    </td>
                  )}
                  {bayar && <td className={`${sel_td} tnum text-right`}>{d ? angka(subtotal(d.items)) : null}</td>}
                  <td className={sel_td}>
                    <Pill warna={warnaTayang(lt)}>{lt}</Pill>
                  </td>
                  <td className={sel_td}>
                    {akun && (
                      <span className="flex gap-1">
                        {akun.split(" · ").map((a) => <Pill key={a} warna={warnaAkun(a)}>{a}</Pill>)}
                      </span>
                    )}
                  </td>
                  {bayar && <td className={`${sel_td} max-w-[260px] truncate`}>{d ? d.items.map((i) => `${i.qty}x ${i.desc}`).join(" + ") : null}</td>}
                </tr>
              );
            })}
            {!tampil.length && (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-[13px] text-ink-2">{saring === "endorse" ? "Belum ada konten endorse." : "Belum ada konten."}</td>
              </tr>
            )}
          </tbody>
        </table>
        {bayar && totalFee > 0 && (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-hl-soft/50 px-4 py-2.5 text-[12.5px] text-ink-2">
            <span>Total fee <b className="tnum text-ink">{rupiah(totalFee)}</b></span>
            <span>Sudah lunas <b className="tnum text-ink">{rupiah(lunas)}</b></span>
            <span>Belum dibayar <b className="tnum text-ink">{rupiah(totalFee - lunas)}</b></span>
          </p>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => onBaru(saring === "endorse")} className="rounded-xl px-3 py-2 text-[13px] font-semibold text-ink-2 hover:bg-hl-soft">+ Baris baru</button>
        <p className="text-[12px] text-ink-2">Ketuk nama atau status untuk membuka detail. Status bayar bisa diubah langsung di tabel.</p>
      </div>
    </div>
  );
}
