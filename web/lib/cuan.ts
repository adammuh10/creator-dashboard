import { DS } from "./dataset";
import { PROFILE } from "./demo";
import { isoRel, TODAY } from "./hari";
import { engagement } from "./data";
import type { Platform } from "./types";
import { keMataUang, mataUangAktif, namaTerbilang } from "./uang";

export type StatusKonten = "Deal" | "Draft" | "Revisi" | "Approved" | "Posted";
/** DP = uang muka sudah masuk, pelunasan belum. Untuk barter: Belum/Ditagih/Lunas = barang belum dikirim/dikirim/diterima. */
export type StatusBayar = "Belum" | "Ditagih" | "DP" | "Lunas" | "Telat";
/** bayar = fee uang (bawaan); barter = dibayar barang/produk, brand dapat promosi. */
export type JenisDeal = "bayar" | "barter";
/** Kapan brand bayar DP: di awal sebelum storyline, atau setelah storyline disetujui sebelum produksi. */
export type WaktuDP = "awal" | "storyline";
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
  jenis?: JenisDeal;
  /** barter: barang yang diterima dan perkiraan nilainya */
  barang?: string;
  nilaiBarang?: number;
  /** syarat DP (kosong = tanpa DP), persen DP (bawaan 50), dan tanggal DP masuk */
  dp?: WaktuDP;
  dpPersen?: number;
  dpDate?: string;
  /** DP yang benar-benar masuk (dicatat saat DP masuk, supaya tidak ikut berubah kalau SOW diubah sesudahnya) */
  dpJumlah?: number;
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
  /** rekening tujuan di invoice: 1, 2, atau 0 = keduanya (bawaan 1) */
  rekening?: 0 | 1 | 2;
  /** kerja sama ber-DP: invoice DP atau invoice pelunasan. Item tetap SOW lengkap; yang ditagih sebagian. */
  tahap?: "dp" | "pelunasan";
  /** invoice DP: persen dari nilai kerja sama yang ditagih */
  porsi?: number;
  /** invoice pelunasan: DP yang sudah dibayar, dikurangkan dari nilai kerja sama */
  dpDibayar?: number;
}
export interface Penagih {
  nama: string;
  hp: string;
  nik: string;
  npwp: string;
  bank: string;
  rek: string;
  atasNama: string;
  /** rekening kedua (opsional) */
  bank2?: string;
  rek2?: string;
  atasNama2?: string;
  kota: string;
  ttd: string | null;
  ig?: string;
  tiktok?: string;
}
/** Rekening yang terisi, untuk dipilih di invoice. */
export const rekeningPenagih = (p: Penagih) =>
  [
    { n: 1 as const, bank: p.bank, rek: p.rek, an: p.atasNama },
    { n: 2 as const, bank: p.bank2 ?? "", rek: p.rek2 ?? "", an: p.atasNama2 || p.atasNama },
  ].filter((r) => r.bank.trim() || r.rek.trim());

/** 081324424488 → 0813-2442-4488 */
export const fmtHp = (hp: string) => {
  const d = hp.replace(/\D/g, "").replace(/^62/, "0");
  return d.length >= 9 ? (d.match(/.{1,4}/g) ?? [d]).join("-") : hp;
};
const akun = (h?: string) => (h ? `@${h.trim().replace(/^@/, "")}` : "");
export const akunPenagih = (p: Penagih) => [akun(p.ig), akun(p.tiktok)].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(" · ");

export const PAJAK: Record<Pajak, { label: string; rate: number }> = {
  none: { label: "Tidak dipotong", rate: 0 },
  pph21: { label: "PPh 21 2,5%", rate: 0.025 },
  pph21x: { label: "PPh 21 3% (tanpa NPWP)", rate: 0.03 },
  pph23: { label: "PPh 23 2%", rate: 0.02 },
};

const bill = (name: string, address: string, pic: string, email: string): BillTo => ({ name, address, pic, email });

