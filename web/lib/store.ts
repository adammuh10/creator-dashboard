"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";

/**
 * State yang diingat. Selalu disimpan di browser; kalau pengguna sudah login
 * (Supabase), juga disinkronkan ke tabel user_state supaya ikut di semua perangkat.
 */
export function useLocal<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const s = localStorage.getItem(`cd-${key}`);
      if (s) setV(JSON.parse(s));
    } catch {}
    const sb = supabase();
    if (!sb) return;
    let alive = true;
    sb.auth.getSession().then(async ({ data }) => {
      if (!data.session || !alive) return;
      const { data: row } = await sb.from("user_state").select("value").eq("key", key).maybeSingle();
      if (row && alive) {
        setV(row.value as T);
        try {
          localStorage.setItem(`cd-${key}`, JSON.stringify(row.value));
        } catch {}
      }
    });
    return () => {
      alive = false;
    };
  }, [key]);

  const set = useCallback(
    (next: T | ((p: T) => T)) => {
      setV((prev) => {
        const val = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        try {
          localStorage.setItem(`cd-${key}`, JSON.stringify(val));
        } catch {}
        const sb = supabase();
        if (sb) {
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(async () => {
            const { data } = await sb.auth.getSession();
            if (data.session) await sb.from("user_state").upsert({ user_id: data.session.user.id, key, value: val, updated_at: new Date().toISOString() });
          }, 600);
        }
        return val;
      });
    },
    [key],
  );
  return [v, set] as const;
}

export const uid = () => Math.random().toString(36).slice(2, 9);
