"use client";
// Daftar perangkat yang sedang login. Tiap perangkat menulis satu baris di user_state
// (key "perangkat:<id>") selama dashboard terbuka. Perangkat lain bisa menandai baris itu
// `keluar: true`; perangkat tersebut membacanya saat detak berikutnya lalu keluar sendiri.
import { useEffect } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export type Perangkat = { id: string; nama: string; terakhir: string; keluar?: boolean };
export const AWALAN_PERANGKAT = "perangkat:";
const KUNCI_ID = "cd-perangkat-id";
const BASI_HARI = 30;

export function idPerangkat() {
  try {
    let id = localStorage.getItem(KUNCI_ID);
    if (!id) {
      id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(KUNCI_ID, id);
    }
    return id;
  } catch {
    return "tanpa-id";
  }
}

export function namaPerangkat(ua = typeof navigator !== "undefined" ? navigator.userAgent : "") {
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Firefox\/|FxiOS/.test(ua) ? "Firefox" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /CrOS/.test(ua) ? "Chromebook" : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "perangkat lain";
  return `${browser} · ${os}`;
}

const tulis = (uid: string, p: Perangkat) =>
  supabase()?.from("user_state").upsert({ user_id: uid, key: AWALAN_PERANGKAT + p.id, value: p, updated_at: new Date().toISOString() });

/** Dipasang sekali di shell: catat perangkat ini dan patuhi permintaan keluar dari perangkat lain. */
export function usePerangkat(session: Session | null, demo: boolean) {
  const uid = session?.user.id;
  useEffect(() => {
    const sb = supabase();
    if (!sb || !uid || demo) return;
    const id = idPerangkat();
    const key = AWALAN_PERANGKAT + id;
    let mati = false;
    const detak = async () => {
      const { data } = await sb.from("user_state").select("value").eq("key", key).maybeSingle();
      if (mati) return;
      if ((data?.value as Perangkat | undefined)?.keluar) {
        mati = true;
        await sb.from("user_state").delete().eq("user_id", uid).eq("key", key);
        await sb.auth.signOut({ scope: "local" });
        window.location.href = "/masuk";
        return;
      }
      await tulis(uid, { id, nama: namaPerangkat(), terakhir: new Date().toISOString() });
    };
    detak();
    const t = setInterval(detak, 5 * 60_000);
    const lihat = () => document.visibilityState === "visible" && detak();
    document.addEventListener("visibilitychange", lihat);
    return () => {
      mati = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", lihat);
    };
  }, [uid, demo]);
}

/** Perangkat yang masih login, terbaru dulu. Yang tidak aktif lebih dari 30 hari dibersihkan. */
export async function daftarPerangkat(uid: string): Promise<Perangkat[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data } = await sb.from("user_state").select("key,value").like("key", AWALAN_PERANGKAT + "%");
  const batas = Date.now() - BASI_HARI * 864e5;
  const semua = (data ?? []).map((r) => r.value as Perangkat).filter((p) => p?.id);
  const basi = semua.filter((p) => Date.parse(p.terakhir) < batas);
  if (basi.length) sb.from("user_state").delete().eq("user_id", uid).in("key", basi.map((p) => AWALAN_PERANGKAT + p.id)).then(() => {});
  return semua.filter((p) => !p.keluar && Date.parse(p.terakhir) >= batas).sort((a, b) => b.terakhir.localeCompare(a.terakhir));
}

/** Minta satu perangkat keluar. Perangkat itu keluar saat dibuka atau dalam 5 menit kalau sedang terbuka. */
export const keluarkanPerangkat = (uid: string, p: Perangkat) => tulis(uid, { ...p, keluar: true });

/** Hapus catatan perangkat ini (dipanggil saat keluar biasa). */
export async function lupakanPerangkatIni(uid: string) {
  await supabase()?.from("user_state").delete().eq("user_id", uid).eq("key", AWALAN_PERANGKAT + idPerangkat());
}