// Kerja sama contoh. Tanggal relatif ke hari ini (angka = selisih hari), jadi akun demo selalu segar.
const H = PROFILE.handle;
export const DEALS: Deal[] = [
  { id: "d1", brand: "Kreasi Studio", akun: H, items: [{ desc: "Reels IG", qty: 1, price: 1_200_000 }, { desc: "Mirroring TikTok", qty: 1, price: 300_000 }], postDate: isoRel(6), konten: "Draft", bayar: "Belum", billTo: bill("PT Kreasi Studio Digital", "Jl. Kemang Raya 12, Jakarta Selatan", "Rina", "rina@kreasistudio.id") },
  { id: "d2", brand: "Ringlite", akun: H, items: [{ desc: "Video TikTok", qty: 1, price: 1_000_000 }], postDate: isoRel(-6), konten: "Posted", bayar: "Telat", billTo: bill("CV Ringlite Kreasi", "Jl. Dago 88, Bandung", "Andi", "andi@ringlite.id") },
  { id: "d3", brand: "Kopi Kerja", akun: H, items: [{ desc: "Video TikTok", qty: 1, price: 800_000 }], postDate: isoRel(-14), konten: "Posted", bayar: "Lunas", paidDate: isoRel(-7), billTo: bill("PT Kopi Kerja Nusantara", "Jl. Panglima Polim 5, Jakarta", "Dita", "dita@kopikerja.id") },
  { id: "d4", brand: "Meja Kreator", akun: H, items: [{ desc: "Carousel IG", qty: 1, price: 700_000 }], postDate: isoRel(9), konten: "Deal", bayar: "Belum", billTo: bill("Meja Kreator", "Surabaya", "Yoga", "halo@mejakreator.id") },
  { id: "d5", brand: "Dompet Kita", akun: H, items: [{ desc: "Reels IG", qty: 2, price: 1_100_000 }, { desc: "IG Story", qty: 3, price: 150_000 }], postDate: isoRel(-23), konten: "Posted", bayar: "Lunas", paidDate: isoRel(-12), billTo: bill("PT Dompet Kita Finansial", "Jl. Sudirman 21, Jakarta", "Maya", "maya@dompetkita.id") },
  { id: "d6", brand: "Mic Jernih", akun: H, items: [{ desc: "Video TikTok", qty: 2, price: 900_000 }], postDate: isoRel(-39), konten: "Posted", bayar: "Lunas", paidDate: isoRel(-27), billTo: bill("PT Jernih Audio", "Bandung", "Fikri", "fikri@micjernih.id") },
  { id: "d7", brand: "Kreasi Studio", akun: H, items: [{ desc: "Reels IG", qty: 1, price: 1_100_000 }], postDate: isoRel(-65), konten: "Posted", bayar: "Lunas", paidDate: isoRel(-53), billTo: bill("PT Kreasi Studio Digital", "Jl. Kemang Raya 12, Jakarta Selatan", "Rina", "rina@kreasistudio.id") },
  { id: "d8", brand: "Kelas Konten", akun: H, items: [{ desc: "Video TikTok", qty: 1, price: 850_000 }, { desc: "Hak pakai 1 bulan", qty: 1, price: 250_000 }], postDate: isoRel(-79), konten: "Posted", bayar: "Lunas", paidDate: isoRel(-67), billTo: bill("Kelas Konten Indonesia", "Yogyakarta", "Hana", "hana@kelaskonten.id") },
  { id: "d9", brand: "Ransel Rekam", akun: H, items: [{ desc: "Reels IG", qty: 1, price: 950_000 }], postDate: isoRel(-103), konten: "Posted", bayar: "Lunas", paidDate: isoRel(-89), billTo: bill("PT Ransel Rekam Abadi", "Tangerang", "Rudi", "rudi@ranselrekam.id") },
  // DP setelah storyline disetujui: invoice DP sudah dikirim, tugas menunggu DP
  { id: "d10", brand: "GlowLab", akun: H, items: [{ desc: "Reels IG", qty: 1, price: 1_500_000 }, { desc: "IG Story (1 frame)", qty: 2, price: 150_000 }], postDate: isoRel(12), konten: "Deal", bayar: "Ditagih", dp: "storyline", dpPersen: 50, billTo: bill("PT Glow Lab Indonesia", "Jl. Senopati 40, Jakarta Selatan", "Sasa", "sasa@glowlab.id") },
  // barter: barang sedang dikirim brand
  { id: "d11", brand: "Serum Pagi", akun: H, jenis: "barter", barang: "2 botol serum + 1 toner", nilaiBarang: 450_000, items: [{ desc: "Video TikTok", qty: 1, price: 0 }], postDate: isoRel(10), konten: "Deal", bayar: "Ditagih", billTo: bill("Serum Pagi", "Bandung", "Nia", "halo@serumpagi.id") },
  // DP di awal sudah masuk, konten sedang diproduksi
  { id: "d12", brand: "Tas Ringkas", akun: H, items: [{ desc: "Video TikTok", qty: 1, price: 1_100_000 }], postDate: isoRel(8), konten: "Draft", bayar: "DP", dp: "awal", dpPersen: 30, dpDate: isoRel(-4), dpJumlah: 330_000, billTo: bill("PT Tas Ringkas Nusantara", "Jl. Pemuda 3, Semarang", "Bima", "bima@tasringkas.id") },
];

