"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./auth";
import { supabase } from "./supabase";

/**
 * State yang diingat. Disimpan di browser (dipisah per akun), dan kalau
 * pengguna sudah login juga disinkronkan ke tabel user_state supaya ikut di
 * semua perangkat. Nilai ketiga = sudah selesai memuat data dari server.
 */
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
    let alive = true;
    // jangan menahan tampilan kalau server lambat: pakai salinan lokal setelah 4 detik
    const guard = setTimeout(() => alive && setReady(true), 4000);
    sb.from("user_state")
      .select("value")
      .eq("key", key)
      .maybeSingle()
      .then(
        ({ data: row }) => {
          if (!alive) return;
          if (row) {
            setV(row.value as T);
            try {
              localStorage.setItem(lsKey, JSON.stringify(row.value));
            } catch {}
          }
          setReady(true);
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
            sb.from("user_state").upsert({ user_id: userId, key, value: val, updated_at: new Date().toISOString() }).then(() => {});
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
