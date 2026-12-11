"use client";
// Baca screenshot langsung dari browser pengguna ke Gemini memakai kunci API gratis MILIK PENGGUNA.
// Kunci hanya disimpan di perangkat ini (localStorage) dan tidak pernah dikirim ke server kita.
import { dariTeksAI, kecilkan, type Ekstrak } from "./screenshot";
import { perintahAI } from "./screenshot-prompt";

const KEY = "cd-gemini-key";
const API = "https://generativelanguage.googleapis.com/v1beta";
// alias "latest" mengikuti model Flash terbaru; cadangan kalau alias tidak tersedia
const MODEL = ["gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash"];
const PER_KIRIM = 6;

export const AI_STUDIO = "https://aistudio.google.com/apikey";

export function kunciGemini(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}
export function simpanKunciGemini(k: string | null) {
  try {
    if (k) localStorage.setItem(KEY, k.trim());
    else localStorage.removeItem(KEY);
  } catch {}
}

class Gagal extends Error {
  constructor(m: string, readonly lanjut = false, readonly kode = 0) {
    super(m);
  }
}

async function minta(path: string, kunci: string, body?: unknown) {
  let r: Response;
  try {
    r = await fetch(`${API}/${path}`, {
      method: body ? "POST" : "GET",
      headers: { "x-goog-api-key": kunci, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Gagal("Tidak bisa menghubungi Gemini. Cek koneksi internet.");
  }
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const pesan = String(j?.error?.message ?? "");
  if (r.status === 400 && /api key/i.test(pesan)) throw new Gagal("Kunci Gemini tidak valid. Salin ulang dari Google AI Studio.");
  if (r.status === 403) throw new Gagal("Kunci ini belum bisa memakai Gemini API. Buat kunci baru di Google AI Studio.");
  if (r.status === 429) throw new Gagal("Kuota gratis Gemini-mu untuk saat ini habis. Coba lagi nanti, atau pakai cara salin-tempel.");
  if (r.status === 404) throw new Gagal("Model Gemini ini sudah tidak ada di kuncimu.", true, 404);
  if (r.status === 503 || r.status === 500 || r.status === 502 || r.status === 504) throw new Gagal("Server Gemini sedang penuh karena banyak yang memakai. Coba lagi 1–2 menit lagi.", true, 503);
  // model yang wajib "berpikir" menolak thinkingBudget 0: dicoba lagi tanpa pengaturan itu
  if (r.status === 400 && /thinking/i.test(pesan)) throw new Gagal(pesan, true, 4001);
  throw new Gagal(pesan ? `Gemini menolak: ${pesan.slice(0, 140)}` : "Gemini belum bisa membaca screenshot. Coba lagi.");
}

const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms));
let daftarModel: string[] | null = null;
/** Model Flash yang benar-benar aktif untuk kunci ini (nama model Google berganti dari waktu ke waktu). */
async function modelAktif(kunci: string): Promise<string[]> {
  if (daftarModel) return daftarModel;
  try {
    const j = await minta("models?pageSize=1000", kunci);
    const versi = (n: string) => Number(n.match(/gemini-(\d+(?:\.\d+)?)/)?.[1] ?? 0);
    daftarModel = ((j?.models ?? []) as { name: string; supportedGenerationMethods?: string[] }[])
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => m.name.replace(/^models\//, ""))
      .filter((n) => /flash/.test(n) && !/image|tts|audio|live|embedding|exp|preview-\d{2}-\d{2}/.test(n))
      .sort((a, b) => Number(b.includes("latest")) - Number(a.includes("latest")) || versi(b) - versi(a) || Number(a.includes("lite")) - Number(b.includes("lite")));
  } catch {
    daftarModel = [];
  }
  return daftarModel;
}

/** Tanpa "berpikir" jawaban datang jauh lebih cepat; untuk menyalin dokumen dan menulis storyline itu sudah cukup. */
const CEPAT = { thinkingConfig: { thinkingBudget: 0 } };
const hapusPikir = (body: unknown) => {
  const b = body as { generationConfig?: Record<string, unknown> };
  const { thinkingConfig: _, ...g } = b.generationConfig ?? {};
  return { ...b, generationConfig: g };
};

/** Kirim ke model pertama yang bisa; server penuh dicoba ulang sekali, model hilang diganti model aktif lain. */
async function jalankan(kunci: string, body: unknown): Promise<string> {
  const calon = Array.from(new Set([...MODEL, ...(await modelAktif(kunci).catch(() => []))])).slice(0, 6);
  let akhir: Error = new Gagal("Gemini belum bisa dipakai. Coba lagi.");
  let penuh = false;
  let tanpaPikir = false;
  for (const m of calon) {
    for (let coba = 0; coba < 2; coba++) {
      try {
        const j = await minta(`models/${m}:generateContent`, kunci, coba === 1 && tanpaPikir ? hapusPikir(body) : body);
        const out = (j?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("").trim();
        if (!out) throw new Gagal("Gemini tidak membalas apa pun. Coba lagi.");
        return out;
      } catch (e) {
        akhir = e instanceof Error ? e : akhir;
        if (e instanceof Gagal && e.kode === 4001 && coba === 0) {
          tanpaPikir = true;
          continue;
        }
        if (e instanceof Gagal && e.kode === 503) {
          penuh = true;
          if (coba === 0) {
            await jeda(1500);
            continue;
          }
        }
        if (!(e instanceof Gagal && e.lanjut)) throw akhir;
        break;
      }
    }
  }
  // semua model gagal: sebut penyebab yang paling mungkin
  if (penuh) throw new Gagal("Server Gemini sedang penuh karena banyak yang memakai. Coba lagi 1–2 menit lagi, atau pakai cara salin-tempel.");
  throw new Gagal("Kuncimu tidak bisa memakai model Gemini Flash. Buat kunci baru di Google AI Studio, lalu tempel lagi.");
}

/** Cek kunci sebelum disimpan. Mengembalikan pesan kesalahan, atau null kalau kunci bisa dipakai. */
export async function tesKunciGemini(k: string): Promise<string | null> {
  // format baru diawali "AQ." (ada titik), format lama "AIza…"
  if (!/^[\w.-]{20,512}$/.test(k.trim())) return "Itu bukan kunci API. Kunci Gemini diawali “AQ.” atau “AIza”, tanpa spasi.";
  try {
    await minta("models?pageSize=1", k.trim());
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : "Kunci belum bisa dicek.";
  }
}

async function kirim(kunci: string, gambar: { data: string; mediaType: string }[], today: string): Promise<Ekstrak[]> {
  const teks = `${perintahAI(today)}\n\nThere are ${gambar.length} screenshots attached. Reply with exactly ${gambar.length} objects.`;
  const body = {
    contents: [{ role: "user", parts: [{ text: teks }, ...gambar.map((g) => ({ inlineData: { mimeType: g.mediaType, data: g.data } }))] }],
    generationConfig: { responseMimeType: "application/json", temperature: 0 },
  };
  return dariTeksAI(await jalankan(kunci, body));
}

/** Baca semua screenshot (per 6 gambar sekali kirim supaya hemat kuota). Hasil urut sesuai file. */
export async function bacaGemini(files: File[], today: string, progres: (t: string) => void): Promise<(Ekstrak | Error)[]> {
  const kunci = kunciGemini();
  if (!kunci) throw new Gagal("Kunci Gemini belum disetel.");
  const out: (Ekstrak | Error)[] = new Array(files.length);
  for (let i = 0; i < files.length; i += PER_KIRIM) {
    const bagian = files.slice(i, i + PER_KIRIM);
    progres(`Gemini membaca screenshot ${i + 1}–${i + bagian.length} dari ${files.length}…`);
    const img: { data: string; mediaType: string }[] = [];
    const rusak = new Set<number>();
    for (const [k, f] of bagian.entries()) {
      try {
        img.push(await kecilkan(f));
      } catch {
        rusak.add(k);
      }
    }
    try {
      const hasil = img.length ? await kirim(kunci, img, today) : [];
      let u = 0;
      bagian.forEach((_, k) => {
        out[i + k] = rusak.has(k) ? new Error("Gambar ini tidak bisa dibuka. Pakai screenshot PNG atau JPG.") : (hasil[u++] ?? new Error("Gemini melewatkan screenshot ini. Coba kirim ulang."));
      });
      if (hasil.length !== img.length) bagian.forEach((_, k) => !rusak.has(k) && (out[i + k] = new Error(`Gemini membalas ${hasil.length} dari ${img.length} screenshot, jadi urutannya tidak bisa dipastikan. Kirim ulang sedikit demi sedikit.`)));
    } catch (e) {
      // kuota/kunci bermasalah: hentikan semuanya dengan pesan yang sama
      const err = e instanceof Error ? e : new Error("Gemini belum bisa membaca screenshot.");
      for (let k = i; k < files.length; k++) out[k] = err;
      break;
    }
  }
  return out;
}

/** Minta Gemini menulis teks bebas (mis. storyline) dengan kunci milik pengguna. */
export async function tulisGemini(perintah: string): Promise<string> {
  const kunci = kunciGemini();
  if (!kunci) throw new Gagal("Kunci Gemini belum disetel.");
  const body = { contents: [{ role: "user", parts: [{ text: perintah }] }], generationConfig: { temperature: 0.8, ...CEPAT } };
  return jalankan(kunci, body);
}

/** Salin isi teks dokumen (PDF atau gambar brief) apa adanya. */
export async function bacaDokumenGemini(f: File): Promise<string> {
  const kunci = kunciGemini();
  if (!kunci) throw new Gagal("Kunci Gemini belum disetel.");
  const b = new Uint8Array(await f.arrayBuffer());
  let bin = "";
  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
  const mimeType = f.type || (f.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/png");
  const body = {
    contents: [{ role: "user", parts: [{ text: "Salin seluruh isi teks dokumen brief ini apa adanya, urut dari atas ke bawah. Pertahankan poin dan penomoran. Teks polos tanpa markdown, tanpa komentar tambahan." }, { inlineData: { mimeType, data: btoa(bin) } }] }],
    generationConfig: { temperature: 0, ...CEPAT },
  };
  return jalankan(kunci, body);
}