export const DEFAULT_PENAGIH: Penagih = {
  nama: PROFILE.full,
  ig: PROFILE.handle,
  tiktok: PROFILE.handle,
  hp: "0812 0000 7788",
  nik: "3174 0000 0000 0012",
  npwp: "3174 0000 0000 0012",
  bank: "BCA",
  rek: "123 000 7890",
  atasNama: PROFILE.full,
  kota: "Jakarta",
  ttd: null,
};

export const subtotal = (items: Item[]) => items.reduce((a, i) => a + i.qty * i.price, 0);

/** Invoice berisi SOW lengkap (invoice DP/pelunasan lama berisi satu baris ringkasan saja). */
export const sowLengkap = (inv: Pick<Invoice, "tahap" | "porsi" | "dpDibayar">) => !inv.tahap || (inv.tahap === "dp" ? inv.porsi !== undefined : inv.dpDibayar !== undefined);

/**
 * Hitung tagihan. Gross-up: harga dinaikkan supaya setelah dipotong tetap terima yang seharusnya.
 * Invoice DP menagih `porsi`% dari nilai kerja sama; invoice pelunasan menagih nilai kerja sama dikurangi DP.
 * full = nilai kerja sama di invoice, billed = yang ditagih di invoice ini, target = yang ingin diterima sebelum pajak.
 */
