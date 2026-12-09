// Pencocokan label negara/kota di data ke peta (world-atlas, kode ISO numerik).

/** [kode numerik ISO, kode 2 huruf, nama Indonesia, alias lain…] */
const NEGARA: [string, string, string, ...string[]][] = [
  ["360", "ID", "Indonesia"], ["458", "MY", "Malaysia"], ["702", "SG", "Singapura", "Singapore"], ["704", "VN", "Vietnam", "Viet Nam"],
  ["158", "TW", "Taiwan"], ["840", "US", "Amerika Serikat", "United States", "USA", "Amerika"], ["608", "PH", "Filipina", "Philippines"],
  ["764", "TH", "Thailand"], ["392", "JP", "Jepang", "Japan"], ["410", "KR", "Korea Selatan", "South Korea", "Korea"],
  ["682", "SA", "Arab Saudi", "Saudi Arabia"], ["784", "AE", "Uni Emirat Arab", "United Arab Emirates", "UAE"], ["036", "AU", "Australia"],
  ["826", "GB", "Inggris", "United Kingdom", "UK", "Britania Raya"], ["344", "HK", "Hong Kong"], ["356", "IN", "India"],
  ["096", "BN", "Brunei", "Brunei Darussalam"], ["626", "TL", "Timor Leste", "Timor-Leste", "East Timor"], ["528", "NL", "Belanda", "Netherlands"],
  ["276", "DE", "Jerman", "Germany"], ["156", "CN", "Tiongkok", "China", "Cina"], ["124", "CA", "Kanada", "Canada"], ["250", "FR", "Prancis", "France", "Perancis"],
  ["634", "QA", "Qatar"], ["818", "EG", "Mesir", "Egypt"], ["792", "TR", "Turki", "Turkey", "Türkiye"], ["586", "PK", "Pakistan"],
  ["050", "BD", "Bangladesh"], ["104", "MM", "Myanmar"], ["116", "KH", "Kamboja", "Cambodia"], ["446", "MO", "Makau", "Macau", "Macao"],
  ["554", "NZ", "Selandia Baru", "New Zealand"], ["418", "LA", "Laos"], ["380", "IT", "Italia", "Italy"], ["724", "ES", "Spanyol", "Spain"],
  ["076", "BR", "Brasil", "Brazil"], ["484", "MX", "Meksiko", "Mexico"], ["643", "RU", "Rusia", "Russia"], ["566", "NG", "Nigeria"],
  ["710", "ZA", "Afrika Selatan", "South Africa"], ["414", "KW", "Kuwait"], ["512", "OM", "Oman"], ["048", "BH", "Bahrain"],
  ["400", "JO", "Yordania", "Jordan"], ["368", "IQ", "Irak", "Iraq"], ["364", "IR", "Iran"], ["504", "MA", "Maroko", "Morocco"],
  ["524", "NP", "Nepal"], ["144", "LK", "Sri Lanka"], ["598", "PG", "Papua Nugini", "Papua New Guinea"], ["756", "CH", "Swiss", "Switzerland"],
  ["056", "BE", "Belgia", "Belgium"], ["752", "SE", "Swedia", "Sweden"], ["578", "NO", "Norwegia", "Norway"], ["616", "PL", "Polandia", "Poland"],
  ["372", "IE", "Irlandia", "Ireland"], ["620", "PT", "Portugal"], ["032", "AR", "Argentina"], ["170", "CO", "Kolombia", "Colombia"],
  ["152", "CL", "Chili", "Chile"], ["604", "PE", "Peru"], ["804", "UA", "Ukraina", "Ukraine"], ["398", "KZ", "Kazakhstan"],
];

/** Negara kecil yang tidak tergambar di peta 1:110 juta: tampil sebagai titik. [lon, lat] */
export const TITIK_NEGARA: Record<string, [number, number]> = {
  "702": [103.82, 1.35], "344": [114.17, 22.32], "446": [113.54, 22.19], "048": [50.56, 26.07], "096": [114.73, 4.54],
};

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

const IDX = new Map<string, string>();
for (const [num, a2, ...names] of NEGARA) {
  IDX.set(norm(a2), num);
  for (const n of names) IDX.set(norm(n), num);
}

/** Label negara → kode ISO numerik. `atlas` = nama Inggris dari peta, untuk negara di luar daftar. */
export function kodeNegara(label: string, atlas?: Map<string, string>): string | null {
  const k = norm(label);
  return IDX.get(k) ?? atlas?.get(k) ?? null;
}

