import { TODAY, isoRel } from "./hari";

/** Momen konten di Indonesia: hari besar, tanggal kembar belanja, dan musim konten.
 *  Tanggal hari raya berbasis bulan (Imlek, Ramadan, Idulfitri, Iduladha) adalah perkiraan.
 *  Setiap momen punya sudut umum (cocok untuk kreator apa saja) dan sudut khusus per jenis niche.
 *  Sudut khusus hanya ditulis kalau momennya memang nyambung dengan niche itu: tidak ada momen yang dipaksa. */
export type JenisMomen = "Hari besar" | "Belanja" | "Musiman" | "Gajian";
export type KategoriNiche = "kreator" | "beauty" | "kuliner" | "fashion" | "keuangan" | "tekno" | "parenting" | "travel" | "edukasi" | "kesehatan" | "hiburan";
export interface Momen {
  tgl: string; // YYYY-MM-DD
  nama: string;
  jenis: JenisMomen;
  umum: string[]; // sudut untuk kreator apa saja
  niche: Partial<Record<KategoriNiche, string[]>>; // sudut khusus, hanya kalau nyambung
  kira?: boolean; // tanggal perkiraan
}

/** Jenis niche dikenali dari nama niche dan kata kuncinya. */
export const KATEGORI: Record<KategoriNiche, { label: string; re: RegExp }> = {
  kreator: { label: "kreator & brand deal", re: /kreator|creator|konten|endorse|rate card|brand|influencer|ugc|affiliate|afiliasi/i },
  beauty: { label: "beauty", re: /beauty|skincare|make ?up|kecantikan|kosmetik|rambut|hair|parfum|nail/i },
  kuliner: { label: "kuliner", re: /makan|kuliner|resep|masak|food|kopi|jajan|minuman|kafe|cafe|dessert|kue/i },
  fashion: { label: "fashion", re: /fashion|outfit|ootd|hijab|baju|style|sneakers|tas|thrift/i },
  keuangan: { label: "keuangan & bisnis", re: /uang|keuangan|finansial|finance|investasi|saham|nabung|cuan|bisnis|jualan|umkm|usaha|crypto/i },
  tekno: { label: "teknologi", re: /gadget|\bhp\b|smartphone|teknologi|tech|laptop|aplikasi|\bai\b|software|gaming|game/i },
  parenting: { label: "parenting", re: /parenting|\banak\b|bayi|keluarga|mom|ibu muda|balita/i },
  travel: { label: "travel", re: /travel|wisata|jalan-jalan|liburan|hotel|staycation|backpack/i },
  edukasi: { label: "edukasi & karier", re: /belajar|edukasi|kuliah|sekolah|bahasa|karier|karir|kerja|produktif|study/i },
  kesehatan: { label: "kesehatan & olahraga", re: /olahraga|fitness|diet|sehat|gym|lari|yoga|nutrisi|mental/i },
  hiburan: { label: "hiburan", re: /komedi|lucu|film|musik|drama|kpop|anime|review film|hiburan/i },
};
export const kategoriDari = (teks: string): KategoriNiche[] => (Object.keys(KATEGORI) as KategoriNiche[]).filter((k) => KATEGORI[k].re.test(teks));