export function hitung(inv: Pick<Invoice, "items" | "pajak" | "grossUp" | "tahap" | "porsi" | "dpDibayar">) {
  const rate = PAJAK[inv.pajak].rate;
  const full0 = subtotal(inv.items);
  const sebagian = !!inv.tahap && sowLengkap(inv);
  const target = !sebagian ? full0 : inv.tahap === "dp" ? Math.round((full0 * (inv.porsi ?? 100)) / 100) : Math.max(0, full0 - (inv.dpDibayar ?? 0));
  const naik = (n: number) => Math.ceil(n / (1 - rate) / 1000) * 1000;
  let items = inv.items;
  let full = full0;
  let billed = target;
  if (inv.grossUp && rate > 0) {
    full = naik(full0);
    let acc = 0;
    items = inv.items.map((it, i) => {
      if (i === inv.items.length - 1) {
        const rest = full - acc;
        return { ...it, price: Math.round(rest / it.qty) };
      }
      const p = Math.ceil((it.price / (1 - rate)) / 1000) * 1000;
      acc += p * it.qty;
      return { ...it, price: p };
    });
    billed = sebagian ? naik(target) : full;
  }
  const potongan = Math.round(billed * rate);
  return { items, full, billed, target, sebagian, potongan, net: billed - potongan, rate };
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
  let t: string;
  if (mataUangAktif() === "IDR") t = `${terbilang(Math.round(n)) || "nol"} rupiah`;
  else {
    const v = keMataUang(n);
    const bulat = Math.floor(v);
    const sen = Math.round((v - bulat) * 100);
    t = `${terbilang(bulat) || "nol"} ${namaTerbilang()}${sen ? ` ${terbilang(sen)} sen` : ""}`;
  }
  t = t.replace(/\s+/g, " ");
  return `${t.charAt(0).toUpperCase()}${t.slice(1)}`;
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
export { TODAY };
export const BULAN_PANJANG = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const ymAdd = (ym: string, n: number) => {
  const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};
export const invPrefix = () => `INV/${TODAY.slice(0, 4)}/${TODAY.slice(5, 7)}/`;

export function incomeByMonth(deals: Deal[]) {
  const months = [-4, -3, -2, -1, 0].map((n) => ymAdd(TODAY.slice(0, 7), n));
  const arus = deals.flatMap(arusMasuk);
  return months.map((m) => ({
    label: BLN[Number(m.slice(5)) - 1],
    value: arus.filter((x) => x.tgl.startsWith(m)).reduce((a, x) => a + x.nilai, 0),
  }));
}

/* ---------- Barter dan DP ---------- */
export const isBarter = (d: Deal) => d.jenis === "barter";
/** Nilai kerja sama: fee uang, atau perkiraan nilai barang untuk barter. */
export const nilaiDeal = (d: Deal) => (isBarter(d) ? d.nilaiBarang ?? 0 : subtotal(d.items));
export const persenDP = (d: Deal) => d.dpPersen ?? 50;
export const dpNominal = (d: Deal) => (d.dp && !isBarter(d) ? Math.round((subtotal(d.items) * persenDP(d)) / 100) : 0);
/** DP sudah masuk (atau sudah lunas sekalian). */
export const dpMasuk = (d: Deal) => d.bayar === "DP" || d.bayar === "Lunas" || !!d.dpDate;
/** Uang yang masuk per tanggal: DP di tanggal DP, sisanya di tanggal lunas. Barter tidak menghasilkan uang. */
export function arusMasuk(d: Deal): { tgl: string; nilai: number }[] {
  if (isBarter(d)) return [];
  const dp = d.dp && d.dpDate ? d.dpJumlah ?? dpNominal(d) : 0;
  const out = dp ? [{ tgl: d.dpDate!, nilai: dp }] : [];
  if (d.bayar === "Lunas" && d.paidDate) out.push({ tgl: d.paidDate, nilai: subtotal(d.items) - dp });
  return out;
}
export const sudahMasuk = (d: Deal) => (d.bayar === "Lunas" && !isBarter(d) ? subtotal(d.items) : arusMasuk(d).reduce((a, x) => a + x.nilai, 0));
/** Uang yang masih harus dibayar brand. */
export const sisaBayar = (d: Deal) => (isBarter(d) || d.bayar === "Lunas" ? 0 : Math.max(0, subtotal(d.items) - sudahMasuk(d)));
/** Uang masuk di rentang tanggal (YYYY-MM-DD, inklusif). */
export const masukAntara = (deals: Deal[], a: string, b: string) =>
  deals.flatMap(arusMasuk).filter((x) => x.tgl >= a && x.tgl <= b).reduce((s, x) => s + x.nilai, 0);

/** Pilihan status bayar sesuai jenis kerja sama. `k` = kunci pilihan, `pendek` = label sempit untuk HP. */
export interface OpsiBayar { k: string; l: string; pendek: string; c: string }
const W_ABU = "#8b8d98", W_BIRU = "#3e7bfa", W_UNGU = "#8e4ec6", W_HIJAU = "#30a46c", W_MERAH = "#e5484d", W_ORANYE = "#f76b15";
export function opsiBayar(d: Deal): OpsiBayar[] {
  if (isBarter(d))
    return [
      { k: "belum", l: "Barang belum dikirim", pendek: "Belum dikirim", c: W_ABU },
      { k: "kirim", l: "Barang dikirim brand", pendek: "Dikirim", c: W_BIRU },
      { k: "terima", l: "Barang diterima", pendek: "Diterima", c: W_HIJAU },
    ];
  const p = persenDP(d);
  return [
    { k: "belum", l: "Belum ditagih", pendek: "Belum tagih", c: W_ABU },
    ...(d.dp
      ? [
          { k: "dp-tagih", l: `DP ${p}% ditagih`, pendek: "DP ditagih", c: W_ORANYE },
          { k: "dp", l: `DP ${p}% masuk`, pendek: "DP masuk", c: W_UNGU },
          { k: "tagih", l: "Pelunasan ditagih", pendek: "Sisa ditagih", c: W_BIRU },
        ]
      : [{ k: "tagih", l: "Sudah ditagih", pendek: "Ditagih", c: W_BIRU }]),
    { k: "lunas", l: "Lunas", pendek: "Lunas", c: W_HIJAU },
    { k: "telat", l: "Telat bayar", pendek: "Telat", c: W_MERAH },
  ];
}
export function kunciBayar(d: Deal): string {
  if (isBarter(d)) return d.bayar === "Lunas" ? "terima" : d.bayar === "Belum" ? "belum" : "kirim";
  if (d.bayar === "Belum") return "belum";
  if (d.bayar === "DP") return d.dp ? "dp" : "tagih";
  if (d.bayar === "Ditagih") return d.dp && !d.dpDate ? "dp-tagih" : "tagih";
  return d.bayar === "Lunas" ? "lunas" : "telat";
}
export const statusBayarOf = (d: Deal): OpsiBayar => {
  const o = opsiBayar(d);
  return o.find((x) => x.k === kunciBayar(d)) ?? o[0];
};
/** Terapkan pilihan status bayar; tanggal DP/lunas diisi hari ini kalau belum ada. */
export function pilihBayar(d: Deal, k: string, hari = TODAY): Deal {
  if (isBarter(d)) return k === "terima" ? { ...d, bayar: "Lunas", paidDate: d.paidDate ?? hari } : { ...d, bayar: k === "kirim" ? "Ditagih" : "Belum", paidDate: undefined };
  // DP masuk dicatat nominalnya saat itu juga
  const dpBaru = (x: Deal): Deal => (x.dpDate ? x : { ...x, dpDate: hari, dpJumlah: dpNominal(x) });
  if (k === "belum") return { ...d, bayar: "Belum", paidDate: undefined, dpDate: undefined, dpJumlah: undefined };
  if (k === "dp-tagih") return { ...d, bayar: "Ditagih", paidDate: undefined, dpDate: undefined, dpJumlah: undefined };
  if (k === "dp") return dpBaru({ ...d, bayar: "DP", paidDate: undefined });
  if (k === "tagih") return d.dp ? dpBaru({ ...d, bayar: "Ditagih", paidDate: undefined }) : { ...d, bayar: "Ditagih", paidDate: undefined, dpDate: undefined, dpJumlah: undefined };
  if (k === "lunas") return { ...d, bayar: "Lunas", paidDate: d.paidDate ?? hari };
  if (k === "telat") return { ...d, bayar: "Telat", paidDate: undefined };
  return d;
}
/** Bersihkan isian yang tidak berlaku setelah jenis/syarat kerja sama diubah. */
export function rapikanDeal(d: Deal): Deal {
  if (isBarter(d))
    return { ...d, jenis: "barter", dp: undefined, dpPersen: undefined, dpDate: undefined, items: d.items.map((i) => ({ ...i, price: 0 })), bayar: d.bayar === "DP" || d.bayar === "Telat" ? "Ditagih" : d.bayar };
  const x: Deal = { ...d, jenis: undefined, barang: undefined, nilaiBarang: undefined };
  if (!x.dp) return { ...x, dpPersen: undefined, dpDate: undefined, dpJumlah: undefined, bayar: x.bayar === "DP" ? "Ditagih" : x.bayar };
  return { ...x, dpPersen: Math.min(99, Math.max(1, Math.round(x.dpPersen ?? 50))) };
}
/**
 * SOW dan fee mengikuti invoice: yang diubah di invoice jadi isi kerja sama. Sumbernya invoice pelunasan/biasa
 * kalau ada, kalau belum invoice DP. Hasil null berarti sudah sama semua.
 */
export function selaraskanSow(deals: Deal[], invs: Invoice[]): Deal[] | null {
  let ubah = false;
  const out = deals.map((d) => {
    if (isBarter(d)) return d;
    const punya = invs.filter((v) => v.dealId === d.id && sowLengkap(v) && v.items.length);
    const src = punya.find((v) => v.tahap !== "dp") ?? punya[0];
    if (!src || JSON.stringify(src.items) === JSON.stringify(d.items)) return d;
    ubah = true;
    return { ...d, items: src.items };
  });
  return ubah ? out : null;
}

/** Rate card otomatis: median views x tarif per 1.000 views x faktor engagement x faktor format. */
export function rateOtomatis(tarifPer1000: number) {
  const fmt: { platform: Platform; format: string; label: string; f: number }[] = [
    { platform: "instagram", format: "Reels", label: "Reels IG", f: 1 },
    { platform: "tiktok", format: "Video", label: "Video TikTok", f: 1 },
    { platform: "instagram", format: "Carousel", label: "Carousel IG", f: 0.7 },
    { platform: "youtube", format: "Shorts", label: "YouTube Shorts", f: 0.9 },
  ];
  return fmt.filter((x) => DS.platforms.includes(x.platform)).map((x) => {
    const ps = DS.posts.filter((p) => p.platform === x.platform && (p.format === x.format || (x.format === "Carousel" && p.format === "Carousel"))).map((p) => p.views).sort((a, b) => a - b);
    const ers = DS.posts.filter((p) => p.platform === x.platform).map(engagement);
    const median = ps.length ? ps[Math.floor(ps.length / 2)] : 0;
    const er = ers.reduce((a, b) => a + b, 0) / Math.max(1, ers.length);
    const fe = Math.min(1.5, Math.max(0.8, er / 0.06));
    const raw = (median / 1000) * tarifPer1000 * fe * x.f;
    return { label: x.label, median, er, harga: Math.max(150_000, Math.round(raw / 50_000) * 50_000) };
  });
}

const noInv = (hari: number, n: number) => { const d = isoRel(hari); return `INV/${d.slice(0, 4)}/${d.slice(5, 7)}/00${n}`; };
/** Invoice contoh untuk akun demo. */
export const INVOICES: Invoice[] = [
  { id: "v1", no: noInv(-5, 3), dealId: "d2", date: isoRel(-5), dueDays: 3, items: DEALS[1].items, billTo: DEALS[1].billTo, pajak: "pph21", grossUp: false, view: "rinci", status: "Telat" },
  { id: "v2", no: noInv(-13, 2), dealId: "d3", date: isoRel(-13), dueDays: 7, items: DEALS[2].items, billTo: DEALS[2].billTo, pajak: "none", grossUp: false, view: "ringkas", status: "Lunas", paidDate: isoRel(-7) },
  { id: "v3", no: noInv(-22, 1), dealId: "d5", date: isoRel(-22), dueDays: 14, items: DEALS[4].items, billTo: DEALS[4].billTo, pajak: "pph21", grossUp: true, view: "rinci", status: "Lunas", paidDate: isoRel(-12) },
  { id: "v4", no: noInv(-1, 5), dealId: "d10", date: isoRel(-1), dueDays: 7, items: DEALS[9].items, billTo: DEALS[9].billTo, pajak: "none", grossUp: false, view: "rinci", status: "Terkirim", tahap: "dp", porsi: 50 },
  { id: "v5", no: noInv(-6, 4), dealId: "d12", date: isoRel(-6), dueDays: 7, items: DEALS[11].items, billTo: DEALS[11].billTo, pajak: "none", grossUp: false, view: "rinci", status: "Lunas", paidDate: isoRel(-4), tahap: "dp", porsi: 30 },
];
