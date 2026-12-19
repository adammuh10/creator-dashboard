"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { useState } from "react";
import {
  addDays,
  dpNominal,
  isBarter,
  kunciBayar,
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
} from "@/lib/cuan";
import { rupiah } from "@/lib/format";
import { uangAngka } from "@/lib/uang";
import { Icon } from "../ui/Icon";
import { MenuBaris } from "../ui/MenuBaris";
import { tglN, UrutPilih, useUrut, type DefUrut, type Nilai } from "./Urutan";
import { PilihanSel, SelEdit } from "../ui/SelEdit";
import { KalenderTanggal, tglAngka } from "../ui/Tanggal";
import { akunDari, useAkunSaya } from "@/lib/akun";
import { alurOf, beres, dueOf, warnaLangkah, warnaStatus, keLangkah, labelTayang, lamaMenunggu, langkahOf, macetHari, pesanMacet, telatHari, type Konten } from "@/lib/tugas";
import type { Format, Platform } from "@/lib/types";

const tint = (c: string, n: number) => `color-mix(in oklab, ${c} ${n}%, var(--card))`;
const MERAH = "#e5484d";
// baris selang-seling: sedikit warna aksen palet, buram supaya kolom pertama yang menempel tetap menutup isi di belakangnya
export const ZEBRA = "color-mix(in oklab, var(--accent) 6%, var(--card))";
// isian di panel: 16px di HP supaya iPhone tidak zoom
const inp = "w-full rounded-lg border border-line bg-card px-2.5 py-2 text-[16px] text-ink outline-none focus:border-accent sm:py-1.5 sm:text-[13px]";
const labelInp = "mb-1 block text-[12px] font-semibold text-ink-2 sm:text-[11.5px]";

type Saring = "semua" | "endorse" | "daily";

/** Urutan baris: yang paling dekat ke langkah terakhir paling atas (Siap posting dulu), Selesai paling bawah. */
const URUT_STATUS = ["posting", "kirim-draft", "draft", "take", "barang", "dp-sl", "kirim-sl", "storyline", "dp-awal", "brief"];
export const posisiStatus = (k: Konten) => {
  if (beres(k)) return 99;
  const i = URUT_STATUS.indexOf(langkahOf(k)?.id ?? "");
  return i < 0 ? 50 : i;
};
const angka = (n: number) => uangAngka(n);
// warna pill platform, seperti label berwarna di Notion
const WARNA_TAYANG: Record<string, string> = { Mirroring: "#30a46c", Owning: "#a18072", TikTok: "#3e7bfa", Reels: "#8e4ec6", Carousel: "#f76b15", Foto: "#d6409f" };
const warnaTayang = (l: string) => WARNA_TAYANG[l] ?? Object.entries(WARNA_TAYANG).find(([k]) => l.includes(k))?.[1] ?? "#8b8d98";
const WARNA_AKUN = ["#ffb224", "#e93d82", "#12a594", "#6e56cf", "#0090ff"];
export const warnaAkun = (a: string) => WARNA_AKUN[[...a].reduce((h, c) => h + c.charCodeAt(0), 0) % WARNA_AKUN.length];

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

