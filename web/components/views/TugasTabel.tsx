"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { useState } from "react";
import {
  addDays,
  dpNominal,
  isBarter,
  kunciBayar,
  nilaiDeal,
  opsiBayar,
  persenDP,
  pilihBayar,
  sisaBayar,
  statusBayarOf,
  subtotal,
  sudahMasuk,
  TODAY,
  type Deal,
  type Invoice,
  type Item,
} from "@/lib/cuan";
import { rupiah } from "@/lib/format";
import { uangAngka } from "@/lib/uang";
import { Icon } from "../ui/Icon";
import { Segmented } from "../ui/Segmented";
import { PilihanSel, SelEdit } from "../ui/SelEdit";
import { UangInput } from "../ui/UangInput";
import { akunDari, useAkunSaya } from "@/lib/akun";
import { alurOf, beres, keLangkah, labelTayang, lamaMenunggu, langkahOf, macetHari, pesanMacet, telatHari, type Konten } from "@/lib/tugas";
import type { Format, Platform } from "@/lib/types";

const tint = (c: string, n: number) => `color-mix(in oklab, ${c} ${n}%, var(--card))`;
const MERAH = "#e5484d";
const HIJAU = "#30a46c";
const KUNING = "#ffb224";
const BIRU = "#3e7bfa";
// baris selang-seling: sedikit warna aksen palet, buram supaya kolom pertama yang menempel tetap menutup isi di belakangnya
const ZEBRA = "color-mix(in oklab, var(--accent) 6%, var(--card))";
// isian di panel: 16px di HP supaya iPhone tidak zoom
const inp = "w-full rounded-lg border border-line bg-card px-2.5 py-2 text-[16px] text-ink outline-none focus:border-accent sm:py-1.5 sm:text-[13px]";
const labelInp = "mb-1 block text-[11.5px] font-semibold text-ink-2";

type Saring = "semua" | "endorse" | "daily";
type KolomHP = "tgl" | "platform" | "bayar" | "fee";

// tanggal ala Notion: 06/01/2026
const tglAngka = (iso?: string) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
const angka = (n: number) => uangAngka(n);
// warna pill platform, seperti label berwarna di Notion
const WARNA_TAYANG: Record<string, string> = { Mirroring: "#30a46c", Owning: "#a18072", TikTok: "#3e7bfa", Reels: "#8e4ec6", Carousel: "#f76b15", Foto: "#d6409f" };
const warnaTayang = (l: string) => WARNA_TAYANG[l] ?? Object.entries(WARNA_TAYANG).find(([k]) => l.includes(k))?.[1] ?? "#8b8d98";
const WARNA_AKUN = ["#ffb224", "#e93d82", "#12a594", "#6e56cf", "#0090ff"];
const warnaAkun = (a: string) => WARNA_AKUN[[...a].reduce((h, c) => h + c.charCodeAt(0), 0) % WARNA_AKUN.length];

/** Pilihan platform di tabel = label yang sama dengan pill-nya. */
const OPSI_PF: { l: string; ket?: string; patch: Partial<Konten>; endorse?: boolean }[] = [
  { l: "TikTok", patch: { platform: "tiktok" as Platform, format: "Video" as Format, tayang: undefined } },
  { l: "Carousel TikTok", patch: { platform: "tiktok" as Platform, format: "Carousel" as Format, tayang: undefined } },
  { l: "Reels", patch: { platform: "instagram" as Platform, format: "Reels" as Format, tayang: undefined } },
  { l: "Carousel", ket: "Instagram", patch: { platform: "instagram" as Platform, format: "Carousel" as Format, tayang: undefined } },
  { l: "Foto IG", patch: { platform: "instagram" as Platform, format: "Foto" as Format, tayang: undefined } },
  { l: "Mirroring", ket: "Video yang sama di TikTok dan Instagram", patch: { platform: "tiktok" as Platform, format: "Video" as Format, tayang: "mirror" } },
  { l: "Owning", ket: "Diunggah di akun brand", patch: { tayang: "owning" }, endorse: true },
];

