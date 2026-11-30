"use client";
import { useCallback, useEffect, useState } from "react";

/** State yang diingat di browser (mode demo, sebelum ada database). */
export function useLocal<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(initial);
  useEffect(() => {
    try {
      const s = localStorage.getItem(`cd-${key}`);
      if (s) setV(JSON.parse(s));
    } catch {}
  }, [key]);
  const set = useCallback(
    (next: T | ((p: T) => T)) => {
      setV((prev) => {
        const val = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        try {
          localStorage.setItem(`cd-${key}`, JSON.stringify(val));
        } catch {}
        return val;
      });
    },
    [key],
  );
  return [v, set] as const;
}

export const uid = () => Math.random().toString(36).slice(2, 9);