export function Pill({ warna, children, titik, bungkus }: { warna: string; children: ReactNode; titik?: boolean; bungkus?: boolean }) {
  // bungkus: teks boleh dua baris (kolom sempit di HP) supaya "Menunggu DP" dan "Menunggu barang" tidak sama-sama terpotong
  return (
    <span className={`inline-flex max-w-full gap-1.5 rounded-md px-1.5 py-0.5 text-[12.5px] font-medium ${bungkus ? "items-baseline leading-snug" : "items-center whitespace-nowrap"}`} style={{ background: tint(warna, 22), color: `color-mix(in oklab, ${warna} 55%, var(--ink))` }}>
      {titik && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${bungkus ? "relative -top-px" : ""}`} style={{ background: warna }} />}
      <span className={bungkus ? "min-w-0 [overflow-wrap:anywhere]" : "truncate"}>{children}</span>
    </span>
  );
}

type NamaIkon = Parameters<typeof Icon>[0]["name"];
/** Latar judul kolom: selalu padat (tidak tembus pandang) supaya isi tabel tidak terlihat di belakangnya saat digulir. */
export const LATAR_KEPALA = "linear-gradient(color-mix(in oklab, var(--hl-soft) 70%, transparent), color-mix(in oklab, var(--hl-soft) 70%, transparent)), var(--card)";
/** Latar sel yang menempel (kolom pertama, kolom aksi): warna baris di atas warna kartu yang padat. */
export const latarPadat = (latar: string) => `linear-gradient(${latar}, ${latar}), var(--card)`;
/** Pembungkus tabel: bisa digeser ke samping, tetap padat walau gaya Kaca (lihat .tabel-notion di globals.css). */
export const BUNGKUS_TABEL = "tabel-notion overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]";
type UrutKepala = { aktif: boolean; naik: boolean; onKlik: () => void };
const Panah = ({ naik }: { naik: boolean }) => (
  <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0 text-link" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={naik ? "M6 10V2M2.5 5.5 6 2l3.5 3.5" : "M6 2v8M2.5 6.5 6 10l3.5-3.5"} />
  </svg>
);
export function Kepala({ ikon, children, kanan, urut, nempel }: { ikon: NamaIkon; children: ReactNode; kanan?: boolean; urut?: UrutKepala; nempel?: boolean }) {
  const isi = (
    <span className="inline-flex items-center gap-1.5">
      <Icon name={ikon} className="h-3.5 w-3.5 opacity-60" />
      {children}
      {urut?.aktif && <Panah naik={urut.naik} />}
    </span>
  );
  return (
    <th
      aria-sort={urut?.aktif ? (urut.naik ? "ascending" : "descending") : undefined}
      className={`sticky top-0 whitespace-nowrap border-b border-line px-3 py-2.5 text-[12px] font-semibold text-ink-2 ${nempel ? "left-0 z-[4]" : "z-[2]"} ${kanan ? "text-right" : "text-left"}`}
      style={{ background: LATAR_KEPALA }}
    >
      {urut ? (
        <button type="button" onClick={urut.onKlik} title="Klik untuk mengurutkan" className={`-mx-1.5 -my-1 rounded-md px-1.5 py-1 hover:bg-[color-mix(in_oklab,var(--ink)_7%,transparent)] hover:text-ink ${urut.aktif ? "text-ink" : ""}`}>
          {isi}
        </button>
      ) : (
        isi
      )}
    </th>
  );
}
/** Judul kolom aksi (titik tiga) di ujung kanan, menempel saat tabel digeser. */
export const KepalaAksi = () => (
  <th className="sticky right-0 top-0 z-[4] w-10 border-b border-l border-line px-1" style={{ background: LATAR_KEPALA }}>
    <span className="sr-only">Pilihan</span>
  </th>
);
export const td_aksi = "sticky right-0 z-[1] w-10 border-b border-l border-line/70 px-1 text-center align-middle group-last:border-b-0";

export const sel_td = "whitespace-nowrap border-b border-line/70 px-3 py-2.5 align-middle text-[13px] group-last:border-b-0";
export const kosongSel = <span className="text-ink-2/60">–</span>;

/** Isi panel Status konten: pilih langkah. Selesai minta link postingan dulu, tapi boleh dilewati. */
function IsiStatus({ k, tutup, onUbah, onOpen }: { k: Konten; tutup: () => void; onUbah: (k: Konten) => void; onOpen?: (k: Konten) => void }) {
  const a = alurOf(k);
  const sekarang = Math.min(k.stage, a.length);
  const [isian, setIsian] = useState<{ link: string; link2: string } | null>(null);
  const mirror = k.tayang === "mirror";
  if (isian) {
    const selesai = (pakai: boolean) => {
      const l1 = pakai ? isian.link.trim() : "";
      const l2 = pakai ? isian.link2.trim() : "";
      onUbah(keLangkah(k, a.length, l1 || l2 ? "Sudah terposting (dari tabel)" : 'Status diubah ke "Selesai" dari tabel', { revisi: false, link: l1 || k.link, link2: l2 || k.link2 }));
      tutup();
    };
    const kolom = (f: "link" | "link2", label: string) => (
      <label className="block">
        <span className={labelInp}>{label}</span>
        <input type="url" inputMode="url" autoFocus={f === "link"} className={inp} value={isian[f]} placeholder="https://…" onChange={(e) => setIsian({ ...isian, [f]: e.target.value })} />
      </label>
    );
    return (
      <form className="space-y-2.5 p-1.5" onSubmit={(e) => { e.preventDefault(); selesai(true); }}>
        <p className="text-[12.5px] font-semibold">Tandai selesai</p>
        {kolom("link", k.tayang === "owning" ? "Link postingan di akun brand" : mirror ? "Link TikTok" : "Link postingan")}
        {mirror && kolom("link2", "Link Instagram")}
        <p className="text-[12px] text-ink-2 sm:text-[11.5px]">Tempel link supaya views dan sampulnya tersambung. Belum ada? Lewati saja, link bisa ditempel nanti.</p>
        <div className="flex justify-end gap-1.5">
          <button type="button" onClick={() => selesai(false)} className="rounded-lg px-3 py-1.5 text-[12.5px] font-semibold text-ink-2 hover:bg-hl-soft">Lewati</button>
          <button type="submit" disabled={!isian.link.trim() && !isian.link2.trim()} className="inline-flex items-center gap-1 rounded-lg bg-[var(--btn)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--on-btn)] disabled:opacity-40">
            <Icon name="check" className="h-3.5 w-3.5 shrink-0" />Selesai
          </button>
        </div>
      </form>
    );
  }
  return (
    <PilihanSel
      judul="Ubah status konten"
      opsi={[...a, null].map((x, i) => ({
        kunci: x?.id ?? "selesai",
        isi: <Pill warna={warnaLangkah(x)} titik>{x?.nama ?? "Selesai"}</Pill>,
        aktif: i === sekarang,
        onPilih: () => {
          if (i === sekarang) return tutup();
          // selesai tanpa link: tanya link dulu (boleh dilewati)
          if (x === null && !k.link && !k.link2) return setIsian({ link: "", link2: "" });
          onUbah(keLangkah(k, i, `Status diubah ke "${x?.nama ?? "Selesai"}" dari tabel`, { revisi: false }));
          tutup();
        },
      }))}
      catatan={
        onOpen ? (
          <button type="button" onClick={() => { tutup(); onOpen(k); }} className="font-semibold text-link">
            Buka detail tugas ›
          </button>
        ) : (
          <Link href="/tugas" className="font-semibold text-link">Buka di To-do list ›</Link>
        )
      }
    />
  );
}

/** Panel tanggal bayar: tanggal DP masuk dan tanggal lunas (atau barang diterima), pilih salah satu lalu klik tanggalnya. */
function IsiTglBayar({ d, jt, tutup, onUbahDeal }: { d: Deal; jt?: string; tutup: () => void; onUbahDeal: (d: Deal) => void }) {
  const b = isBarter(d);
  const lunas = d.bayar === "Lunas";
  const adaDp = !!d.dp && !b;
  const [pilih, setPilih] = useState<"dp" | "lunas">(adaDp && !d.dpDate && !lunas ? "dp" : "lunas");
  const ubahDp = (v?: string) => {
    if (v) onUbahDeal({ ...(["belum", "dp-tagih"].includes(kunciBayar(d)) ? pilihBayar(d, "dp") : d), dpDate: v });
    else onUbahDeal(d.bayar === "DP" ? pilihBayar(d, "dp-tagih") : { ...d, dpDate: undefined, dpJumlah: undefined });
  };
  const ubahLunas = (v?: string) => {
    if (v) onUbahDeal({ ...d, bayar: "Lunas", paidDate: v });
    else if (lunas) onUbahDeal(pilihBayar(d, b ? "kirim" : d.dp ? (d.dpDate ? "dp" : "dp-tagih") : "tagih"));
  };
  const tab = (v: "dp" | "lunas", l: string, tgl?: string) => (
    <button
      type="button"
      aria-pressed={pilih === v}
      onClick={() => setPilih(v)}
      className={`flex-1 rounded-md px-2 py-1.5 text-left text-[12px] font-semibold ${pilih === v ? "bg-card text-ink shadow-[0_1px_2px_rgba(0,0,0,.08)]" : "text-ink-2"}`}
    >
      {l}
      <span className="tnum block font-normal text-ink-2">{tgl ? tglAngka(tgl) : "Kosong"}</span>
    </button>
  );
  return (
    <div>
      {adaDp ? (
        <div className="mx-1.5 mt-1.5 flex gap-1 rounded-lg bg-hl-soft p-1">
          {tab("dp", "DP masuk", d.dpDate)}
          {tab("lunas", "Lunas", lunas ? d.paidDate : undefined)}
        </div>
      ) : (
        <p className={`${labelInp} px-2.5 pt-2`}>{b ? "Tanggal barang diterima" : "Tanggal lunas"}</p>
      )}
      <KalenderTanggal
        key={pilih}
        value={pilih === "dp" ? d.dpDate : lunas ? d.paidDate : undefined}
        onPilih={(iso) => {
          (pilih === "dp" ? ubahDp : ubahLunas)(iso);
          tutup();
        }}
        bawah={
          <div className="space-y-0.5 px-1 text-[12px] text-ink-2 sm:text-[11.5px]">
            {jt && <p className="tnum">{`Tanggal payment invoice: ${tglAngka(jt)}`}</p>}
            <p>{pilih === "dp" ? "Isi tanggal = status ikut jadi DP masuk." : b ? "Isi tanggal = status ikut jadi Barang diterima." : "Isi tanggal = status ikut jadi Lunas."}</p>
          </div>
        }
      />
    </div>
  );
}

/** Sel Status konten (label berwarna + telat/menunggu), bisa diubah langsung. Dipakai di To-do list dan Endorsement. */
export function SelStatusKonten({ k, nama, onUbah, onOpen, onBuka }: { k: Konten; nama: string; onUbah: (k: Konten) => void; onOpen?: (k: Konten) => void; onBuka?: (b: boolean) => void }) {
  const telat = telatHari(k);
  const macet = macetHari(k);
  const tunggu = lamaMenunggu(k);
  const l = langkahOf(k);
  // gerbang DP/barang sudah tertulis di label, cukup lamanya
  const catatan = macet > 0 ? pesanMacet(k, macet) : telat > 0 ? `Telat ${telat} hari` : tunggu > 0 ? (l?.gerbang ? `sudah ${tunggu} hari` : `Menunggu brand ${tunggu} hari`) : "";
  return (
    <SelEdit
      label={`Ubah status konten ${nama}`}
      lebar={264}
      onBuka={onBuka}
      isi={
        <span className="block min-w-0">
          <Pill warna={warnaStatus(k)} titik>
            {beres(k) ? "Selesai" : l?.nama}
            {k.revisi && !beres(k) ? " (revisi)" : ""}
          </Pill>
          {catatan && <span className="mt-0.5 block text-[12px] font-semibold leading-tight sm:text-[11px]" style={macet || telat ? { color: MERAH } : { color: "var(--ink-2)" }}>{catatan}</span>}
        </span>
      }
    >
      {(tutup) => <IsiStatus k={k} tutup={tutup} onUbah={onUbah} onOpen={onOpen} />}
    </SelEdit>
  );
}

/** Sel Status bayar / status barang barter. */
export function SelBayar({ d, nama, onUbahDeal, onBuka, diEndorsement }: { d: Deal; nama: string; onUbahDeal: (d: Deal) => void; onBuka?: (b: boolean) => void; diEndorsement?: boolean }) {
  const o = statusBayarOf(d);
  const kini = kunciBayar(d);
  return (
    <SelEdit label={`Ubah status bayar ${nama}`} lebar={256} onBuka={onBuka} isi={<Pill warna={o.c} titik>{o.l}</Pill>}>
      {(tutup) => (
        <PilihanSel
          judul={isBarter(d) ? "Status barang barter" : "Status bayar"}
          opsi={opsiBayar(d).map((x) => ({
            kunci: x.k,
            isi: <Pill warna={x.c} titik>{x.l}</Pill>,
            ket: x.k === "dp" ? rupiah(d.dpJumlah ?? dpNominal(d)) : undefined,
            aktif: x.k === kini,
            onPilih: () => {
              if (x.k !== kini) onUbahDeal(pilihBayar(d, x.k));
              tutup();
            },
          }))}
          catatan={
            <>
              {isBarter(d) ? "Barter: dibayar barang, tanpa invoice." : d.dp ? (d.dp === "awal" ? `Syarat DP ${persenDP(d)}% di awal.` : `Syarat DP ${persenDP(d)}% setelah storyline.`) : "Tanpa DP."}
              {!diEndorsement && <>{" "}<Link href="/cuan" className="font-semibold text-link">Ubah di Endorsement ›</Link></>}
            </>
          }
        />
      )}
    </SelEdit>
  );
}

/** Tanggal payment (jatuh tempo) invoice yang belum lunas (invoice DP yang sudah dibayar tidak dihitung). */
const tempoDari = (d: Deal, invoices: Invoice[]) => {
  const inv = invoices.filter((v) => v.dealId === d.id && v.status !== "Lunas").sort((a, b) => b.date.localeCompare(a.date))[0];
  return inv ? addDays(inv.date, inv.dueDays) : undefined;
};

/** Sel Tgl bayar: tanggal lunas / DP masuk / tanggal payment, bisa diisi langsung. */
export function SelTglBayar({ d, invoices, onUbahDeal, onBuka }: { d: Deal; invoices: Invoice[]; onUbahDeal: (d: Deal) => void; onBuka?: (b: boolean) => void }) {
  const b = isBarter(d);
  const jt = d.bayar !== "Lunas" && !b ? tempoDari(d, invoices) : undefined;
  const lunas = d.bayar === "Lunas";
  return (
    <SelEdit
      label={`Ubah tanggal bayar ${d.brand}`}
      lebar={288}
      onBuka={onBuka}
      isi={
        lunas ? (
          <span className="tnum">{tglAngka(d.paidDate)}</span>
        ) : d.dpDate && d.dp && !b ? (
          <span className="tnum text-[12px] text-ink-2">DP {tglAngka(d.dpDate)}</span>
        ) : jt ? (
          <span className={`tnum text-[12px] ${jt < TODAY ? "font-semibold text-[#e5484d]" : "text-ink-2"}`}>{`payment ${tglAngka(jt)}`}</span>
        ) : (
          kosongSel
        )
      }
    >
      {(tutup) => <IsiTglBayar d={d} jt={jt} tutup={tutup} onUbahDeal={onUbahDeal} />}
    </SelEdit>
  );
}

/** Sel tanggal posting: kalender ala Notion + jam (jam hanya kalau ada tugasnya). */
export function SelTglPost({ nilai, jam, label, onTgl, onJam, catatan, onBuka }: {
  nilai?: string;
  jam?: string;
  label: string;
  onTgl: (iso: string | undefined) => void;
  onJam?: (jam: string | undefined) => void;
  catatan?: string;
  onBuka?: (b: boolean) => void;
}) {
  return (
    <SelEdit
      label={label}
      lebar={288}
      onBuka={onBuka}
      isi={
        nilai ? (
          <span className="tnum">
            {tglAngka(nilai)}
            {jam && <span className="ml-1.5 text-[12px] text-ink-2 sm:text-[11.5px]">{jam}</span>}
          </span>
        ) : (
          <span className="text-ink-2/60">Kosong</span>
        )
      }
    >
      {(tutup) => (
        <KalenderTanggal
          value={nilai}
          onPilih={(iso) => {
            onTgl(iso);
            tutup();
          }}
          bawah={
            onJam || catatan ? (
              <>
                {onJam && (
                  <label className="block px-1">
                    <span className={labelInp}>Jam unggah</span>
                    <input type="time" className={`${inp} tnum`} value={jam ?? ""} onChange={(e) => onJam(e.target.value || undefined)} />
                  </label>
                )}
                {catatan && <p className="mt-1.5 px-1 text-[12px] text-ink-2 sm:text-[11.5px]">{catatan}</p>}
              </>
            ) : undefined
          }
        />
      )}
    </SelEdit>
  );
}

/* ---------- Urutan tabel (dipakai juga oleh tabel kerja sama di Endorsement) ---------- */
// Status bayar: telat dulu (perlu dikejar), lalu sesuai alur bayar, lunas paling bawah
const URUT_BAYAR: Record<string, number> = { telat: 0, belum: 1, "dp-tagih": 2, dp: 3, kirim: 3, tagih: 4, lunas: 5, terima: 5 };
export const nilaiBayar = (d: Deal) => URUT_BAYAR[kunciBayar(d)] ?? 9;
/** tanggal payment terdekat dulu, yang belum ada tanggalnya sesudahnya, yang sudah lunas paling bawah */
export const nilaiTglBayar = (d: Deal, invoices: Invoice[]): Nilai[] => {
  if (d.bayar === "Lunas") return [2, tglN(d.paidDate)];
  const jt = isBarter(d) ? undefined : tempoDari(d, invoices);
  return jt ? [0, tglN(jt)] : [1, tglN(d.dpDate)];
};
export const nilaiFee = (d: Deal) => (isBarter(d) ? d.nilaiBarang ?? 0 : subtotal(d.items));
export const KET_BAYAR = "Telat bayar paling atas, Lunas paling bawah";
export const KET_TGL_BAYAR = "Tanggal payment terdekat dulu, yang sudah lunas paling bawah";
export const KET_FEE = "Barter dihitung dari perkiraan nilai barangnya";

function defUrutTugas(dealOf: (k: Konten) => Deal | undefined, invoices: Invoice[], saya: Parameters<typeof akunDari>[1], bayar: boolean): DefUrut<Konten>[] {
  const lewatDeal = (f: (d: Deal) => Nilai[]) => (k: Konten) => {
    const d = dealOf(k);
    return d ? f(d) : [undefined];
  };
  return [
    // Selesai: yang terbaru di atas grupnya; yang lain: tenggat terdekat (yang telat duluan)
    { kunci: "prioritas", label: "Prioritas", ket: "Paling dekat ke posting di atas, Selesai paling bawah", naik: true, nilai: (k) => [posisiStatus(k), beres(k) ? -(tglN(k.date) ?? 0) : tglN(dueOf(k))] },
    { kunci: "tenggat", label: "Tenggat terdekat", ket: "Yang telat paling atas, Selesai paling bawah", naik: true, nilai: (k) => [beres(k) ? 1 : 0, tglN(dueOf(k))] },
    { kunci: "tglpost", label: "Tanggal posting", ket: "Paling awal dulu, yang belum diisi paling bawah", naik: true, nilai: (k) => [tglN(k.date)] },
    ...(bayar
      ? ([
          { kunci: "bayar", label: "Status bayar", ket: KET_BAYAR, naik: true, nilai: lewatDeal((d) => [nilaiBayar(d)]) },
          { kunci: "tglbayar", label: "Tanggal bayar", ket: KET_TGL_BAYAR, naik: true, nilai: lewatDeal((d) => nilaiTglBayar(d, invoices)) },
          { kunci: "fee", label: "Fee terbesar", ket: KET_FEE, naik: false, nilai: lewatDeal((d) => [-nilaiFee(d)]) },
        ] as DefUrut<Konten>[])
      : []),
    { kunci: "nama", label: "Nama A–Z", naik: true, nilai: (k) => [k.brand || k.title] },
    { kunci: "platform", label: "Platform", naik: true, diMenu: false, nilai: (k) => [labelTayang(k)] },
    { kunci: "akun", label: "Akun", naik: true, diMenu: false, nilai: (k) => [akunDari(k, saya) || undefined] },
  ];
}

/** Tabel to-do ala database Notion: satu baris per konten, label berwarna, tiap sel bisa langsung diubah. Di HP tabelnya digeser ke samping. */
export function TugasTabel({ list, deals, invoices, onOpen, onUbah, onUbahDeal, onBaru, onHapus }: {
  list: Konten[];
  deals: Deal[];
  invoices: Invoice[];
  onOpen: (k: Konten) => void;
  /** simpan perubahan tugas (status kerja sama ikut diperbarui) */
  onUbah: (k: Konten) => void;
  /** simpan perubahan kerja sama (tugasnya ikut diperbarui) */
  onUbahDeal: (d: Deal) => void;
  onBaru: (endorse: boolean) => void;
  /** hapus tugas (konfirmasi di pemanggil) */
  onHapus?: (id: string) => void;
}) {
  const saya = useAkunSaya();
  const nEndorse = list.filter((k) => k.alur === "endorse").length;
  const [saring, setSaring] = useState<Saring>("semua");
  // urutan dibekukan selama panel terbuka, supaya baris tidak lompat saat tanggalnya diubah
  const [beku, setBeku] = useState<string[] | null>(null);
  const tersaring = list.filter((k) => saring === "semua" || (saring === "endorse" ? k.alur === "endorse" : k.alur !== "endorse"));
  const bayar = saring !== "daily" && tersaring.some((k) => k.alur === "endorse");
  const dealOf = (k: Konten) => deals.find((d) => d.id === k.dealId);
  const defs = defUrutTugas(dealOf, invoices, saya, bayar);
  const u = useUrut<Konten>(defs);
  const urut = u.sortir(tersaring);
  const tampil = beku ? [...urut].sort((a, b) => (beku.indexOf(a.id) + 1 || 1e9) - (beku.indexOf(b.id) + 1 || 1e9)) : urut;
  const onBuka = (b: boolean) => setBeku(b ? tampil.map((k) => k.id) : null);
  const dealTampil = Array.from(new Set(tampil.map(dealOf).filter(Boolean) as Deal[]));
  const dibayar = dealTampil.filter((d) => !isBarter(d));
  const totalFee = dibayar.reduce((a, d) => a + subtotal(d.items), 0);
  const masuk = dibayar.reduce((a, d) => a + sudahMasuk(d), 0);
  const sisa = dibayar.reduce((a, d) => a + sisaBayar(d), 0);
  const barter = dealTampil.filter(isBarter);
  const akunDikenal = Array.from(
    new Set([...Object.values(saya), ...list.flatMap((k) => (k.akun ? k.akun.split(" · ") : [])), ...deals.map((d) => d.akun)].map((a) => a?.trim()).filter(Boolean) as string[]),
  ).slice(0, 8);
  const nama = (k: Konten) => k.brand || k.title;

  /* ---------- sel yang bisa diubah, dipakai di laptop dan HP ---------- */
  const selStatus = (k: Konten) => <SelStatusKonten k={k} nama={nama(k)} onUbah={onUbah} onOpen={onOpen} onBuka={onBuka} />;

  const selTgl = (k: Konten) => (
    <SelTglPost
      label={`Ubah tanggal posting ${nama(k)}`}
      nilai={k.date || undefined}
      jam={k.jam}
      onBuka={onBuka}
      onTgl={(iso) => onUbah({ ...k, date: iso ?? "" })}
      onJam={(jam) => onUbah({ ...k, jam })}
      catatan={k.dealId ? "Tanggal posting di Endorsement ikut berubah." : undefined}
    />
  );

  const selBayar = (k: Konten, d: Deal | undefined) => {
    if (!d) return k.alur === "endorse" ? <Link href="/cuan" className="text-[12px] font-semibold text-link">Catat kerja sama →</Link> : null;
    return <SelBayar d={d} nama={nama(k)} onUbahDeal={onUbahDeal} onBuka={onBuka} />;
  };
  const selTglBayar = (d: Deal) => <SelTglBayar d={d} invoices={invoices} onUbahDeal={onUbahDeal} onBuka={onBuka} />;

  // Fee dan SOW tidak diubah di sini: ikut invoice di Endorsement (angka fee membuka invoice-nya)
  const isiFee = (d: Deal) =>
    isBarter(d) ? (
      <span className="block text-right leading-tight">
        <span className="tnum">{d.nilaiBarang ? angka(d.nilaiBarang) : "–"}</span>
        <span className="block text-[12px] text-ink-2 sm:text-[11px]">barter</span>
      </span>
    ) : (
      <Link href={`/cuan?deal=${d.id}`} className="tnum font-semibold decoration-line underline-offset-2 hover:underline" title="Buka invoice di Endorsement">
        {angka(subtotal(d.items))}
      </Link>
    );
  const isiSow = (d: Deal) => {
    const sow = d.items.map((i) => `${i.qty}x ${i.desc}`).join(" + ");
    return (
      <span className="block max-w-[280px] truncate" title={sow}>
        {isBarter(d) && <Pill warna="#12a594">Barter</Pill>} {sow || kosongSel}
      </span>
    );
  };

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

  const ringkasan = () =>
    bayar && dealTampil.length > 0 && (
      <p className="sticky bottom-0 left-0 z-[3] flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-3 py-2.5 text-[13px] text-ink-2 sm:px-4 sm:text-[12.5px]" style={{ background: latarPadat("color-mix(in oklab, var(--hl-soft) 50%, transparent)") }}>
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
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-[13px] sm:text-[12px]">
        {([["semua", "Semua", list.length], ["endorse", "Endorse", nEndorse], ["daily", "Non-endorse", list.length - nEndorse]] as [Saring, string, number][]).map(([v, l, n]) => (
          <button key={v} type="button" onClick={() => setSaring(v)} aria-pressed={saring === v} className={`rounded-full border px-3 py-1.5 font-semibold sm:px-2.5 sm:py-1 ${saring === v ? "border-transparent bg-[var(--btn)] text-[var(--on-btn)]" : "border-line bg-card hover:bg-hl-soft"}`}>
            {l} <span className="opacity-70">{n}</span>
          </button>
        ))}
        <div className="ml-auto">
          <UrutPilih defs={defs} u={u} />
        </div>
      </div>

      {/* HP: tabel sama seperti di laptop, digeser ke samping; kolom pertama tetap menempel */}
      <p className="mb-1.5 flex items-center gap-1 text-[12px] text-ink-2 sm:hidden">Geser tabel ke samping untuk kolom lainnya <span aria-hidden>→</span></p>
      <div className={`${BUNGKUS_TABEL} rounded-2xl border border-line bg-card shadow-[0_1px_2px_rgba(0,0,0,.04)]`}>
        <table className="w-full border-separate border-spacing-0 text-[13px] [&_tbody_tr:last-child_td]:border-b-0">
          <thead>
            <tr>
              <Kepala ikon="file" nempel urut={u.kepala("nama")}>{bayar ? "Brand / konten" : "Konten"}</Kepala>
              <Kepala ikon="check" urut={u.kepala("prioritas")}>Status konten</Kepala>
              <Kepala ikon="calendar" urut={u.kepala("tglpost")}>Tgl post</Kepala>
              {bayar && <Kepala ikon="wallet" urut={u.kepala("bayar")}>Status bayar</Kepala>}
              {bayar && <Kepala ikon="calendar" urut={u.kepala("tglbayar")}>Tgl bayar</Kepala>}
              {bayar && <Kepala ikon="wallet" kanan urut={u.kepala("fee")}>Fee</Kepala>}
              <Kepala ikon="grid" urut={u.kepala("platform")}>Platform</Kepala>
              <Kepala ikon="user" urut={u.kepala("akun")}>Akun</Kepala>
              {bayar && <Kepala ikon="pencil">SOW</Kepala>}
              <KepalaAksi />
            </tr>
          </thead>
          <tbody>
            {tampil.map((k, i) => {
              const d = dealOf(k);
              return (
                <tr key={k.id} className="group" style={{ background: i % 2 ? ZEBRA : "var(--card)" }}>
                  <td className="sticky left-0 z-[1] max-w-[150px] border-b border-line/70 px-3 py-2.5 align-middle text-[13px] group-last:border-b-0 sm:max-w-[260px]" style={{ background: latarPadat(i % 2 ? ZEBRA : "var(--card)") }}>
                    <button type="button" onClick={() => onOpen(k)} className="block w-full min-w-[110px] text-left sm:min-w-[170px]" title="Buka detail">
                      <span className="block truncate font-semibold group-hover:underline group-hover:decoration-line group-hover:underline-offset-2">{k.brand || k.title}</span>
                      {k.brand && <span className="block truncate text-[12px] text-ink-2 sm:text-[11.5px]">{k.title}</span>}
                    </button>
                  </td>
                  <td className={sel_td}>{selStatus(k)}</td>
                  <td className={sel_td}>{selTgl(k)}</td>
                  {bayar && <td className={sel_td}>{selBayar(k, d)}</td>}
                  {bayar && <td className={sel_td}>{d ? selTglBayar(d) : null}</td>}
                  {bayar && <td className={`${sel_td} text-right`}>{d ? isiFee(d) : null}</td>}
                  <td className={sel_td}>{selPlatform(k)}</td>
                  <td className={sel_td}>{selAkun(k)}</td>
                  {bayar && <td className={`${sel_td} max-w-[280px]`}>{d ? isiSow(d) : null}</td>}
                  <td className={td_aksi} style={{ background: latarPadat(i % 2 ? ZEBRA : "var(--card)") }}>
                    <MenuBaris
                      label={`Pilihan untuk ${nama(k)}`}
                      aksi={[
                        { label: "Buka detail", icon: "pencil", onClick: () => onOpen(k) },
                        ...(onHapus ? [{ label: "Hapus tugas", icon: "trash", bahaya: true, onClick: () => onHapus(k.id) }] : []),
                      ]}
                    />
                  </td>
                </tr>
              );
            })}
            {!tampil.length && (
              <tr>
                <td colSpan={10} className="px-3 py-8 text-center text-[13px] text-ink-2">{saring === "endorse" ? "Belum ada konten endorse." : "Belum ada konten."}</td>
              </tr>
            )}
          </tbody>
        </table>
        {ringkasan()}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => onBaru(saring === "endorse")} className="rounded-xl px-3 py-2 text-[13px] font-semibold text-ink-2 hover:bg-hl-soft">+ Baris baru</button>
        <p className="text-[12px] text-ink-2">Ketuk sel untuk langsung mengubahnya. Fee dan SOW mengikuti invoice di Endorsement.</p>
      </div>
    </div>
  );
}
