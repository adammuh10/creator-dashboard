"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./auth";
import { supabase } from "./supabase";

/**
 * State yang diingat. Disimpan di browser (dipisah per akun), dan kalau
 * pengguna sudah login juga disinkronkan ke tabel user_state supaya ikut di
 * semua perangkat. Nilai ketiga = sudah selesai memuat data dari server.
 */
/** Kunci yang sudah dicek ke server di sesi ini (lsKey → waktu cek). */
const dicek = new Map<string, number>();

export function useLocal<T>(key: string, initial: T) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const lsKey = userId ? `cd-u-${userId}-${key}` : `cd-${key}`;
  const [v, setV] = useState<T>(initial);
  const [ready, setReady] = useState(!supabase());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const s = localStorage.getItem(lsKey);
      if (s) setV(JSON.parse(s));
    } catch {}
    const sb = supabase();
    if (!sb || !userId) {
      setReady(true);
      return;
    }
    // Hemat kuota: dalam satu sesi, kunci yang baru dicek (< 60 dtk) tidak diminta lagi ke server.
    const kini = Date.now();
    if (kini - (dicek.get(lsKey) ?? 0) < 60_000) {
      setReady(true);
      return;
    }
    dicek.set(lsKey, kini);
    let alive = true;
    // jangan menahan tampilan kalau server lambat: pakai salinan lokal setelah 4 detik
    const guard = setTimeout(() => alive && setReady(true), 4000);
    const tKey = `${lsKey}@t`;
    let punyaLokal = false;
    let tLokal = "";
    try {
      punyaLokal = localStorage.getItem(lsKey) !== null;
      tLokal = localStorage.getItem(tKey) ?? "";
    } catch {}
    const ambil = () =>
      sb.from("user_state")
        .select("value, updated_at")
        .eq("key", key)
        .maybeSingle()
        .then(
          ({ data: row }) => {
            if (!alive) return;
            if (row) {
              setV(row.value as T);
              try {
                localStorage.setItem(lsKey, JSON.stringify(row.value));
                if (row.updated_at) localStorage.setItem(tKey, row.updated_at);
              } catch {}
              // komponen lain yang memakai kunci sama ikut membaca nilai terbaru
              window.dispatchEvent(new CustomEvent("cd-ganti", { detail: lsKey }));
            }
            setReady(true);
          },
          () => alive && setReady(true),
        );
    if (!punyaLokal || !tLokal) ambil();
    else
      // cek waktu ubah dulu (kecil); isi lengkap baru diunduh kalau di server lebih baru
      sb.from("user_state")
        .select("updated_at")
        .eq("key", key)
        .maybeSingle()
        .then(
          ({ data: row }) => {
            if (!alive) return;
            // beda sedikit pun = ada perubahan dari perangkat lain (tidak bergantung jam perangkat)
            if (row?.updated_at && new Date(row.updated_at).getTime() !== new Date(tLokal).getTime()) ambil();
            else setReady(true);
          },
          () => alive && setReady(true),
        );
    return () => {
      alive = false;
      clearTimeout(guard);
    };
  }, [key, lsKey, userId]);

  // nilai diperbarui dari luar hook ini (mis. gambar lama dipindah ke Storage)
  useEffect(() => {
    const dengar = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== lsKey) return;
      try {
        const s = localStorage.getItem(lsKey);
        if (s) setV(JSON.parse(s));
      } catch {}
    };
    window.addEventListener("cd-ganti", dengar);
    return () => window.removeEventListener("cd-ganti", dengar);
  }, [lsKey]);

  const set = useCallback(
    (next: T | ((p: T) => T)) => {
      setV((prev) => {
        const val = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        try {
          localStorage.setItem(lsKey, JSON.stringify(val));
        } catch {}
        const sb = supabase();
        if (sb && userId) {
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            const t = new Date().toISOString();
            sb.from("user_state").upsert({ user_id: userId, key, value: val, updated_at: t }).then(({ error }) => {
              if (!error)
                try {
                  localStorage.setItem(`${lsKey}@t`, t);
                } catch {}
            });
          }, 500);
        }
        return val;
      });
    },
    [key, lsKey, userId],
  );
  return [v, set, ready] as const;
}

export const uid = () => Math.random().toString(36).slice(2, 9);
