"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { useState } from "react";
import { addDays, subtotal, TODAY, type Deal, type Invoice, type StatusBayar } from "@/lib/cuan";
import { rupiah } from "@/lib/format";
import { uangAngka } from "@/lib/uang";
import { Icon } from "../ui/Icon";
import { Segmented } from "../ui/Segmented";
import { akunDari, useAkunSaya } from "@/lib/akun";
import { aksiBerikut, beres, labelTayang, lamaMenunggu, langkahOf, macetHari, pesanMacet, telatHari, type Konten } from "@/lib/tugas";

const tint = (c: string, n: number) => `color-mix(in oklab, ${c} ${n}%, var(--card))`;
const MERAH = "#e5484d";
// baris selang-seling: sedikit warna aksen palet, buram supaya kolom pertama yang menempel tetap menutup isi di belakangnya
const ZEBRA = "color-mix(in oklab, var(--accent) 6%, var(--card))";
const BAYAR: { v: StatusBayar; l: string; c: string }[] = [
  { v: "Belum", l: "Belum ditagih", c: "#8b8d98" },
  { v: "Ditagih", l: "Sudah ditagih", c: "#3e7bfa" },
  { v: "Lunas", l: "Lunas", c: "#30a46c" },
  { v: "Telat", l: "Telat bayar", c: "#e5484d" },
];
const sel = "cursor-pointer appearance-none bg-transparent pr-1 text-[12.5px] font-semibold outline-none";

type Saring = "semua" | "endorse" | "daily";
type KolomHP = "tgl" | "platform" | "bayar" | "fee";

// tanggal ala Notion: 06/01/2026
const tglAngka = (iso?: string) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
const angka = (n: number) => uangAngka(n);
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

type NamaIkon = Parameters<typeof Icon>[0]["name"];
function Kepala({ ikon, children, kanan }: { ikon: NamaIkon; children: ReactNode; kanan?: boolean }) {
  return (
    <th className={`whitespace-nowrap border-b border-line bg-hl-soft/70 px-3 py-2.5 text-[12px] font-semibold text-ink-2 ${kanan ? "text-right" : "text-left"}`}>
      <span className={`inline-flex items-center gap-1.5 ${kanan ? "flex-row-reverse" : ""}`}>
        <Icon name={ikon} className="h-3.5 w-3.5 opacity-60" />
        {children}
      </span>
    </th>
  );
}

const sel_td = "whitespace-nowrap border-b border-line/70 px-3 py-2.5 align-middle text-[13px] group-last:border-b-0";

