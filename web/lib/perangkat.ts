"use client";
// Daftar perangkat yang sedang login. Sumber utamanya sesi login asli di Supabase (fungsi
// sesi_saya, lihat supabase/perangkat.sql): perangkat yang sudah keluar langsung hilang.
// Tiap perangkat juga menulis satu baris "detak" di user_state (key "perangkat:<id>") berisi
// nama browser, alamat situs, dan id sesinya. Perangkat lain bisa menandai baris itu
// `keluar: true`; perangkat tersebut membacanya saat detak berikutnya lalu keluar sendiri.
import { useEffect } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export type Perangkat = { id: string; nama: string; terakhir: string; keluar?: boolean; sid?: string; host?: string; dibuat?: string };
type Sesi = { id: string; user_agent: string | null; dibuat: string; aktif: string };

/** Id sesi login (klaim session_id di token). Sama selama sesi itu hidup, di perangkat mana pun. */
export function sesiDari(session: Session | null): string | undefined {
  try {
    const b = session?.access_token.split(".")[1];
    return b ? JSON.parse(atob(b.replace(/-/g, "+").replace(/_/g, "/"))).session_id : undefined;
  } catch {
    return undefined;
  }
}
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
  const sid = sesiDari(session);
  useEffect(() => {
    const sb = supabase();
    if (!sb || !uid || demo) return;
    const id = idPerangkat();
    const key = AWALAN_PERANGKAT + id;
    let mati = false;
    const detak = async () => {
      const { data } = await sb.from("user_state").select("value").eq("key", key).maybeSingle();
      if (mati) return;
      const v = data?.value as (Perangkat & { alasan?: string }) | undefined;
      if (v?.keluar) {
        mati = true;
        await sb.from("user_state").delete().eq("user_id", uid).eq("key", key);
        await sb.auth.signOut({ scope: "local" });
        window.location.href = v.alasan ? `/masuk?keluar=${encodeURIComponent(v.alasan)}` : "/masuk";
        return;
      }
      await tulis(uid, { id, nama: namaPerangkat(), terakhir: new Date().toISOString(), sid, host: location.host });
    };
    // batas perangkat per akun (supabase/admin.sql): perangkat terlama diminta keluar kalau melebihi batas
    sb.rpc("rapikan_sesi").then(() => {}, () => {});
    detak();
    const t = setInterval(detak, 5 * 60_000);
    const lihat = () => document.visibilityState === "visible" && detak();
    document.addEventListener("visibilitychange", lihat);
    return () => {
      mati = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", lihat);
    };
  }, [uid, sid, demo]);
}

/** Perangkat yang masih login, terbaru dulu. */
export async function daftarPerangkat(uid: string): Promise<Perangkat[]> {
  const sb = supabase();
  if (!sb) return [];
  const [{ data }, { data: sesi, error }] = await Promise.all([
    sb.from("user_state").select("key,value").like("key", AWALAN_PERANGKAT + "%"),
    sb.rpc("sesi_saya"),
  ]);
  const semua = (data ?? []).map((r) => r.value as Perangkat).filter((p) => p?.id);
  const hapus = (ps: Perangkat[]) =>
    ps.length && sb.from("user_state").delete().eq("user_id", uid).in("key", ps.map((p) => AWALAN_PERANGKAT + p.id)).then(() => {});

  if (error || !Array.isArray(sesi)) {
    // fungsi sesi_saya belum dipasang: pakai catatan detak saja (perkiraan)
    const batas = Date.now() - BASI_HARI * 864e5;
    hapus(semua.filter((p) => Date.parse(p.terakhir) < batas));
    return semua.filter((p) => !p.keluar && Date.parse(p.terakhir) >= batas).sort((a, b) => b.terakhir.localeCompare(a.terakhir));
  }

  // satu baris per sesi login asli; nama dan waktu terakhir dilengkapi dari catatan detak
  const hidup = new Set((sesi as Sesi[]).map((x) => x.id));
  const batas = Date.now() - BASI_HARI * 864e5;
  // catatan dari sesi yang sudah keluar; yang ditandai "keluar" disimpan dulu sampai perangkatnya membacanya
  hapus(semua.filter((p) => (!p.sid || !hidup.has(p.sid)) && (!p.keluar || Date.parse(p.terakhir) < batas)));
  return (sesi as Sesi[])
    .map((x): Perangkat => {
      const d = semua.filter((p) => p.sid === x.id && !p.keluar).sort((a, b) => b.terakhir.localeCompare(a.terakhir))[0];
      const terakhir = d && d.terakhir > x.aktif ? d.terakhir : new Date(x.aktif).toISOString();
      return { id: d?.id ?? `sesi:${x.id}`, sid: x.id, nama: d?.nama ?? namaPerangkat(x.user_agent ?? ""), terakhir, host: d?.host, dibuat: x.dibuat };
    })
    .sort((a, b) => b.terakhir.localeCompare(a.terakhir));
}

/** Minta satu perangkat keluar: sesinya diakhiri di server, dan kalau sedang terbuka ia keluar saat detak berikutnya. */
export async function keluarkanPerangkat(uid: string, p: Perangkat) {
  if (p.sid) await supabase()?.rpc("akhiri_sesi", { sid: p.sid });
  if (!p.id.startsWith("sesi:")) await tulis(uid, { ...p, keluar: true });
}

/** Hapus catatan perangkat ini (dipanggil saat keluar biasa). */
export async function lupakanPerangkatIni(uid: string) {
  await supabase()?.from("user_state").delete().eq("user_id", uid).eq("key", AWALAN_PERANGKAT + idPerangkat());
}