function Pill({ warna, children, titik, bungkus }: { warna: string; children: ReactNode; titik?: boolean; bungkus?: boolean }) {
  // bungkus: teks boleh dua baris (kolom sempit di HP) supaya "Menunggu DP" dan "Menunggu barang" tidak sama-sama terpotong
  return (
    <span className={`inline-flex max-w-full gap-1.5 rounded-md px-1.5 py-0.5 text-[12.5px] font-medium ${bungkus ? "items-baseline leading-snug" : "items-center whitespace-nowrap"}`} style={{ background: tint(warna, 22), color: `color-mix(in oklab, ${warna} 55%, var(--ink))` }}>
      {titik && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${bungkus ? "relative -top-px" : ""}`} style={{ background: warna }} />}
      <span className={bungkus ? "min-w-0 [overflow-wrap:anywhere]" : "truncate"}>{children}</span>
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
const kosongSel = <span className="text-ink-2/60">–</span>;

/** Isi kerja sama (SOW dan fee, atau barang barter) yang diubah langsung dari tabel. */
function EditorIsi({ d, onUbahDeal }: { d: Deal; onUbahDeal: (d: Deal) => void }) {
  const barter = isBarter(d);
  const ubahItem = (i: number, p: Partial<Item>) => onUbahDeal({ ...d, items: d.items.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  return (
    <div className="space-y-2.5 p-1.5">
      {barter && (
        <>
          <label className="block">
            <span className={labelInp}>Barang yang diterima</span>
            <input className={inp} value={d.barang ?? ""} placeholder="mis. 2 botol serum" onChange={(e) => onUbahDeal({ ...d, barang: e.target.value || undefined })} />
          </label>
          <label className="block">
            <span className={labelInp}>Perkiraan nilai barang</span>
            <UangInput aria-label="Perkiraan nilai barang" className="!rounded-lg !py-2 sm:!py-1.5 sm:!text-[13px]" value={d.nilaiBarang ?? 0} onChange={(v) => onUbahDeal({ ...d, nilaiBarang: v || undefined })} />
          </label>
        </>
      )}
      <div>
        <span className={labelInp}>{barter ? "SOW (konten yang dibuat)" : "SOW dan fee"}</span>
        <ul className="space-y-1.5">
          {d.items.map((it, i) => (
            <li key={i} className={`grid items-center gap-1 ${barter ? "grid-cols-[48px_1fr_auto]" : "grid-cols-[44px_1fr_auto] sm:grid-cols-[44px_1fr_104px_auto]"}`}>
              <input aria-label={`Jumlah ${it.desc}`} inputMode="numeric" className={`${inp} tnum text-center`} value={it.qty} onChange={(e) => ubahItem(i, { qty: Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1) })} />
              <input aria-label="Nama SOW" className={inp} value={it.desc} placeholder="mis. Reels IG" onChange={(e) => ubahItem(i, { desc: e.target.value })} />
              {!barter && (
                <span className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto">
                  <UangInput aria-label={`Harga ${it.desc}`} className="!rounded-lg !py-2 sm:!py-1.5 sm:!text-[13px]" value={it.price} onChange={(v) => ubahItem(i, { price: v })} />
                </span>
              )}
              <button type="button" onClick={() => onUbahDeal({ ...d, items: d.items.filter((_, j) => j !== i) })} className="rounded-lg px-1.5 py-1 text-ink-2 hover:bg-hl-soft" aria-label={`Hapus ${it.desc}`}>✕</button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => onUbahDeal({ ...d, items: [...d.items, { desc: "", qty: 1, price: 0 }] })} className="mt-1.5 text-[12.5px] font-semibold text-link">+ SOW</button>
      </div>
      {!barter && (
        <div className="space-y-0.5 border-t border-line pt-2 text-[12.5px]">
          <p className="flex justify-between"><span className="text-ink-2">Total fee</span><b className="tnum">{rupiah(subtotal(d.items))}</b></p>
          {d.dp && <p className="flex justify-between text-ink-2"><span>DP {persenDP(d)}%</span><span className="tnum">{rupiah(dpNominal(d))}</span></p>}
        </div>
      )}
      <p className="text-[11.5px] text-ink-2">Invoice yang sudah terkirim tidak ikut berubah.</p>
    </div>
  );
}

/** Tabel to-do ala database Notion: satu baris per konten, label berwarna, tiap sel bisa langsung diubah. Di HP kolomnya diringkas jadi tiga. */
export function TugasTabel({ list, deals, invoices, onOpen, onUbah, onUbahDeal, onBaru }: {
  list: Konten[];
  deals: Deal[];
  invoices: Invoice[];
  onOpen: (k: Konten) => void;
  /** simpan perubahan tugas (status kerja sama ikut diperbarui) */
  onUbah: (k: Konten) => void;
  /** simpan perubahan kerja sama (tugasnya ikut diperbarui) */
  onUbahDeal: (d: Deal) => void;
  onBaru: (endorse: boolean) => void;
}) {
  const saya = useAkunSaya();
  const nEndorse = list.filter((k) => k.alur === "endorse").length;
  const [saring, setSaring] = useState<Saring>("semua");
  // urutan dibekukan selama panel terbuka, supaya baris tidak lompat saat tanggalnya diubah
  const [beku, setBeku] = useState<string[] | null>(null);
  const urut = list
    .filter((k) => saring === "semua" || (saring === "endorse" ? k.alur === "endorse" : k.alur !== "endorse"))
    .sort((a, b) => Number(beres(a)) - Number(beres(b)) || (beres(a) ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  const tampil = beku ? [...urut].sort((a, b) => (beku.indexOf(a.id) + 1 || 1e9) - (beku.indexOf(b.id) + 1 || 1e9)) : urut;
  const onBuka = (b: boolean) => setBeku(b ? tampil.map((k) => k.id) : null);
  const dealOf = (k: Konten) => deals.find((d) => d.id === k.dealId);
  const tempo = (d: Deal) => {
    // jatuh tempo invoice yang belum lunas (invoice DP yang sudah dibayar tidak dihitung)
    const inv = invoices.filter((v) => v.dealId === d.id && v.status !== "Lunas").sort((a, b) => b.date.localeCompare(a.date))[0];
    return inv ? addDays(inv.date, inv.dueDays) : undefined;
  };
  const dealTampil = Array.from(new Set(tampil.map(dealOf).filter(Boolean) as Deal[]));
  const dibayar = dealTampil.filter((d) => !isBarter(d));
  const totalFee = dibayar.reduce((a, d) => a + subtotal(d.items), 0);
  const masuk = dibayar.reduce((a, d) => a + sudahMasuk(d), 0);
  const sisa = dibayar.reduce((a, d) => a + sisaBayar(d), 0);
  const barter = dealTampil.filter(isBarter);
  const bayar = saring !== "daily" && tampil.some((k) => k.alur === "endorse");
  const opsiKolom: { value: KolomHP; label: string }[] = [
    { value: "tgl", label: "Tgl post" },
    { value: "platform", label: "Platform" },
    ...(bayar ? ([{ value: "bayar", label: "Status bayar" }, { value: "fee", label: "Fee" }] as const) : []),
  ];
  const [kolomPilih, setKolom] = useState<KolomHP>("tgl");
  const kolom = opsiKolom.some((o) => o.value === kolomPilih) ? kolomPilih : "tgl";
  const akunDikenal = Array.from(
    new Set([...Object.values(saya), ...list.flatMap((k) => (k.akun ? k.akun.split(" · ") : [])), ...deals.map((d) => d.akun)].map((a) => a?.trim()).filter(Boolean) as string[]),
  ).slice(0, 8);
  const nama = (k: Konten) => k.brand || k.title;

  /* ---------- sel yang bisa diubah, dipakai di laptop dan HP ---------- */
  const selStatus = (k: Konten, hp = false) => {
    const a = alurOf(k);
    const telat = telatHari(k);
    const macet = macetHari(k);
    const tunggu = lamaMenunggu(k);
    const l = langkahOf(k);
    // gerbang DP/barang sudah tertulis di label, cukup lamanya
    const catatan = macet > 0 ? pesanMacet(k, macet) : telat > 0 ? `Telat ${telat} hari` : tunggu > 0 ? (l?.gerbang ? `sudah ${tunggu} hari` : `${hp ? "Menunggu" : "Menunggu brand"} ${tunggu} hari`) : "";
    const sekarang = Math.min(k.stage, a.length);
    return (
      <SelEdit
        label={`Ubah status konten ${nama(k)}`}
        lebar={264}
        onBuka={onBuka}
        isi={
          <span className="block min-w-0">
            <Pill warna={telat || macet ? MERAH : beres(k) ? HIJAU : k.menunggu ? KUNING : BIRU} titik bungkus={hp}>
              {beres(k) ? "Selesai" : l?.nama}
              {k.revisi && !beres(k) ? " (revisi)" : ""}
            </Pill>
            {catatan && <span className={`mt-0.5 block font-semibold leading-tight ${hp ? "text-[12px]" : "text-[11px]"}`} style={macet || telat ? { color: MERAH } : { color: "var(--ink-2)" }}>{catatan}</span>}
          </span>
        }
      >
        {(tutup) => (
          <PilihanSel
            judul="Ubah status konten"
            opsi={[...a, null].map((x, i) => ({
              kunci: x?.id ?? "selesai",
              isi: <Pill warna={x === null ? HIJAU : x.tunggu ? KUNING : BIRU} titik>{x?.nama ?? "Selesai"}</Pill>,
              aktif: i === sekarang,
              onPilih: () => {
                if (i !== sekarang) onUbah(keLangkah(k, i, `Status diubah ke "${x?.nama ?? "Selesai"}" dari tabel`, { revisi: false }));
                tutup();
              },
            }))}
            catatan={
              <button type="button" onClick={() => { tutup(); onOpen(k); }} className="font-semibold text-link">
                Buka detail tugas ›
              </button>
            }
          />
        )}
      </SelEdit>
    );
  };

  const selTgl = (k: Konten, hp = false) => (
    <SelEdit
      label={`Ubah tanggal posting ${nama(k)}`}
      lebar={232}
      onBuka={onBuka}
      isi={
        hp ? (
          <span className="tnum block leading-snug">
            {k.date ? <>{tglAngka(k.date).slice(0, 5)}{k.date.slice(0, 4) !== TODAY.slice(0, 4) && <span className="text-ink-2">/{k.date.slice(2, 4)}</span>}</> : "–"}
            {k.jam && <span className="block text-[12px] text-ink-2">{k.jam}</span>}
          </span>
        ) : (
          <span className="tnum">
            {tglAngka(k.date)}
            {k.jam && <span className="ml-1.5 text-[11.5px] text-ink-2">{k.jam}</span>}
          </span>
        )
      }
    >
      {() => (
        <div className="space-y-2.5 p-1.5">
          <label className="block">
            <span className={labelInp}>Tanggal posting</span>
            <input type="date" className={`${inp} tnum`} value={k.date} onChange={(e) => e.target.value && onUbah({ ...k, date: e.target.value })} />
          </label>
          <label className="block">
            <span className={labelInp}>Jam unggah</span>
            <input type="time" className={`${inp} tnum`} value={k.jam ?? ""} onChange={(e) => onUbah({ ...k, jam: e.target.value || undefined })} />
          </label>
          {k.dealId && <p className="text-[11.5px] text-ink-2">Tanggal posting di Endorsement ikut berubah.</p>}
        </div>
      )}
    </SelEdit>
  );

  const selBayar = (k: Konten, d: Deal | undefined, hp = false) => {
    if (!d) return k.alur === "endorse" ? <Link href="/cuan" className="text-[12px] font-semibold text-link">Catat kerja sama →</Link> : hp ? kosongSel : null;
    const o = statusBayarOf(d);
    const kini = kunciBayar(d);
    return (
      <SelEdit label={`Ubah status bayar ${nama(k)}`} lebar={256} onBuka={onBuka} isi={<Pill warna={o.c} titik bungkus={hp}>{hp ? o.pendek : o.l}</Pill>}>
        {(tutup) => (
          <PilihanSel
            judul={isBarter(d) ? "Status barang barter" : "Status bayar"}
            opsi={opsiBayar(d).map((x) => ({
              kunci: x.k,
              isi: <Pill warna={x.c} titik>{x.l}</Pill>,
              ket: x.k === "dp" ? rupiah(dpNominal(d)) : undefined,
              aktif: x.k === kini,
              onPilih: () => {
                if (x.k !== kini) onUbahDeal(pilihBayar(d, x.k));
                tutup();
              },
            }))}
            catatan={
              <>
                {isBarter(d) ? "Barter: dibayar barang, tanpa invoice." : d.dp ? (d.dp === "awal" ? `Syarat DP ${persenDP(d)}% di awal.` : `Syarat DP ${persenDP(d)}% setelah storyline.`) : "Tanpa DP."}{" "}
                <Link href="/cuan" className="font-semibold text-link">Ubah di Endorsement ›</Link>
              </>
            }
          />
        )}
      </SelEdit>
    );
  };

  const selTglBayar = (d: Deal) => {
    const b = isBarter(d);
    const jt = d.bayar !== "Lunas" && !b ? tempo(d) : undefined;
    const lunas = d.bayar === "Lunas";
    return (
      <SelEdit
        label={`Ubah tanggal bayar ${d.brand}`}
        lebar={236}
        onBuka={onBuka}
        isi={
          lunas ? (
            <span className="tnum">{tglAngka(d.paidDate)}</span>
          ) : d.dpDate && d.dp && !b ? (
            <span className="tnum text-[12px] text-ink-2">DP {tglAngka(d.dpDate)}</span>
          ) : jt ? (
            <span className={`tnum text-[12px] ${jt < TODAY ? "font-semibold text-[#e5484d]" : "text-ink-2"}`}>tempo {tglAngka(jt)}</span>
          ) : (
            kosongSel
          )
        }
      >
        {() => (
          <div className="space-y-2.5 p-1.5">
            {d.dp && !b && (
              <label className="block">
                <span className={labelInp}>Tanggal DP masuk</span>
                <input
                  type="date"
                  className={`${inp} tnum`}
                  value={d.dpDate ?? ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v) onUbahDeal({ ...(["belum", "dp-tagih"].includes(kunciBayar(d)) ? pilihBayar(d, "dp") : d), dpDate: v });
                    else onUbahDeal(d.bayar === "DP" ? pilihBayar(d, "dp-tagih") : { ...d, dpDate: undefined });
                  }}
                />
              </label>
            )}
            <label className="block">
              <span className={labelInp}>{b ? "Tanggal barang diterima" : "Tanggal lunas"}</span>
              <input
                type="date"
                className={`${inp} tnum`}
                value={lunas ? d.paidDate ?? "" : ""}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v) onUbahDeal({ ...d, bayar: "Lunas", paidDate: v });
                  else if (lunas) onUbahDeal(pilihBayar(d, b ? "kirim" : d.dp ? (d.dpDate ? "dp" : "dp-tagih") : "tagih"));
                }}
              />
            </label>
            {jt && <p className="text-[11.5px] text-ink-2">Jatuh tempo invoice: {tglAngka(jt)}</p>}
            <p className="text-[11.5px] text-ink-2">{b ? "Isi tanggal = status ikut jadi Barang diterima." : "Isi tanggal = status ikut jadi Lunas."}</p>
          </div>
        )}
      </SelEdit>
    );
  };

  const selFee = (d: Deal) => (
    <SelEdit
      label={`Ubah ${isBarter(d) ? "nilai barter" : "fee"} ${d.brand}`}
      lebar={340}
      onBuka={onBuka}
      kanan
      isi={
        isBarter(d) ? (
          <span className="block text-right leading-tight">
            <span className="tnum">{d.nilaiBarang ? angka(d.nilaiBarang) : "–"}</span>
            <span className="block text-[11px] text-ink-2">barter</span>
          </span>
        ) : (
          <span className="tnum font-semibold">{angka(nilaiDeal(d))}</span>
        )
      }
    >
      {() => <EditorIsi d={d} onUbahDeal={onUbahDeal} />}
    </SelEdit>
  );

  const selSow = (d: Deal) => (
    <SelEdit label={`Ubah SOW ${d.brand}`} lebar={340} onBuka={onBuka} isi={<span className="block truncate">{isBarter(d) && <Pill warna="#12a594">Barter</Pill>} {d.items.map((i) => `${i.qty}x ${i.desc}`).join(" + ") || kosongSel}</span>}>
      {() => <EditorIsi d={d} onUbahDeal={onUbahDeal} />}
    </SelEdit>
  );

  const selPlatform = (k: Konten) => {
    const lt = labelTayang(k);
    return (
      <SelEdit label={`Ubah platform ${nama(k)}`} lebar={248} onBuka={onBuka} isi={<Pill warna={warnaTayang(lt)}>{lt}</Pill>}>
        {(tutup) => (
          <PilihanSel
            judul="Platform dan format"
            opsi={OPSI_PF.filter((o) => !o.endorse || k.alur === "endorse").map((o) => ({
              kunci: o.l,
              isi: <Pill warna={warnaTayang(o.l)}>{o.l}</Pill>,
              ket: o.ket,
              aktif: o.l === lt,
              onPilih: () => {
                if (o.l !== lt) onUbah({ ...k, ...o.patch, link2: o.patch.tayang === "mirror" ? k.link2 : undefined });
                tutup();
              },
            }))}
          />
        )}
      </SelEdit>
    );
  };

  const selAkun = (k: Konten) => {
    const akun = akunDari(k, saya);
    const otomatis = k.tayang === "owning" ? undefined : akunDari({ ...k, akun: undefined }, saya);
    return (
      <SelEdit
        label={`Ubah akun ${nama(k)}`}
        lebar={248}
        onBuka={onBuka}
        isi={akun ? <span className="flex gap-1">{akun.split(" · ").map((a) => <Pill key={a} warna={warnaAkun(a)}>{a}</Pill>)}</span> : kosongSel}
      >
        {(tutup) => (
          <div>
            <PilihanSel
              judul={k.tayang === "owning" ? "Akun brand yang mengunggah" : "Akun yang mengunggah"}
              opsi={[
                ...(k.tayang === "owning" ? [] : [{ kunci: "_auto", isi: <span className="font-medium">Otomatis</span>, ket: otomatis ? `Sesuai platform: ${otomatis}` : "Akun yang tersambung ke dashboard", aktif: !k.akun, onPilih: () => { onUbah({ ...k, akun: undefined }); tutup(); } }]),
                ...akunDikenal.map((a) => ({ kunci: a, isi: <Pill warna={warnaAkun(a)}>{a}</Pill>, aktif: k.akun === a, onPilih: () => { onUbah({ ...k, akun: a }); tutup(); } })),
              ]}
            />
            <form
              className="flex gap-1 border-t border-line p-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                const v = new FormData(e.currentTarget).get("akun")?.toString().trim();
                if (!v) return;
                onUbah({ ...k, akun: v.startsWith("@") ? v : `@${v}` });
                tutup();
              }}
            >
              <input name="akun" aria-label="Akun lain" className={inp} placeholder="@akun lain" autoCapitalize="none" autoCorrect="off" />
              <button type="submit" className="shrink-0 rounded-lg px-2.5 text-[12.5px] font-semibold text-link hover:bg-hl-soft">Pakai</button>
            </form>
          </div>
        )}
      </SelEdit>
    );
  };

  const ringkasan = (kecil = false) =>
    bayar && dealTampil.length > 0 && (
      <p className={`flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-hl-soft/50 py-2.5 text-ink-2 ${kecil ? "px-3 text-[13px]" : "px-4 text-[12.5px]"}`}>
        {totalFee > 0 && <span>Total fee <b className="tnum text-ink">{rupiah(totalFee)}</b></span>}
        {totalFee > 0 && <span>Sudah masuk <b className="tnum text-ink">{rupiah(masuk)}</b></span>}
        {totalFee > 0 && <span>Belum dibayar <b className="tnum text-ink">{rupiah(sisa)}</b></span>}
        {barter.length > 0 && (
          <span>
            Barter <b className="tnum text-ink">{barter.length}</b>
            {barter.some((d) => d.nilaiBarang) && <> senilai <b className="tnum text-ink">{rupiah(barter.reduce((a, d) => a + (d.nilaiBarang ?? 0), 0))}</b></>}
          </span>
        )}
      </p>
    );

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
                const td = "border-b border-line/70 px-2.5 py-2.5 align-top first:pl-3 last:pr-3";
                return (
                  <tr key={k.id} style={{ background: i % 2 ? ZEBRA : "var(--card)" }}>
                    <td className={td}>
                      <button type="button" onClick={() => onOpen(k)} className="block w-full text-left">
                        <span className="line-clamp-2 font-semibold leading-snug [overflow-wrap:anywhere]">{k.brand || k.title}</span>
                        {k.brand && <span className="block truncate text-[12px] text-ink-2">{k.title}</span>}
                      </button>
                    </td>
                    <td className={td}>{selStatus(k, true)}</td>
                    <td className={`${td} ${kolom === "fee" ? "text-right" : ""}`}>
                      {kolom === "tgl" && selTgl(k, true)}
                      {kolom === "platform" && selPlatform(k)}
                      {kolom === "bayar" && selBayar(k, d, true)}
                      {kolom === "fee" && (d ? selFee(d) : kosongSel)}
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
          {ringkasan(true)}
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
              return (
                <tr key={k.id} className="group" style={{ background: i % 2 ? ZEBRA : "var(--card)" }}>
                  <td className="sticky left-0 z-[1] max-w-[150px] border-b border-line/70 px-3 py-2.5 align-middle text-[13px] group-last:border-b-0 sm:max-w-[260px]" style={{ background: i % 2 ? ZEBRA : "var(--card)" }}>
                    <button type="button" onClick={() => onOpen(k)} className="block w-full min-w-[110px] text-left sm:min-w-[170px]" title="Buka detail">
                      <span className="block truncate font-semibold group-hover:underline group-hover:decoration-line group-hover:underline-offset-2">{k.brand || k.title}</span>
                      {k.brand && <span className="block truncate text-[11.5px] text-ink-2">{k.title}</span>}
                    </button>
                  </td>
                  <td className={sel_td}>{selStatus(k)}</td>
                  <td className={sel_td}>{selTgl(k)}</td>
                  {bayar && <td className={sel_td}>{selBayar(k, d)}</td>}
                  {bayar && <td className={sel_td}>{d ? selTglBayar(d) : null}</td>}
                  {bayar && <td className={`${sel_td} text-right`}>{d ? selFee(d) : null}</td>}
                  <td className={sel_td}>{selPlatform(k)}</td>
                  <td className={sel_td}>{selAkun(k)}</td>
                  {bayar && <td className={`${sel_td} max-w-[280px]`}>{d ? selSow(d) : null}</td>}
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
        {ringkasan()}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => onBaru(saring === "endorse")} className="rounded-xl px-3 py-2 text-[13px] font-semibold text-ink-2 hover:bg-hl-soft">+ Baris baru</button>
        <p className="text-[12px] text-ink-2">Ketuk sel mana saja untuk langsung mengubahnya. Ketuk nama untuk membuka detail.</p>
      </div>
    </div>
  );
}
