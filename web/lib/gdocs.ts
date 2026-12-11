"use client";
// Ekspor storyline ke Google Docs langsung dari browser dengan izin Google Drive milik pengguna
// (hanya file yang dibuat dashboard ini). Token tidak pernah dikirim ke server kita.
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

const SCOPE = "https://www.googleapis.com/auth/drive.file";
const TUNDA = "cd-ekspor-docs";
const TOKEN = "cd-drive-token";

const ss = {
  get: (k: string) => {
    try {
      return sessionStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string | null) => {
    try {
      if (v === null) sessionStorage.removeItem(k);
      else sessionStorage.setItem(k, v);
    } catch {}
  },
};

/** Akun ini masuk dengan Google, jadi bisa diberi izin Drive tanpa akun baru. */
export const akunGoogle = (s: Session | null) => {
  const m = s?.user.app_metadata as { provider?: string; providers?: string[] } | undefined;
  return m?.provider === "google" || !!m?.providers?.includes("google");
};

/** Id tugas yang sedang menunggu izin Drive (setelah kembali dari halaman Google). */
export const eksporTertunda = () => ss.get(TUNDA);
export const batalTunda = () => ss.set(TUNDA, null);

/** Token Drive yang masih berlaku. Setelah kembali dari izin Google, token diambil dari sesi Supabase. */
export function tokenDrive(s: Session | null): string | null {
  try {
    const t = JSON.parse(ss.get(TOKEN) ?? "null") as { v: string; exp: number } | null;
    if (t && t.exp > Date.now()) return t.v;
  } catch {}
  if (eksporTertunda() && s?.provider_token) {
    ss.set(TOKEN, JSON.stringify({ v: s.provider_token, exp: Date.now() + 50 * 60 * 1000 }));
    return s.provider_token;
  }
  return null;
}

/** Minta izin Google Drive (halaman pindah ke Google lalu kembali ke To-do list). */
export async function mintaIzinDrive(idTugas: string) {
  ss.set(TUNDA, idTugas);
  ss.set(TOKEN, null);
  await supabase()?.auth.signInWithOAuth({
    provider: "google",
    options: { scopes: SCOPE, redirectTo: `${window.location.origin}/tugas`, queryParams: { include_granted_scopes: "true", prompt: "consent" } },
  });
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Storyline teks polos jadi HTML sederhana: label seperti "HOOK:" atau "SCENE 1" ditebalkan. */
export function storylineHtml(judul: string, teks: string): string {
  const baris = teks.split("\n").map((b) => {
    if (!b.trim()) return "<p></p>";
    const m = b.match(/^([A-Z][A-Z0-9 ()\-–.,/]{1,40}:)(.*)$/);
    return m ? `<p><b>${esc(m[1])}</b>${esc(m[2])}</p>` : `<p>${esc(b)}</p>`;
  });
  return `<html><head><meta charset="utf-8"></head><body><h1>${esc(judul)}</h1>${baris.join("")}</body></html>`;
}

export class IzinDrive extends Error {}

async function cekBalasan(r: Response) {
  if (r.ok) return r.json();
  const j = await r.json().catch(() => ({}));
  const alasan = String(j?.error?.errors?.[0]?.reason ?? j?.error?.status ?? "");
  if (r.status === 401) {
    ss.set(TOKEN, null);
    throw new IzinDrive("Izin Google Drive sudah kedaluwarsa.");
  }
  if (/accessNotConfigured|SERVICE_DISABLED/i.test(alasan) || /has not been used|is disabled/i.test(String(j?.error?.message ?? "")))
    throw new Error("Google Drive API belum diaktifkan di Google Cloud dashboard ini. Sementara pakai cara salin-tempel di bawah.");
  if (r.status === 403) {
    ss.set(TOKEN, null);
    throw new IzinDrive("Izin Google Drive belum diberikan.");
  }
  throw new Error(`Google Drive menolak (${r.status}). Coba lagi atau pakai cara salin-tempel.`);
}

/**
 * Buat (atau perbarui) Google Docs berisi storyline. Dokumen bisa dikomentari siapa saja yang punya link,
 * supaya brand bisa memberi revisi. Mengembalikan link dokumen.
 */
export async function eksporDocs(token: string, judul: string, teks: string, lama?: string): Promise<string> {
  const html = storylineHtml(judul, teks);
  const auth = { Authorization: `Bearer ${token}` };
  const id = lama?.match(/\/document\/d\/([\w-]+)/)?.[1];
  if (id) {
    const r = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, { method: "PATCH", headers: { ...auth, "Content-Type": "text/html; charset=UTF-8" }, body: html });
    // dokumen yang dibuat manual tidak bisa diubah dengan izin ini: buat dokumen baru saja
    if (r.ok) return lama!;
    if (r.status === 401) await cekBalasan(r);
  }
  const b = `batas${Math.random().toString(36).slice(2)}`;
  const meta = { name: judul || "Storyline", mimeType: "application/vnd.google-apps.document" };
  const body = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n${html}\r\n--${b}--`;
  const r = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink", { method: "POST", headers: { ...auth, "Content-Type": `multipart/related; boundary=${b}` }, body });
  const f = (await cekBalasan(r)) as { id: string; webViewLink?: string };
  await fetch(`https://www.googleapis.com/drive/v3/files/${f.id}/permissions`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ role: "commenter", type: "anyone" }) }).catch(() => {});
  return f.webViewLink ?? `https://docs.google.com/document/d/${f.id}/edit`;
}

/** Cara manual: salin storyline (dengan format) lalu buka dokumen baru. */
export async function salinKeDocs(judul: string, teks: string): Promise<boolean> {
  let ok = false;
  try {
    const html = storylineHtml(judul, teks);
    await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([`${judul}\n\n${teks}`], { type: "text/plain" }) })]);
    ok = true;
  } catch {
    try {
      await navigator.clipboard.writeText(`${judul}\n\n${teks}`);
      ok = true;
    } catch {}
  }
  window.open("https://docs.new", "_blank", "noopener");
  return ok;
}
