import { DS } from "./dataset";
import { supabaseReady } from "./supabase";
import { engagement } from "./data";
import type { Platform } from "./types";

export type StatusKonten = "Deal" | "Draft" | "Revisi" | "Approved" | "Posted";
export type StatusBayar = "Belum" | "Ditagih" | "Lunas" | "Telat";
export interface Item { desc: string; qty: number; price: number }
export interface BillTo { name: string; address: string; pic: string; email: string }
export interface Deal {
  id: string;
  brand: string;
  akun: string;
  items: Item[];
  postDate: string; // YYYY-MM-DD
  konten: StatusKonten;
  bayar: StatusBayar;
  paidDate?: string;
  billTo: BillTo;
}
export type Pajak = "none" | "pph21" | "pph21x" | "pph23";
export interface Invoice {
  id: string;
  no: string;
  dealId: string;
  date: string;
  dueDays: number;
  items: Item[];
  billTo: BillTo;
  pajak: Pajak;
  grossUp: boolean;
  view: "rinci" | "ringkas";
  status: "Draft" | "Terkirim" | "Lunas" | "Telat";
  paidDate?: string;
}
export interface Penagih {
  nama: string;
  hp: string;
  nik: string;
  npwp: string;
  bank: string;
  rek: string;
  atasNama: string;
  kota: string;
  ttd: string | null;
}

export const PAJAK: Record<Pajak, { label: string; rate: number }> = {
  none: { label: "Tidak dipotong", rate: 0 },
  pph21: { label: "PPh 21 2,5%", rate: 0.025 },
  pph21x: { label: "PPh 21 3% (tanpa NPWP)", rate: 0.03 },
  pph23: { label: "PPh 23 2%", rate: 0.02 },
};

const bill = (name: string, address: string, pic: string, email: string): BillTo => ({ name, address, pic, email });

export const DEALS: Deal[] = [
  { id: "d1", brand: "GlowLab", akun: "@sarita", items: [{ desc: "Reels IG", qty: 1, price: 1_200_000 }, { desc: "Mirroring TikTok", qty: 1, price: 300_000 }], postDate: "2026-12-02", konten: "Draft", bayar: "Belum", billTo: bill("PT Glow Lab Indonesia", "Jl. Kemang Raya 12, Jakarta", "Rina", "rina@glowlab.id") },
  { id: "d2", brand: "Sunny Co", akun: "@sarita", items: [{ desc: "Video TikTok", qty: 1, price: 1_000_000 }], postDate: "2026-11-20", konten: "Posted", bayar: "Telat", billTo: bill("CV Sunny Kreasi", "Jl. Dago 88, Bandung", "Andi", "andi@sunnyco.id") },
  { id: "d3", brand: "Kopi Pagi", akun: "@sarita", items: [{ desc: "Video TikTok", qty: 1, price: 800_000 }], postDate: "2026-11-12", konten: "Posted", bayar: "Lunas", paidDate: "2026-11-19", billTo: bill("PT Kopi Pagi Nusantara", "Jl. Panglima Polim 5, Jakarta", "Dita", "dita@kopipagi.id") },
  { id: "d4", brand: "Rumah Rapi", akun: "@sarita", items: [{ desc: "Carousel IG", qty: 1, price: 700_000 }], postDate: "2026-12-05", konten: "Deal", bayar: "Belum", billTo: bill("Rumah Rapi", "Surabaya", "Yoga", "halo@rumahrapi.id") },
  { id: "d5", brand: "Lumi Skin", akun: "@sarita", items: [{ desc: "Reels IG", qty: 2, price: 1_100_000 }, { desc: "IG Story", qty: 3, price: 150_000 }], postDate: "2026-11-03", konten: "Posted", bayar: "Lunas", paidDate: "2026-11-14", billTo: bill("PT Lumi Kosmetika", "Jl. Sudirman 21, Jakarta", "Maya", "maya@lumiskin.id") },
  { id: "d6", brand: "Teh Senja", akun: "@sarita", items: [{ desc: "Video TikTok", qty: 2, price: 900_000 }], postDate: "2026-10-18", konten: "Posted", bayar: "Lunas", paidDate: "2026-10-30", billTo: bill("PT Senja Rasa", "Bandung", "Fikri", "fikri@tehsenja.id") },
  { id: "d7", brand: "GlowLab", akun: "@sarita", items: [{ desc: "Reels IG", qty: 1, price: 1_100_000 }], postDate: "2026-09-22", konten: "Posted", bayar: "Lunas", paidDate: "2026-10-04", billTo: bill("PT Glow Lab Indonesia", "Jl. Kemang Raya 12, Jakarta", "Rina", "rina@glowlab.id") },
  { id: "d8", brand: "Hijab Hana", akun: "@sarita", items: [{ desc: "Video TikTok", qty: 1, price: 850_000 }, { desc: "Hak pakai 1 bulan", qty: 1, price: 250_000 }], postDate: "2026-09-08", konten: "Posted", bayar: "Lunas", paidDate: "2026-09-20", billTo: bill("Hana Moslem Wear", "Yogyakarta", "Hana", "hana@hijabhana.id") },
  { id: "d9", brand: "Sampo Segar", akun: "@sarita", items: [{ desc: "Reels IG", qty: 1, price: 950_000 }], postDate: "2026-08-15", konten: "Posted", bayar: "Lunas", paidDate: "2026-08-29", billTo: bill("PT Segar Abadi", "Tangerang", "Rudi", "rudi@segar.id") },
];

