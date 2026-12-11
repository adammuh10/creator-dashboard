"use client";
// Username TikTok/Instagram yang sudah tersambung ke dashboard, supaya kolom akun di to-do terisi sendiri.
import { useEffect, useState } from "react";
import { useAuth } from "./auth";
import { connStatus } from "./connect";
import { PROFILE } from "./demo";
import { platformsOf, type Konten } from "./tugas";
import type { Platform } from "./types";

export type AkunSaya = Partial<Record<Platform, string>>;
let simpan: AkunSaya | null = null;
const at = (u: string) => `@${u.replace(/^@/, "")}`;

export function useAkunSaya(): AkunSaya {
  const { demo, session } = useAuth();
  const [a, setA] = useState<AkunSaya>(simpan ?? {});
  useEffect(() => {
    if (demo || !session || simpan) return;
    let hidup = true;
    connStatus()
      .then((s) => {
        simpan = {};
        for (const [p, c] of Object.entries(s.connections)) if (c?.username) simpan[p as Platform] = at(c.username);
        if (hidup) setA(simpan);
      })
      .catch(() => {});
    return () => {
      hidup = false;
    };
  }, [demo, session]);
  return demo ? { tiktok: PROFILE.handle, instagram: PROFILE.handle } : a;
}

/** Akun yang mengunggah: isian manual menang, kalau kosong pakai akun yang tersambung. Owning = akun brand. */
export function akunDari(k: Konten, saya: AkunSaya): string | undefined {
  if (k.akun || k.tayang === "owning") return k.akun;
  const l = Array.from(new Set(platformsOf(k).map((p) => saya[p]).filter(Boolean) as string[]));
  return l.length ? l.join(" · ") : undefined;
}
