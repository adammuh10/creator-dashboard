"use client";
// Halaman Admin (khusus pemilik): link daftar sekali pakai, bukti pemakaian, dan masalah akun.
// Semua data lewat fungsi di supabase/admin.sql; fungsi itu menolak siapa pun yang bukan admin.
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";
import { SITE } from "./site";

export type StatusBaris = "belum_dipakai" | "terpakai" | "akun_dihapus" | "dicabut" | "tanpa_pembelian" | "admin" | "demo";
export type Saring = "semua" | "belum_dipakai" | "terpakai" | "tanpa_pembelian" | "dicabut" | "nonaktif";

export type BarisAdmin = {
  undangan_id: string | null;
  token: string | null;
  nama: string;
  email_pembeli: string;
  kontak: string;
  no_order: string;
  catatan: string;
  dibuat: string | null;
  dicabut: string | null;
  dipakai_pada: string | null;
  sah_manual: boolean;
  perangkat_pertama: string | null;
  user_id: string | null;
  email_akun: string | null;
  akun_dibuat: string | null;
  email_dikonfirmasi: string | null;
  login_terakhir: string | null;
  nonaktif: boolean;
  jumlah_perangkat: number;
  peran: "admin" | "demo" | null;
  status: StatusBaris;
};

export type RingkasanAdmin = {
  pembeli: number;
  link_aktif: number;
  akun: number;
  tanpa_pembelian: number;
  nonaktif: number;
  maks_perangkat: string | null;
  kuota_early_bird: string | null;
};

export type SesiAdmin = { id: string; user_agent: string | null; dibuat: string; aktif: string };
export type RiwayatAdmin = { waktu: string; aksi: string; detail: string };

/** true kalau akun yang login adalah admin. Disimpan per sesi browser supaya menu tidak berkedip. */
export function useAdmin() {
  const { session, demo } = useAuth();
  const uid = session?.user.id;
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    if (!uid || demo) {
      setAdmin(false);
      return;
    }
    const kunci = `cd-admin:${uid}`;
    try {
      if (sessionStorage.getItem(kunci) === "1") setAdmin(true);
    } catch {}
    supabase()
      ?.rpc("saya_admin")
      .then(({ data, error }) => {
        if (error) return;
        setAdmin(data === true);
        try {
          sessionStorage.setItem(kunci, data === true ? "1" : "0");
        } catch {}
      });
  }, [uid, demo]);
  return admin;
}

export class GalatAdmin extends Error {
  constructor(message: string, public kode?: string) {
    super(message);
  }
}

/** Panggil satu fungsi admin di database. */
export async function panggil<T = void>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const sb = supabase();
  if (!sb) throw new GalatAdmin("Supabase belum aktif.");
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw new GalatAdmin(error.message, error.code);
  return data as T;
}

const PESAN: Record<string, string> = {
  bukan_admin: "Akun ini bukan admin.",
  order_sudah_ada: "No. order ini sudah punya link yang masih berlaku. Cek di daftar, atau ganti link-nya dari sana.",
  tidak_bisa_dicabut: "Link ini sudah dipakai, jadi tidak bisa dicabut. Kalau perlu, nonaktifkan akunnya.",
  sudah_dipakai: "Link ini sudah dipakai untuk membuat akun.",
  tidak_bisa_dipulihkan: "Link ini tidak bisa dihidupkan lagi.",
  akun_sudah_dipakai: "Akun ini sudah dikonfirmasi atau sudah pernah masuk, jadi tidak dihapus. Pakai Konfirmasi email atau Nonaktifkan.",
  tidak_boleh: "Akun admin tidak bisa dinonaktifkan dari sini.",
  sudah_tercatat: "Akun ini sudah tercatat punya pembelian.",
  setelan_tidak_valid: "Nilainya tidak valid.",
};

export const belumDipasang = (e: unknown) => e instanceof GalatAdmin && (e.kode === "PGRST202" || /could not find the function/i.test(e.message));

export function pesanGalat(e: unknown) {
  if (belumDipasang(e)) return "Fungsi admin belum dipasang. Jalankan supabase/admin.sql di Supabase dulu.";
  const m = e instanceof Error ? e.message : String(e);
  for (const [k, v] of Object.entries(PESAN)) if (m.includes(k)) return v;
  return "Belum berhasil. Coba lagi sebentar.";
}

/** Alamat situs untuk link yang dikirim ke pembeli (domain utama, bukan alamat cadangan). */
export function basisSitus() {
  if (SITE.url && !SITE.url.includes("localhost")) return SITE.url.replace(/\/$/, "");
  return typeof window !== "undefined" ? window.location.origin : "";
}
export const linkDaftar = (token: string) => `${basisSitus()}/daftar/baru?k=${token}`;

export const pesanLink = (nama: string, link: string) =>
  `Halo ${nama.trim() || "kak"}, terima kasih sudah membeli Kreatorku!\n\nIni link daftar khusus untukmu:\n${link}\n\nLink ini hanya bisa dipakai sekali untuk membuat 1 akun, jadi jangan dibagikan ya. Setelah daftar, buka link konfirmasi yang kami kirim ke emailmu (cek juga folder Spam).`;

export const pesanLupaSandi = (nama: string) =>
  `Halo ${nama.trim() || "kak"}, untuk membuat kata sandi baru buka ${basisSitus()}/lupa-sandi lalu masukkan email akun Kreatorku kamu. Link ganti kata sandi akan dikirim ke email itu (cek juga folder Spam).`;

/** Nomor WhatsApp Indonesia ke format wa.me (0812… atau 812… jadi 62812…). */
export function nomorWa(kontak: string) {
  const d = kontak.replace(/\D/g, "");
  if (d.length < 8) return null;
  if (d.startsWith("0")) return "62" + d.slice(1);
  if (d.startsWith("8")) return "62" + d;
  return d;
}
export const waUrl = (kontak: string, teks: string) => {
  const n = nomorWa(kontak);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(teks)}` : null;
};
export const emailUrl = (email: string, subjek: string, teks: string) =>
  /@/.test(email) ? `mailto:${email}?subject=${encodeURIComponent(subjek)}&body=${encodeURIComponent(teks)}` : null;

/** bu***@gmail.com: untuk bukti yang dikirim ke orang yang belum tentu pemilik akunnya. */
export function samarkanEmail(email: string) {
  const [u, d] = email.split("@");
  if (!d) return email;
  return `${u.slice(0, Math.min(2, u.length))}${"*".repeat(Math.max(3, u.length - 2))}@${d}`;
}

const fmtWaktu = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const waktu = (iso: string | null | undefined) => (iso ? fmtWaktu.format(new Date(iso)) : "–");
