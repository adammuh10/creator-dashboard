import { PLATFORM_LABEL } from "./platforms";
import { platformsOf, type Konten } from "./tugas";

/** Naskah lama yang bisa jadi contoh gaya: yang terbaru dulu, tanpa konten yang sedang ditulis. */
export function naskahLama(list: Konten[], kecuali: string): Konten[] {
  return list
    .filter((x) => x.id !== kecuali && (x.naskah ?? "").trim().length >= 40)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);
}

/** Gaya tulisan storyline. "saya" = meniru naskah lama kreator. */
export const GAYA: { v: string; l: string; ket: string }[] = [
  { v: "saya", l: "Gaya saya", ket: "meniru cara bicara di naskah-naskah lamamu" },
  { v: "santai", l: "Santai", ket: "bahasa sehari-hari, akrab seperti ngobrol dengan teman" },
  { v: "profesional", l: "Profesional", ket: "rapi, jelas, meyakinkan, tetap enak didengar" },
  { v: "lucu", l: "Lucu", ket: "jenaka, ada punchline, tetap menyampaikan poin brief" },
  { v: "storytelling", l: "Storytelling", ket: "bercerita dari pengalaman pribadi dengan alur awal-konflik-solusi" },
  { v: "edukatif", l: "Edukatif", ket: "langkah demi langkah, padat informasi, mudah dipraktikkan" },
];
export const gayaKet = (g?: string) => {
  const x = GAYA.find((y) => y.v === (g || "saya"));
  return x ? `${x.l}: ${x.ket}` : g!;
};

/** Perintah untuk AI: tulis storyline dari brief brand dengan gaya dan niche kreator. */
export function perintahStoryline(k: Konten, o: { niche: string; bio?: string; pilar: string[]; contoh: Konten[] }): string {
  const tempat = platformsOf(k).map((p) => PLATFORM_LABEL[p]).join(" dan ");
  const bagian = [
    `Kamu penulis naskah untuk kreator konten. Tulis STORYLINE video ${k.format ?? ""} untuk ${tempat}${k.tayang === "owning" ? " (diunggah di akun brand)" : ""}.`,
    "",
    "TENTANG KREATOR",
    `Niche: ${o.niche || "belum diisi, simpulkan dari pilar konten dan contoh naskah"}`,
    o.bio ? `Bio: ${o.bio}` : "",
    o.pilar.length ? `Pilar konten: ${o.pilar.join(", ")}` : "",
    "",
    k.alur === "endorse" ? `BRIEF DARI BRAND${k.brand ? ` (${k.brand})` : ""}` : "IDE KONTEN",
    `Judul kerja: ${k.title}`,
    k.deskripsi?.trim() || "(brief belum diisi, buat dari judul)",
    k.hook ? `Hook yang sudah dipilih: ${k.hook}` : "",
    "",
    `GAYA TULISAN: ${gayaKet(k.gaya)}`,
    "",
  ];
  if (o.contoh.length) {
    bagian.push("CONTOH NASKAH KREATOR INI SEBELUMNYA (tiru gaya bahasa, sapaan, panjang kalimat, humor, dan cara membuka videonya; JANGAN salin isinya):");
    o.contoh.forEach((c, i) => bagian.push(`--- Contoh ${i + 1}: ${c.title} ---`, (c.naskah ?? "").trim().slice(0, 1500)));
    bagian.push("");
  }
  bagian.push(
    "ATURAN",
    "- Ikuti semua poin wajib dan larangan di brief. Jangan menambah klaim produk yang tidak ada di brief.",
    "- Tetap di niche kreator: sudut pandang dan contohnya harus nyambung dengan penontonnya.",
    "- Tulis dengan bahasa yang sama dengan brief dan contoh naskah (biasanya Bahasa Indonesia santai).",
    "- Teks polos tanpa tanda bintang atau format markdown, supaya bisa langsung ditempel ke Google Docs.",
    "",
    "FORMAT JAWABAN",
    "JUDUL:",
    "DURASI: (perkiraan detik)",
    "HOOK (0-3 detik):",
    "SCENE 1 (detik ke-..): Visual: ... | Ucapan/teks di layar: ...",
    "(lanjutkan scene sampai selesai)",
    "CTA:",
    "CAPTION: (dengan hashtag)",
    k.alur === "endorse" ? "CEK BRIEF: daftar poin brief dan di scene mana poin itu muncul" : "",
  );
  return bagian.filter((x, i, a) => x !== "" || a[i - 1] !== "").join("\n").trim();
}

const ATURAN_TEKS = "Teks polos tanpa tanda bintang atau markdown. Jawab HANYA dengan teks hasilnya, tanpa pembuka atau penjelasan.";

/** Tulis ulang seluruh storyline ke gaya lain, susunan scene tetap. */
export function perintahGaya(k: Konten): string {
  return [
    `Tulis ulang storyline video berikut dengan gaya: ${gayaKet(k.gaya)}.`,
    "Pertahankan susunan (JUDUL, HOOK, SCENE, CTA, CAPTION), semua poin brief, dan durasinya. Ubah cara bicaranya saja.",
    ATURAN_TEKS,
    "",
    "STORYLINE:",
    k.naskah ?? "",
  ].join("\n");
}

/** Tulis ulang bagian yang dipilih saja, nyambung dengan sisa naskah. */
export function perintahBagian(k: Konten, bagian: string): string {
  return [
    `Ini storyline video "${k.title}". Tulis ulang HANYA bagian yang ditandai supaya lebih menarik, dengan gaya: ${gayaKet(k.gaya)}.`,
    "Panjangnya kira-kira sama, tetap nyambung dengan kalimat sebelum dan sesudahnya, dan tidak melanggar brief.",
    ATURAN_TEKS,
    "",
    "STORYLINE LENGKAP:",
    k.naskah ?? "",
    "",
    "BAGIAN YANG DITULIS ULANG:",
    bagian,
  ].join("\n");
}