export const ASIA_TENGGARA = new Set(["360", "458", "702", "704", "608", "764", "096", "626", "104", "116", "418"]);

/** Kota → [lon, lat]. Kota besar Indonesia + sekitar. */
const KOTA: [string, number, number][] = [
  ["Jakarta", 106.85, -6.21], ["Surabaya", 112.75, -7.26], ["Bandung", 107.62, -6.92], ["Bekasi", 106.98, -6.24], ["Medan", 98.67, 3.6],
  ["Tangerang Selatan", 106.72, -6.29], ["Tangerang", 106.63, -6.18], ["Depok", 106.79, -6.4], ["Semarang", 110.42, -6.97],
  ["Palembang", 104.78, -2.98], ["Makassar", 119.43, -5.15], ["Bogor", 106.81, -6.6], ["Batam", 104.03, 1.05], ["Pekanbaru", 101.45, 0.51],
  ["Bandar Lampung", 105.27, -5.4], ["Padang", 100.42, -0.95], ["Malang", 112.63, -7.97], ["Denpasar", 115.21, -8.67], ["Bali", 115.19, -8.41],
  ["Yogyakarta", 110.37, -7.8], ["Jogja", 110.37, -7.8], ["Sleman", 110.36, -7.72], ["Surakarta", 110.82, -7.58], ["Solo", 110.82, -7.58],
  ["Samarinda", 117.15, -0.5], ["Balikpapan", 116.85, -1.24], ["Banjarmasin", 114.59, -3.32], ["Pontianak", 109.34, -0.03],
  ["Manado", 124.84, 1.47], ["Jambi", 103.61, -1.61], ["Cirebon", 108.55, -6.73], ["Serang", 106.15, -6.12], ["Cimahi", 107.54, -6.87],
  ["Mataram", 116.12, -8.58], ["Kupang", 123.61, -10.18], ["Jayapura", 140.72, -2.53], ["Ambon", 128.18, -3.7], ["Kendari", 122.51, -4.0],
  ["Palu", 119.87, -0.89], ["Bengkulu", 102.27, -3.8], ["Banda Aceh", 95.32, 5.55], ["Aceh", 95.32, 5.55], ["Sidoarjo", 112.72, -7.45],
  ["Karawang", 107.34, -6.32], ["Tasikmalaya", 108.22, -7.33], ["Purwokerto", 109.23, -7.42], ["Banyumas", 109.23, -7.42], ["Kediri", 112.02, -7.85],
  ["Jember", 113.7, -8.17], ["Gresik", 112.66, -7.16], ["Sukabumi", 106.93, -6.93], ["Pangkal Pinang", 106.11, -2.13], ["Tanjung Pinang", 104.46, 0.92],
  ["Gorontalo", 123.06, 0.54], ["Ternate", 127.38, 0.79], ["Garut", 107.9, -7.22], ["Cianjur", 107.14, -6.82], ["Magelang", 110.22, -7.48],
  ["Pekalongan", 109.68, -6.89], ["Tegal", 109.14, -6.87], ["Kudus", 110.84, -6.8], ["Probolinggo", 113.22, -7.75], ["Banyuwangi", 114.37, -8.22],
  ["Lombok", 116.3, -8.65], ["Kuala Lumpur", 101.69, 3.14], ["Selangor", 101.52, 3.07], ["Johor Bahru", 103.74, 1.49], ["Johor", 103.74, 1.49],
  ["Penang", 100.33, 5.41], ["Singapura", 103.82, 1.35], ["Singapore", 103.82, 1.35], ["Bangkok", 100.5, 13.76], ["Manila", 120.98, 14.6],
  ["Ho Chi Minh", 106.63, 10.82], ["Hanoi", 105.83, 21.03], ["Dili", 125.57, -8.56], ["Bandar Seri Begawan", 114.94, 4.9],
];
const KOTA_IDX = KOTA.map(([n, lon, lat]) => [norm(n), lon, lat] as const).sort((a, b) => b[0].length - a[0].length);

/** Label kota → [lon, lat]. Mengabaikan awalan Kota/Kabupaten dan arah (Jakarta Selatan → Jakarta). */
export function posisiKota(label: string): [number, number] | null {
  const k = norm(label).replace(/^(kota|kabupaten|kab|city of|dki|daerah istimewa)\s+/, "").replace(/\s+(city|regency|kota)$/, "");
  for (const [n, lon, lat] of KOTA_IDX) if (k === n || k.startsWith(n + " ") || k.endsWith(" " + n)) return [lon, lat];
  return null;
}