/** Tabel to-do ala database Notion: satu baris per konten, label berwarna. Di HP kolomnya diringkas jadi tiga. */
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
  const opsiKolom: { value: KolomHP; label: string }[] = [
    { value: "tgl", label: "Tgl post" },
    { value: "platform", label: "Platform" },
    ...(bayar ? ([{ value: "bayar", label: "Status bayar" }, { value: "fee", label: "Fee" }] as const) : []),
  ];
  const [kolomPilih, setKolom] = useState<KolomHP>("tgl");
  const kolom = opsiKolom.some((o) => o.value === kolomPilih) ? kolomPilih : "tgl";

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5 text-[13px] sm:text-[12px]">
        {([["semua", "Semua", list.length], ["endorse", "Endorse", nEndorse], ["daily", "Non-endorse", list.length - nEndorse]] as [Saring, string, number][]).map(([v, l, n]) => (
          <button key={v} type="button" onClick={() => setSaring(v)} aria-pressed={saring === v} className={`rounded-full border px-3 py-1.5 font-semibold sm:px-2.5 sm:py-1 ${saring === v ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line bg-card hover:bg-hl-soft"}`}>
            {l} <span className="opacity-70">{n}</span>
          </button>
        ))}
      </div>

      {/* HP: tabel yang sama seperti di laptop; kolom ketiga dipilih di atas supaya tidak geser ke samping */}
      <div className="sm:hidden">
        <Segmented size="sm" label="Kolom ketiga yang ditampilkan" value={kolom} onChange={setKolom} options={opsiKolom} />
        <div className="mt-2 overflow-hidden rounded-2xl border border-line bg-card">
          <table className="w-full table-fixed border-separate border-spacing-0 text-[13px] [&_tbody_tr:last-child_td]:border-b-0">
            <colgroup>
              <col />
              <col className={kolom === "bayar" ? "w-[32%]" : "w-[36%]"} />
              <col className={kolom === "bayar" ? "w-[38%]" : kolom === "tgl" ? "w-[22%]" : "w-[28%]"} />
            </colgroup>
            <thead>
              <tr>
                <Kepala ikon="file">{bayar ? "Brand / konten" : "Konten"}</Kepala>
                <Kepala ikon="check">Status</Kepala>
                <Kepala ikon={kolom === "tgl" ? "calendar" : kolom === "platform" ? "grid" : "wallet"} kanan={kolom === "fee"}>{kolom === "bayar" ? "Bayar" : opsiKolom.find((o) => o.value === kolom)?.label}</Kepala>
              </tr>
            </thead>
            <tbody>
              {tampil.map((k, i) => {
                const d = dealOf(k);
                const telat = telatHari(k);
                const macet = macetHari(k);
                const tunggu = lamaMenunggu(k);
                const b = BAYAR.find((x) => x.v === d?.bayar);
                const lt = labelTayang(k);
                const catatan = macet > 0 ? pesanMacet(k, macet) : telat > 0 ? `Telat ${telat} hari` : tunggu > 0 ? `Menunggu ${tunggu} hari` : "";
                const td = "border-b border-line/70 px-2.5 py-2.5 align-top first:pl-3 last:pr-3";
                return (
                  <tr key={k.id} style={{ background: i % 2 ? ZEBRA : "var(--card)" }}>
                    <td className={td}>
                      <button type="button" onClick={() => onOpen(k)} className="block w-full text-left">
                        <span className="line-clamp-2 font-semibold leading-snug [overflow-wrap:anywhere]">{k.brand || k.title}</span>
                        {k.brand && <span className="block truncate text-[12px] text-ink-2">{k.title}</span>}
                      </button>
                    </td>
                    <td className={td}>
                      <button type="button" onClick={() => onOpen(k)} className="block w-full min-w-0 text-left">
                        <Pill warna={telat || macet ? MERAH : beres(k) ? "#30a46c" : k.menunggu ? "#ffb224" : "#3e7bfa"} titik>
                          {beres(k) ? "Selesai" : langkahOf(k)?.nama}
                          {k.revisi && !beres(k) ? " (revisi)" : ""}
                        </Pill>
                        {catatan && <span className="mt-0.5 block text-[12px] font-semibold leading-tight" style={macet || telat ? { color: MERAH } : { color: "var(--ink-2)" }}>{catatan}</span>}
                      </button>
                    </td>
                    <td className={`${td} ${kolom === "fee" ? "text-right" : ""}`}>
                      {kolom === "tgl" && (
                        <span className="tnum block leading-snug">
                          {k.date ? <>{tglAngka(k.date).slice(0, 5)}<span className="text-ink-2">/{k.date.slice(2, 4)}</span></> : "–"}
                          {k.jam && <span className="block text-[12px] text-ink-2">{k.jam}</span>}
                        </span>
                      )}
                      {kolom === "platform" && <Pill warna={warnaTayang(lt)}>{lt}</Pill>}
                      {kolom === "bayar" && (d ? (
                        // pill kecil; pilihannya select transparan 16px di atasnya supaya iPhone tidak zoom
                        <span className="relative inline-flex max-w-full items-center gap-1 rounded-md px-1.5 py-1 text-[12.5px] font-semibold" style={{ background: tint(b?.c ?? "#8b8d98", 22) }}>
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: b?.c }} />
                          <span className="truncate">{b?.v === "Belum" ? "Belum tagih" : b?.v === "Ditagih" ? "Ditagih" : b?.l}</span>
                          <svg aria-hidden viewBox="0 0 10 6" className="h-1.5 w-2.5 shrink-0 opacity-60"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          <select aria-label={`Status bayar ${k.brand || k.title}`} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" value={d.bayar} onChange={(e) => onBayar(d.id, e.target.value as StatusBayar)}>
                            {BAYAR.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}
                          </select>
                        </span>
                      ) : k.alur === "endorse" ? (
                        <Link href="/cuan" className="text-[12px] font-semibold text-link">Catat kerja sama →</Link>
                      ) : <span className="text-ink-2">–</span>)}
                      {kolom === "fee" && (d ? <span className="tnum font-semibold">{angka(subtotal(d.items))}</span> : <span className="text-ink-2">–</span>)}
                    </td>
                  </tr>
                );
              })}
              {!tampil.length && (
                <tr>
                  <td colSpan={3} className="px-3 py-8 text-center text-[13px] text-ink-2">{saring === "endorse" ? "Belum ada konten endorse." : "Belum ada konten."}</td>
                </tr>
              )}
            </tbody>
          </table>
          {bayar && totalFee > 0 && (
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-hl-soft/50 px-3 py-2.5 text-[13px] text-ink-2">
              <span>Total fee <b className="tnum text-ink">{rupiah(totalFee)}</b></span>
              <span>Sudah lunas <b className="tnum text-ink">{rupiah(lunas)}</b></span>
              <span>Belum dibayar <b className="tnum text-ink">{rupiah(totalFee - lunas)}</b></span>
            </p>
          )}
        </div>
      </div>

      <div className="hidden overflow-x-auto rounded-2xl border border-line bg-card shadow-[0_1px_2px_rgba(0,0,0,.04)] sm:block">
        <table className="w-full border-separate border-spacing-0 text-[13px] [&_tbody_tr:last-child_td]:border-b-0">
          <thead>
            <tr>
              <th className="sticky left-0 z-[2] whitespace-nowrap border-b border-line bg-[color-mix(in_oklab,var(--hl-soft)_70%,var(--card))] px-3 py-2.5 text-left text-[12px] font-semibold text-ink-2">
                <span className="inline-flex items-center gap-1.5"><Icon name="file" className="h-3.5 w-3.5 opacity-60" />{bayar ? "Brand / konten" : "Konten"}</span>
              </th>
              <Kepala ikon="check">Status konten</Kepala>
              <Kepala ikon="calendar">Tgl post</Kepala>
              {bayar && <Kepala ikon="wallet">Status bayar</Kepala>}
              {bayar && <Kepala ikon="calendar">Tgl bayar</Kepala>}
              {bayar && <Kepala ikon="wallet" kanan>Fee</Kepala>}
              <Kepala ikon="grid">Platform</Kepala>
              <Kepala ikon="user">Akun</Kepala>
              {bayar && <Kepala ikon="pencil">SOW</Kepala>}
            </tr>
          </thead>
          <tbody>
            {tampil.map((k, i) => {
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
                <tr key={k.id} className="group" style={{ background: i % 2 ? ZEBRA : "var(--card)" }}>
                  <td className="sticky left-0 z-[1] max-w-[150px] border-b border-line/70 px-3 py-2.5 align-middle text-[13px] group-last:border-b-0 sm:max-w-[260px]" style={{ background: i % 2 ? ZEBRA : "var(--card)" }}>
                    <button type="button" onClick={() => onOpen(k)} className="block w-full min-w-[110px] text-left sm:min-w-[170px]" title="Buka detail">
                      
                      <span className="min-w-0">
                        <span className="block truncate font-semibold group-hover:underline group-hover:decoration-line group-hover:underline-offset-2">{k.brand || k.title}</span>
                        {k.brand && <span className="block truncate text-[11.5px] text-ink-2">{k.title}</span>}
                      </span>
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
        <p className="text-[12px] text-ink-2">Ketuk nama atau status untuk membuka detail. Status bayar bisa diubah langsung di sini.</p>
      </div>
    </div>
  );
}
