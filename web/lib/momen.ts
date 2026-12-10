import { TODAY, isoRel } from "./hari";

/** Momen konten di Indonesia: hari besar, tanggal kembar belanja, dan musim konten.
 *  Tanggal hari raya berbasis bulan (Imlek, Ramadan, Idulfitri, Iduladha) adalah perkiraan. */
export type JenisMomen = "Hari besar" | "Belanja" | "Musiman" | "Gajian";
export interface Momen {
  tgl: string; // YYYY-MM-DD
  nama: string;
  jenis: JenisMomen;
  sudut: string[]; // sudut konten yang cocok untuk kreator
  kira?: boolean; // tanggal perkiraan
}

const TETAP: [string, string, JenisMomen, string[]][] = [
  ["01-01", "Tahun Baru", "Hari besar", ["Resolusi konten tahun ini", "Target followers & cuan setahun ke depan"]],
  ["02-14", "Valentine", "Musiman", ["Kado buat diri sendiri versi kreator", "Brand yang cocok buat konten Valentine"]],
  ["03-08", "Hari Perempuan Internasional", "Hari besar", ["Kreator perempuan yang menginspirasimu", "Cerita jadi kreator perempuan"]],
  ["04-21", "Hari Kartini", "Hari besar", ["Perempuan di balik layar konten", "Kartini masa kini: kreator mandiri"]],
  ["05-01", "Hari Buruh", "Hari besar", ["Kerja jadi kreator itu kerja beneran", "Jam kerja kreator full-time"]],
  ["05-02", "Hari Pendidikan Nasional", "Hari besar", ["Belajar ngonten dari nol", "Kursus gratis buat kreator pemula"]],
  ["08-17", "HUT RI", "Hari besar", ["Konten merah putih tanpa klise", "Brand lokal favoritmu"]],
  ["10-28", "Sumpah Pemuda", "Hari besar", ["Anak muda dan kerja kreatif", "Kreator muda yang patut diikuti"]],
  ["11-10", "Hari Pahlawan", "Hari besar", ["Pahlawan di balik kontenmu (editor, teman, keluarga)"]],
  ["11-25", "Hari Guru", "Hari besar", ["Guru yang bikin kamu berani ngonten", "Ilmu kreator yang paling berguna"]],
  ["12-01", "Musim rekap akhir tahun", "Musiman", ["Rekap konten terbaik tahun ini", "Angka-angka akunku setahun"]],
  ["12-22", "Hari Ibu", "Hari besar", ["Reaksi ibu lihat kontenku", "Ibu di balik layar"]],
  ["12-25", "Natal", "Hari besar", ["Konten liburan akhir tahun", "Kado natal di bawah 100 ribu"]],
  ["12-31", "Malam Tahun Baru", "Musiman", ["Recap tahun ini dalam 30 detik", "Rencana konten tahun depan"]],
];
const BULANAN: [string, string[]][] = [
  ["Belanja", ["Wishlist promo tanggal kembar", "Racun belanja di bawah 100 ribu", "Cara dapat brand deal di musim promo"]],
];
const BERBASIS_BULAN: [string, string, string[]][] = [
  ["2026-02-17", "Imlek", ["Konten Imlek & angpao"]],
  ["2026-02-18", "Awal Ramadan", ["Rutinitas ngonten selama puasa", "Ide konten 30 hari Ramadan"]],
  ["2026-03-20", "Idulfitri", ["Outfit & persiapan Lebaran", "THR kreator: atur cuan"]],
  ["2026-05-27", "Iduladha", ["Konten Iduladha yang hangat"]],
  ["2027-02-06", "Imlek", ["Konten Imlek & angpao"]],
  ["2027-02-08", "Awal Ramadan", ["Rutinitas ngonten selama puasa", "Ide konten 30 hari Ramadan"]],
  ["2027-03-10", "Idulfitri", ["Outfit & persiapan Lebaran", "THR kreator: atur cuan"]],
  ["2027-05-17", "Iduladha", ["Konten Iduladha yang hangat"]],
  ["2028-01-26", "Imlek", ["Konten Imlek & angpao"]],
  ["2028-01-28", "Awal Ramadan", ["Rutinitas ngonten selama puasa", "Ide konten 30 hari Ramadan"]],
  ["2028-02-26", "Idulfitri", ["Outfit & persiapan Lebaran", "THR kreator: atur cuan"]],
  ["2028-05-05", "Iduladha", ["Konten Iduladha yang hangat"]],
];

/** Momen dalam `hari` ke depan (termasuk hari ini), urut tanggal. */
export function momenMendatang(hari = 75): Momen[] {
  const akhir = isoRel(hari);
  const y = Number(TODAY.slice(0, 4));
  const out: Momen[] = [];
  for (const th of [y, y + 1]) {
    for (const [md, nama, jenis, sudut] of TETAP) out.push({ tgl: `${th}-${md}`, nama, jenis, sudut });
    for (let m = 1; m <= 12; m++) {
      const mm = String(m).padStart(2, "0");
      out.push({ tgl: `${th}-${mm}-${mm}`, nama: m === 12 ? "Harbolnas 12.12" : `Promo ${m}.${m}`, jenis: "Belanja", sudut: BULANAN[0][1] });
      out.push({ tgl: `${th}-${mm}-25`, nama: "Gajian", jenis: "Gajian", sudut: ["Budget bulanan kreator", "Belanja gear setelah gajian: worth it?"] });
    }
  }
  for (const [tgl, nama, sudut] of BERBASIS_BULAN) out.push({ tgl, nama, jenis: "Hari besar", sudut, kira: true });
  return out.filter((m) => m.tgl >= TODAY && m.tgl <= akhir).sort((a, b) => a.tgl.localeCompare(b.tgl) || a.nama.localeCompare(b.nama));
}

export const sisaHari = (iso: string) => Math.round((Date.parse(iso) - Date.parse(TODAY)) / 86400000);