export const DEFAULT_PENAGIH: Penagih = {
  nama: "Sarita Dewi",
  hp: "0812 0000 7788",
  nik: "3174 0000 0000 0012",
  npwp: "3174 0000 0000 0012",
  bank: "BCA",
  rek: "123 000 7890",
  atasNama: "Sarita Dewi",
  kota: "Jakarta",
  ttd: null,
};

export const subtotal = (items: Item[]) => items.reduce((a, i) => a + i.qty * i.price, 0);

/** Hitung tagihan. Gross-up: harga dinaikkan supaya setelah dipotong tetap terima subtotal. */
export function hitung(inv: Pick<Invoice, "items" | "pajak" | "grossUp">) {
  const rate = PAJAK[inv.pajak].rate;
  const net0 = subtotal(inv.items);
  let items = inv.items;
  let billed = net0;
  if (inv.grossUp && rate > 0) {
    billed = Math.ceil(net0 / (1 - rate) / 1000) * 1000;
    let acc = 0;
    items = inv.items.map((it, i) => {
      if (i === inv.items.length - 1) {
        const rest = billed - acc;
        return { ...it, price: Math.round(rest / it.qty) };
      }
      const p = Math.ceil((it.price / (1 - rate)) / 1000) * 1000;
      acc += p * it.qty;
      return { ...it, price: p };
    });
  }
  const potongan = Math.round(billed * rate);
  return { items, billed, potongan, net: billed - potongan, rate };
}

const SATUAN = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
export function terbilang(n: number): string {
  n = Math.floor(n);
  if (n < 12) return SATUAN[n];
  if (n < 20) return `${terbilang(n - 10)} belas`;
  if (n < 100) return `${terbilang(Math.floor(n / 10))} puluh ${terbilang(n % 10)}`.trim();
  if (n < 200) return `seratus ${terbilang(n - 100)}`.trim();
  if (n < 1000) return `${terbilang(Math.floor(n / 100))} ratus ${terbilang(n % 100)}`.trim();
  if (n < 2000) return `seribu ${terbilang(n - 1000)}`.trim();
  if (n < 1e6) return `${terbilang(Math.floor(n / 1000))} ribu ${terbilang(n % 1000)}`.trim();
  if (n < 1e9) return `${terbilang(Math.floor(n / 1e6))} juta ${terbilang(n % 1e6)}`.trim();
  return `${terbilang(Math.floor(n / 1e9))} miliar ${terbilang(n % 1e9)}`.trim();
}
export const terbilangRupiah = (n: number) => {
  const t = terbilang(n).replace(/\s+/g, " ");
  return `${t.charAt(0).toUpperCase()}${t.slice(1)} rupiah`;
};

const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export const tgl = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${BLN[m - 1]} ${y}`;
};
export const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
/** Hari ini: tanggal asli untuk pengguna; tanggal tetap untuk mode demo (data contoh). */
export const TODAY = supabaseReady ? new Date().toLocaleDateString("sv-SE") : "2026-11-26";
export const BULAN_PANJANG = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const ymAdd = (ym: string, n: number) => {
  const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};
export const invPrefix = () => `INV/${TODAY.slice(0, 4)}/${TODAY.slice(5, 7)}/`;

export function incomeByMonth(deals: Deal[]) {
  const months = [-4, -3, -2, -1, 0].map((n) => ymAdd(TODAY.slice(0, 7), n));
  return months.map((m) => ({
    label: BLN[Number(m.slice(5)) - 1],
    value: deals.filter((d) => d.bayar === "Lunas" && d.paidDate?.startsWith(m)).reduce((a, d) => a + subtotal(d.items), 0),
  }));
}

/** Rate card otomatis: median views x tarif per 1.000 views x faktor engagement x faktor format. */
export function rateOtomatis(tarifPer1000: number) {
  const fmt: { platform: Platform; format: string; label: string; f: number }[] = [
    { platform: "instagram", format: "Reels", label: "Reels IG", f: 1 },
    { platform: "tiktok", format: "Video", label: "Video TikTok", f: 1 },
    { platform: "instagram", format: "Carousel", label: "Carousel IG", f: 0.7 },
    { platform: "youtube", format: "Shorts", label: "YouTube Shorts", f: 0.9 },
  ];
  return fmt.map((x) => {
    const ps = DS.posts.filter((p) => p.platform === x.platform && (p.format === x.format || (x.format === "Carousel" && p.format === "Carousel"))).map((p) => p.views).sort((a, b) => a - b);
    const ers = DS.posts.filter((p) => p.platform === x.platform).map(engagement);
    const median = ps.length ? ps[Math.floor(ps.length / 2)] : 0;
    const er = ers.reduce((a, b) => a + b, 0) / Math.max(1, ers.length);
    const fe = Math.min(1.5, Math.max(0.8, er / 0.06));
    const raw = (median / 1000) * tarifPer1000 * fe * x.f;
    return { label: x.label, median, er, harga: Math.max(150_000, Math.round(raw / 50_000) * 50_000) };
  });
}