type Def = { nama: string; jenis: JenisMomen; umum: string[]; niche: Momen["niche"] };
const TETAP: [string, Def][] = [
  ["01-01", { nama: "Tahun Baru", jenis: "Hari besar", umum: ["Resolusi tahun ini versiku", "Hal yang mau aku tinggalkan tahun ini"], niche: {
    kreator: ["Target followers & cuan setahun ke depan", "Rate card baru untuk tahun baru"],
    keuangan: ["Target nabung setahun: cara pecahnya per bulan", "Cek ulang keuangan di awal tahun"],
    kesehatan: ["Resolusi olahraga yang realistis", "Program 30 hari pertama di tahun baru"],
    edukasi: ["Skill yang paling dicari tahun ini", "Rencana belajar 12 bulan"],
  } }],
  ["02-14", { nama: "Valentine", jenis: "Musiman", umum: ["Kado Valentine buat diri sendiri", "Valentine versi jomblo vs pacaran"], niche: {
    beauty: ["Makeup kencan Valentine 5 menit", "Parfum yang cocok buat kencan"],
    kuliner: ["Dessert Valentine bikin sendiri", "Tempat makan romantis di bawah 100 ribu"],
    fashion: ["Outfit kencan Valentine 3 gaya", "Warna merah tanpa terlihat berlebihan"],
    hiburan: ["Film romantis buat malam Valentine"],
  } }],
  ["03-08", { nama: "Hari Perempuan Internasional", jenis: "Hari besar", umum: ["Perempuan yang paling menginspirasiku", "Hal yang ingin aku bilang ke diriku 5 tahun lalu"], niche: {
    kreator: ["Cerita jadi kreator perempuan", "Kreator perempuan yang patut diikuti"],
    keuangan: ["Perempuan dan kemandirian finansial", "Bisnis kecil yang dibangun perempuan"],
    kesehatan: ["Kesehatan perempuan yang jarang dibahas"],
  } }],
  ["04-21", { nama: "Hari Kartini", jenis: "Hari besar", umum: ["Kartini masa kini di sekitarku", "Habis gelap terbitlah terang: versi ceritaku"], niche: {
    fashion: ["Kebaya modern buat sehari-hari", "Mix and match kain nusantara"],
    beauty: ["Makeup natural ala Kartini masa kini"],
    edukasi: ["Perempuan dan pendidikan: ceritaku"],
    kreator: ["Perempuan di balik layar konten"],
  } }],
  ["05-01", { nama: "Hari Buruh", jenis: "Hari besar", umum: ["Jam kerja nyata pekerjaanku", "Hak pekerja yang sering tidak diketahui"], niche: {
    kreator: ["Kerja jadi kreator itu kerja beneran", "Jam kerja kreator full-time"],
    edukasi: ["Cara minta naik gaji", "Tanda kantor yang tidak sehat"],
    keuangan: ["Atur gaji UMR biar tetap nabung"],
  } }],
  ["05-02", { nama: "Hari Pendidikan Nasional", jenis: "Hari besar", umum: ["Guru yang paling berpengaruh di hidupku", "Pelajaran sekolah yang ternyata kepakai"], niche: {
    edukasi: ["Cara belajar yang benar menurut riset", "Sumber belajar gratis terbaik"],
    kreator: ["Belajar ngonten dari nol", "Kursus gratis buat kreator pemula"],
    parenting: ["Cara menemani anak belajar di rumah"],
    tekno: ["Aplikasi belajar yang beneran berguna"],
  } }],
  ["08-17", { nama: "HUT RI", jenis: "Hari besar", umum: ["Lomba 17-an paling seru di tempatku", "Merdeka versiku"], niche: {
    kuliner: ["Jajanan khas Indonesia yang mulai langka", "Menu merah putih buat lomba"],
    fashion: ["Outfit merah putih tanpa klise", "Brand fashion lokal favorit"],
    kreator: ["Brand lokal yang pernah kerja sama denganku"],
    travel: ["Tempat wisata sejarah yang wajib dikunjungi"],
    keuangan: ["UMKM lokal yang patut didukung"],
  } }],
  ["10-28", { nama: "Sumpah Pemuda", jenis: "Hari besar", umum: ["Anak muda yang bikin aku bangga", "Bahasa daerah yang aku bisa"], niche: {
    edukasi: ["Skill anak muda yang paling dicari", "Belajar bahasa daerah dalam 30 detik"],
    kreator: ["Kreator muda yang patut diikuti"],
    keuangan: ["Investasi pertama di umur 20-an"],
  } }],
  ["11-10", { nama: "Hari Pahlawan", jenis: "Hari besar", umum: ["Pahlawan di hidupku yang tidak dikenal orang", "Pahlawan yang jarang dibahas"], niche: {
    kreator: ["Pahlawan di balik kontenmu (editor, teman, keluarga)"],
    parenting: ["Orang tua sebagai pahlawan pertama"],
    kesehatan: ["Tenaga kesehatan di sekitar kita"],
  } }],
  ["11-25", { nama: "Hari Guru", jenis: "Hari besar", umum: ["Guru yang bikin aku berubah", "Pesan buat guruku dulu"], niche: {
    edukasi: ["Cara guru favoritku mengajar", "Metode belajar dari guru terbaik"],
    kreator: ["Kreator yang jadi 'guru' buatku"],
    parenting: ["Kerja sama orang tua dan guru"],
  } }],
  ["12-01", { nama: "Musim rekap akhir tahun", jenis: "Musiman", umum: ["Rekap tahun ini dalam 30 detik", "Momen terbaik dan terburuk tahun ini"], niche: {
    kreator: ["Rekap konten terbaik tahun ini", "Angka-angka akunku setahun"],
    keuangan: ["Rekap pengeluaran setahun", "Investasi yang untung dan rugi tahun ini"],
    beauty: ["Produk favorit tahun ini", "Produk yang tidak akan aku beli lagi"],
    kuliner: ["Makanan terenak yang aku coba tahun ini"],
    travel: ["Tempat terbaik yang aku kunjungi tahun ini"],
    tekno: ["Gadget terbaik tahun ini"],
  } }],
  ["12-22", { nama: "Hari Ibu", jenis: "Hari besar", umum: ["Reaksi ibu lihat kontenku", "Hal kecil dari ibu yang baru aku sadari"], niche: {
    kuliner: ["Masakan ibu yang paling aku rindukan", "Resep andalan ibu"],
    parenting: ["Jadi ibu: ekspektasi vs kenyataan", "Me time buat ibu"],
    beauty: ["Skincare simpel buat ibu"],
    kreator: ["Ibu di balik layar kontenku"],
  } }],
  ["12-25", { nama: "Natal", jenis: "Hari besar", umum: ["Tradisi Natal di keluargaku", "Liburan akhir tahun ngapain aja"], niche: {
    kuliner: ["Kue Natal gampang buat pemula", "Menu makan malam Natal"],
    fashion: ["Outfit Natal yang tidak norak"],
    travel: ["Tempat liburan akhir tahun yang tidak ramai"],
    keuangan: ["Atur budget kado akhir tahun"],
  } }],
  ["12-31", { nama: "Malam Tahun Baru", jenis: "Musiman", umum: ["Rencana malam tahun baru", "Recap tahun ini dalam 30 detik"], niche: {
    kreator: ["Rencana konten tahun depan"],
    beauty: ["Makeup glam malam tahun baru"],
    fashion: ["Outfit malam tahun baru"],
    kuliner: ["Menu bakar-bakaran malam tahun baru"],
  } }],
];
const BELANJA: Def = { nama: "Promo", jenis: "Belanja", umum: ["Wishlist promo tanggal kembar", "Barang yang ternyata tidak perlu dibeli saat promo"], niche: {
  beauty: ["Racun skincare di bawah 100 ribu", "Stok produk favorit saat promo"],
  fashion: ["Haul fashion tanggal kembar", "Cara tidak kalap belanja baju saat promo"],
  tekno: ["Gadget yang worth it dibeli saat promo"],
  keuangan: ["Cara belanja promo tanpa jebol", "Promo vs harga asli: hitungannya"],
  kreator: ["Cara dapat brand deal di musim promo", "Konten afiliasi tanggal kembar"],
  parenting: ["Kebutuhan anak yang paling hemat dibeli saat promo"],
  kuliner: ["Promo makanan yang beneran untung"],
} };
const GAJIAN: Def = { nama: "Gajian", jenis: "Gajian", umum: ["Self reward setelah gajian", "Pengeluaran pertama setelah gajian"], niche: {
  keuangan: ["Atur gaji dengan cara 50/30/20", "Gaji habis sebelum akhir bulan? Cek ini"],
  kreator: ["Budget bulanan kreator", "Belanja gear setelah gajian: worth it?"],
  kuliner: ["Makan enak setelah gajian di bawah 50 ribu"],
  fashion: ["Satu barang fashion yang worth it setelah gajian"],
  beauty: ["Skincare yang aku beli setiap gajian"],
} };
const BERBASIS_BULAN: [string, Def][] = [];
const lunar = (tgl: string[], d: Def) => tgl.forEach((t) => BERBASIS_BULAN.push([t, d]));
lunar(["2026-02-17", "2027-02-06", "2028-01-26"], { nama: "Imlek", jenis: "Hari besar", umum: ["Tradisi Imlek yang aku tahu", "Arti angpao dan warna merah"], niche: {
  kuliner: ["Kue keranjang: cara makan yang enak", "Kuliner Imlek di kotaku"],
  fashion: ["Outfit merah buat Imlek", "Cheongsam modern buat sehari-hari"],
  keuangan: ["Angpao: tabung atau pakai?", "Shio dan keuangan: mitos vs fakta"],
  beauty: ["Makeup merah buat Imlek"],
  travel: ["Tempat merayakan Imlek di Indonesia"],
} });
lunar(["2026-02-18", "2027-02-08", "2028-01-28"], { nama: "Awal Ramadan", jenis: "Hari besar", umum: ["Rutinitas hari pertama puasa", "Target Ramadan tahun ini"], niche: {
  kuliner: ["Menu sahur 10 menit", "Takjil bikin sendiri", "Ide menu buka puasa seminggu"],
  kreator: ["Rutinitas ngonten selama puasa", "Ide konten 30 hari Ramadan"],
  kesehatan: ["Olahraga yang aman saat puasa", "Biar tidak lemas saat puasa"],
  beauty: ["Skincare saat puasa biar tidak kusam"],
  fashion: ["Outfit bukber"],
  keuangan: ["Atur pengeluaran Ramadan", "Jualan takjil: modal dan untungnya"],
  parenting: ["Ajak anak belajar puasa"],
} });
lunar(["2026-03-20", "2027-03-10", "2028-02-26"], { nama: "Idulfitri", jenis: "Hari besar", umum: ["Persiapan Lebaran H-7", "Pertanyaan Lebaran paling bikin kesal"], niche: {
  fashion: ["Outfit Lebaran 3 gaya", "Baju Lebaran tanpa beli baru"],
  kuliner: ["Kue Lebaran gampang", "Opor dan ketupat versi praktis"],
  keuangan: ["THR: cara bagi yang benar", "Budget mudik"],
  kreator: ["THR kreator: atur cuan", "Konten Lebaran buat brand"],
  beauty: ["Makeup Lebaran tahan seharian"],
  travel: ["Tips mudik biar tidak capek"],
  parenting: ["Mudik bareng anak kecil"],
} });
lunar(["2026-05-27", "2027-05-17", "2028-05-05"], { nama: "Iduladha", jenis: "Hari besar", umum: ["Tradisi Iduladha di tempatku", "Makna kurban buatku"], niche: {
  kuliner: ["Olahan daging kurban selain sate", "Cara simpan daging kurban"],
  keuangan: ["Nabung buat kurban dari sekarang"],
  kesehatan: ["Makan daging tanpa bikin kolesterol naik"],
} });

