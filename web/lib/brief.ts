"use client";
// Baca isi dokumen brief di browser: .txt/.md langsung, .docx dibuka tanpa library, PDF/gambar lewat Gemini.
import { bacaDokumenGemini, kunciGemini } from "./gemini";

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const s = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

/** Ambil teks dari word/document.xml di dalam file .docx (zip). */
async function docx(buf: ArrayBuffer): Promise<string> {
  const v = new DataView(buf);
  let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error("File .docx ini rusak atau bukan dokumen Word.");
  const n = v.getUint16(e + 10, true);
  let p = v.getUint32(e + 16, true);
  const dec = new TextDecoder();
  for (let i = 0; i < n && p + 46 <= buf.byteLength; i++) {
    const metode = v.getUint16(p + 10, true);
    const ukuran = v.getUint32(p + 20, true);
    const nl = v.getUint16(p + 28, true);
    const xl = v.getUint16(p + 30, true);
    const cl = v.getUint16(p + 32, true);
    const off = v.getUint32(p + 42, true);
    if (dec.decode(new Uint8Array(buf, p + 46, nl)) === "word/document.xml") {
      const awal = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
      const isi = new Uint8Array(buf, awal, ukuran);
      const xml = dec.decode(metode === 0 ? isi : await inflate(isi));
      return xml
        .replace(/<w:tab\/>/g, "\t")
        .replace(/<w:br[^>]*\/>/g, "\n")
        .replace(/<\/w:p>/g, "\n")
        .replace(/<[^>]+>/g, "")
        .replace(/&(amp|lt|gt|quot|apos);/g, (_, x) => ENT[x])
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    }
    p += 46 + nl + xl + cl;
  }
  throw new Error("Isi dokumen Word tidak ditemukan.");
}

/** Teks brief dari file yang diunggah. */
export async function bacaBrief(f: File): Promise<string> {
  const n = f.name.toLowerCase();
  if (f.size > 15 * 1024 * 1024) throw new Error("Dokumen terlalu besar (maks 15 MB).");
  if (/\.(txt|md|csv)$/.test(n) || f.type.startsWith("text/")) return (await f.text()).trim();
  if (n.endsWith(".docx")) return docx(await f.arrayBuffer());
  if (n.endsWith(".doc")) throw new Error("Format .doc lama belum bisa dibaca. Simpan ulang sebagai .docx atau PDF.");
  if (n.endsWith(".pdf") || f.type.startsWith("image/")) {
    if (!kunciGemini()) throw new Error("PDF dan gambar dibaca dengan Gemini. Simpan kunci Gemini gratis dulu (tombol Tulis dengan AI), atau salin teks brief-nya ke kotak di bawah.");
    return bacaDokumenGemini(f);
  }
  throw new Error("Format belum didukung. Pakai .docx, .pdf, .txt, atau screenshot brief.");
}
