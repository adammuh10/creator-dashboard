"use client";
// Gambar milik pengguna (sampul konten, foto profil) disimpan sebagai file di
// Supabase Storage, bukan di dalam data akun. Data akun cukup menyimpan alamatnya,
// jadi sinkron tetap ringan dan memori browser tidak penuh.
import { supabase } from "./supabase";

const BUCKET = "gambar";
const KUNCI = ["konten", "foto"] as const; // data yang bisa berisi gambar
const POLA = new RegExp(`/object/public/${BUCKET}/([^"?\\s]+)`, "g");

const keBlob = async (dataUrl: string) => (await fetch(dataUrl)).blob();

/** Unggah gambar (data URL hasil kompres). Kalau gagal (offline, Storage belum
 *  disiapkan), data URL-nya dipakai apa adanya supaya tidak ada yang hilang. */
export async function simpanGambar(dataUrl: string, jenis: "sampul" | "foto" | "lama"): Promise<string> {
  const sb = supabase();
  if (!sb || !dataUrl.startsWith("data:")) return dataUrl;
  try {
    const { data } = await sb.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return dataUrl;
    const path = `${uid}/${jenis}-${crypto.randomUUID()}.jpg`;
    const { error } = await sb.storage.from(BUCKET).upload(path, await keBlob(dataUrl), { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
    if (error) return dataUrl;
    return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  } catch {
    return dataUrl;
  }
}

/** Hapus semua file gambar akun ini (dipakai saat hapus akun dan reset demo). */
export async function hapusSemuaGambar(uid: string) {
  const sb = supabase();
  if (!sb) return;
  try {
    for (let i = 0; i < 20; i++) {
      const { data } = await sb.storage.from(BUCKET).list(uid, { limit: 100 });
      if (!data?.length) return;
      const { error } = await sb.storage.from(BUCKET).remove(data.map((f) => `${uid}/${f.name}`));
      if (error) return;
    }
  } catch {}
}

const ambilServer = async (uid: string) => {
  const sb = supabase()!;
  const { data, error } = await sb.from("user_state").select("key,value").eq("user_id", uid).in("key", [...KUNCI]);
  if (error) throw error;
  return new Map((data ?? []).map((r) => [r.key as string, r.value as unknown]));
};

/** Ganti setiap teks yang ada di peta (data URL → alamat file) di dalam nilai apa pun. */
function ganti(v: unknown, peta: Map<string, string>): unknown {
  if (typeof v === "string") return peta.get(v) ?? v;
  if (Array.isArray(v)) return v.map((x) => ganti(x, peta));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ganti(x, peta)]));
  return v;
}

function kumpulkanDataUrl(v: unknown, out: Set<string>) {
  if (typeof v === "string") {
    if (v.startsWith("data:image/")) out.add(v);
  } else if (Array.isArray(v)) v.forEach((x) => kumpulkanDataUrl(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => kumpulkanDataUrl(x, out));
}

const lsKey = (uid: string, key: string) => `cd-u-${uid}-${key}`;

/** Pindahkan gambar lama (data URL di dalam data akun) ke Storage. Hanya jalan kalau
 *  salinan di perangkat ini masih berisi data URL, jadi tidak menambah unduhan. */
async function pindahkanGambarLama(uid: string) {
  const perlu = KUNCI.some((k) => {
    try {
      return localStorage.getItem(lsKey(uid, k))?.includes("data:image/");
    } catch {
      return false;
    }
  });
  if (!perlu) return;
  const sb = supabase()!;
  const awal = await ambilServer(uid);
  const semua = new Set<string>();
  awal.forEach((v) => kumpulkanDataUrl(v, semua));
  const peta = new Map<string, string>();
  for (const d of semua) {
    const url = await simpanGambar(d, "lama");
    if (url === d) return; // Storage belum siap atau offline: coba lagi lain kali
    peta.set(d, url);
  }
  // baca ulang tepat sebelum menulis, supaya isian yang baru diubah tidak tertimpa
  const kini = await ambilServer(uid);
  for (const key of KUNCI) {
    const lama = kini.get(key);
    if (lama === undefined) continue;
    const baru = ganti(lama, peta);
    const teks = JSON.stringify(baru);
    if (teks === JSON.stringify(lama)) continue;
    const { error } = await sb.from("user_state").upsert({ user_id: uid, key, value: baru, updated_at: new Date().toISOString() });
    if (error) continue;
    try {
      localStorage.setItem(lsKey(uid, key), teks);
    } catch {}
    window.dispatchEvent(new CustomEvent("cd-ganti", { detail: lsKey(uid, key) }));
  }
}

/** Hapus file yang sudah tidak dipakai (sampul diganti/dihapus, konten dihapus).
 *  Sehari sekali per perangkat, dan hanya file berumur lebih dari 3 hari. */
async function bersihkanGambar(uid: string) {
  const tanda = lsKey(uid, "gambar-dicek");
  try {
    if (Date.now() - Number(localStorage.getItem(tanda) || 0) < 86400000) return;
  } catch {}
  const sb = supabase()!;
  const { data: file, error } = await sb.storage.from(BUCKET).list(uid, { limit: 1000 });
  if (error || !file) return;
  try {
    localStorage.setItem(tanda, String(Date.now()));
  } catch {}
  if (!file.length) return;
  const dipakai = new Set<string>();
  const nilai = await ambilServer(uid);
  nilai.forEach((v) => {
    for (const m of JSON.stringify(v).matchAll(POLA)) dipakai.add(decodeURIComponent(m[1]));
  });
  const batas = Date.now() - 3 * 86400000;
  const buang = file.filter((f) => !dipakai.has(`${uid}/${f.name}`) && f.created_at && Date.parse(f.created_at) < batas).map((f) => `${uid}/${f.name}`);
  if (buang.length) await sb.storage.from(BUCKET).remove(buang);
}

/** Dipanggil sekali saat aplikasi dibuka (setelah halaman selesai memuat). */
export async function rapikanGambar(uid: string) {
  if (!supabase()) return;
  try {
    await pindahkanGambarLama(uid);
    await bersihkanGambar(uid);
  } catch {}
}