/** Momen dalam `hari` ke depan (termasuk hari ini), urut tanggal. */
export function momenMendatang(hari = 75): Momen[] {
  const akhir = isoRel(hari);
  const y = Number(TODAY.slice(0, 4));
  const out: Momen[] = [];
  for (const th of [y, y + 1]) {
    for (const [md, d] of TETAP) out.push({ tgl: `${th}-${md}`, ...d });
    for (let m = 1; m <= 12; m++) {
      const mm = String(m).padStart(2, "0");
      out.push({ tgl: `${th}-${mm}-${mm}`, ...BELANJA, nama: m === 12 ? "Harbolnas 12.12" : `Promo ${m}.${m}` });
      out.push({ tgl: `${th}-${mm}-25`, ...GAJIAN });
    }
  }
  for (const [tgl, d] of BERBASIS_BULAN) out.push({ tgl, ...d, kira: true });
  return out.filter((m) => m.tgl >= TODAY && m.tgl <= akhir).sort((a, b) => a.tgl.localeCompare(b.tgl) || a.nama.localeCompare(b.nama));
}

/** Sudut khusus niche untuk momen ini (kosong = momennya tidak nyambung dengan niche itu). */
export const sudutNiche = (m: Momen, kat: KategoriNiche[]) => kat.flatMap((k) => (m.niche[k] ?? []).map((s) => ({ s, k })));

export const sisaHari = (iso: string) => Math.round((Date.parse(iso) - Date.parse(TODAY)) / 86400000);
