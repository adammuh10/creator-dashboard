"use client";
import Link from "next/link";
import { useState } from "react";
import { addDays, subtotal, tgl, TODAY, type Deal, type Invoice, type StatusBayar } from "@/lib/cuan";
import { rupiah } from "@/lib/format";
import { PLATFORM_COLOR } from "@/lib/platforms";
import { akunDari, useAkunSaya } from "@/lib/akun";
import { aksiBerikut, beres, KOLOM, kolomOf, labelTayang, lamaMenunggu, langkahOf, macetHari, pesanMacet, platformsOf, telatHari, type Konten } from "@/lib/tugas";

const tglPendek = (iso: string) => tgl(iso).replace(` ${TODAY.slice(0, 4)}`, "");
const tint = (c: string, n: number) => `color-mix(in oklab, ${c} ${n}%, var(--card))`;
const MERAH = "#e5484d";
const BAYAR: { v: StatusBayar; l: string; c: string }[] = [
  { v: "Belum", l: "Belum ditagih", c: "#8b8d98" },
  { v: "Ditagih", l: "Sudah ditagih", c: "#3e7bfa" },
  { v: "Lunas", l: "Lunas", c: "#30a46c" },
  { v: "Telat", l: "Telat bayar", c: "#e5484d" },
];
const sel = "w-full cursor-pointer appearance-none rounded-md border border-transparent bg-transparent px-1 py-1 text-[12.5px] font-semibold outline-none hover:border-line focus:border-accent";
const kepala = "text-[11.5px] font-semibold text-ink-2";

type Saring = "semua" | "endorse" | "daily";

/** Tabel to-do tanpa geser ke samping: 4 kolom di layar lebar, kartu bertumpuk di HP. Status diubah lewat detail. */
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
  const kolom = bayar ? "md:grid-cols-[minmax(0,1.7fr)_minmax(0,1.4fr)_minmax(0,.7fr)_minmax(0,1.4fr)]" : "md:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,.8fr)]";

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5 text-[12px]">
        {([["semua", "Semua", list.length], ["endorse", "Endorse", nEndorse], ["daily", "Konten harian", list.length - nEndorse]] as [Saring, string, number][]).map(([v, l, n]) => (
          <button key={v} type="button" onClick={() => setSaring(v)} aria-pressed={saring === v} className={`rounded-full border px-2.5 py-1 font-semibold ${saring === v ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line bg-card hover:bg-hl-soft"}`}>
            {l} <span className="opacity-70">{n}</span>
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        <div className={`hidden gap-4 border-b border-line px-4 py-2 md:grid ${kolom}`}>
          <span className={kepala}>Konten</span>
          <span className={kepala}>Status</span>
          <span className={kepala}>Posting</span>
          {bayar && <span className={kepala}>Pembayaran</span>}
        </div>
        <ul>
          {tampil.map((k) => {
            const d = dealOf(k);
            const kol = KOLOM.find((c) => c.id === kolomOf(k))!;
            const telat = telatHari(k);
            const macet = macetHari(k);
            const tunggu = lamaMenunggu(k);
            const b = BAYAR.find((x) => x.v === d?.bayar);
            const jt = d && d.bayar !== "Lunas" ? tempo(d) : undefined;
            const akun = akunDari(k, saya);
            return (
              <li key={k.id} className={`grid grid-cols-1 gap-x-4 gap-y-2.5 border-b border-line px-4 py-3 last:border-0 ${kolom}`}>
                {/* konten */}
                <button type="button" onClick={() => onOpen(k)} className="min-w-0 text-left" title="Buka detail">
                  <span className="block font-bold leading-snug [overflow-wrap:anywhere]">{k.brand || k.title}</span>
                  {k.brand && <span className="mt-0.5 block text-[12.5px] leading-snug [overflow-wrap:anywhere]">{k.title}</span>}
                  <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] text-ink-2">
                    {platformsOf(k).map((p) => <span key={p} className="h-2 w-2 shrink-0 rounded-full" style={{ background: PLATFORM_COLOR[p] }} />)}
                    <span className="font-semibold text-ink">{labelTayang(k)}</span>
                    {akun && <span className="[overflow-wrap:anywhere]">· {akun}</span>}
                  </span>
                </button>

                {/* status */}
                <div className="min-w-0">
                  <span className="inline-flex max-w-full items-center gap-1.5 rounded-md px-2 py-1 text-[12.5px] font-semibold" style={{ background: tint(kol.warna, 18) }}>
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: telat || macet ? MERAH : kol.warna }} />
                    <span>{beres(k) ? "Selesai" : langkahOf(k)?.nama}{k.revisi && !beres(k) ? " (revisi)" : ""}</span>
                  </span>
                  {(macet > 0 || telat > 0 || tunggu > 0) && (
                    <span className="mt-1 block text-[11.5px] font-semibold" style={macet || telat ? { color: MERAH } : undefined}>
                      {macet > 0 ? pesanMacet(k, macet) : telat > 0 ? `Telat ${telat} hari` : `Menunggu brand ${tunggu} hari`}
                    </span>
                  )}
                  <button type="button" onClick={() => onOpen(k)} className="mt-1 block text-left text-[12px] font-semibold text-link">{aksiBerikut(k)} ›</button>
                </div>

                {/* posting */}
                <div className="flex items-baseline gap-2 text-[13px] md:block">
                  <span className="text-[11.5px] font-semibold text-ink-2 md:hidden">Posting</span>
                  <span className="tnum font-semibold">{tglPendek(k.date)}</span>
                  {k.jam && <span className="tnum text-[12px] text-ink-2 md:block">jam {k.jam}</span>}
                </div>

                {/* pembayaran */}
                {bayar &&
                  (k.alur !== "endorse" ? (
                    <span className="hidden md:block" aria-hidden />
                  ) : !d ? (
                    <p className="text-[12px] text-ink-2">
                      Belum dicatat di Endorsement. <Link href="/cuan" className="font-semibold text-link">Catat kerja sama →</Link>
                    </p>
                  ) : (
                    <div className="min-w-0 rounded-xl bg-hl-soft/60 p-2 md:bg-transparent md:p-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center gap-1 rounded-md pl-2" style={{ background: tint(b?.c ?? "#8b8d98", 16) }}>
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: b?.c }} />
                          <select aria-label={`Status bayar ${k.title}`} className={`${sel} !w-auto pr-2`} value={d.bayar} onChange={(e) => onBayar(d.id, e.target.value as StatusBayar)}>
                            {BAYAR.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}
                          </select>
                        </div>
                        <span className="tnum text-[13px] font-bold">{rupiah(subtotal(d.items))}</span>
                      </div>
                      <p className="mt-1 text-[11.5px] text-ink-2">
                        {d.bayar === "Lunas" ? (d.paidDate ? `Lunas ${tglPendek(d.paidDate)}` : "Lunas") : jt ? <span className={jt < TODAY ? "font-semibold text-[#e5484d]" : ""}>Jatuh tempo {tglPendek(jt)}</span> : "Belum ada invoice"}
                        {" · "}
                        {d.items.map((i) => `${i.qty}× ${i.desc}`).join(", ")}
                      </p>
                    </div>
                  ))}
              </li>
            );
          })}
          {!tampil.length && <li className="px-3 py-8 text-center text-[13px] text-ink-2">{saring === "endorse" ? "Belum ada konten endorse." : "Belum ada konten."}</li>}
        </ul>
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
        <p className="text-[12px] text-ink-2">Ketuk konten atau tombol status untuk membuka detail dan memindahkan statusnya. Status bayar bisa diubah langsung di sini.</p>
      </div>
    </div>
  );
}
