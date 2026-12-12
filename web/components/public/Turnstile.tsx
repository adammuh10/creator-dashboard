"use client";
import { useEffect, useRef, useState } from "react";

/** Cloudflare Turnstile (anti-bot). Aktif hanya kalau NEXT_PUBLIC_TURNSTILE_SITE_KEY diisi. */
export const TURNSTILE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

type TS = { render: (el: HTMLElement, o: Record<string, unknown>) => string; remove: (id: string) => void };
declare global {
  interface Window {
    turnstile?: TS;
  }
}

let muat: Promise<void> | null = null;
function muatSkrip() {
  if (window.turnstile) return Promise.resolve();
  muat ??= new Promise((ok, gagal) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => {
      muat = null;
      gagal(new Error("Turnstile gagal dimuat"));
    };
    document.head.appendChild(s);
  });
  return muat;
}

/** Ganti `ulang` (angka) untuk meminta token baru setelah token dipakai. */
export function Turnstile({ onToken, ulang = 0 }: { onToken: (t: string) => void; ulang?: number }) {
  const el = useRef<HTMLDivElement>(null);
  const cb = useRef(onToken);
  cb.current = onToken;
  const [gagal, setGagal] = useState(false);
  useEffect(() => {
    if (!TURNSTILE_KEY || !el.current) return;
    let id = "";
    let hidup = true;
    cb.current("");
    muatSkrip()
      .then(() => {
        if (!hidup || !el.current || !window.turnstile) return;
        id = window.turnstile.render(el.current, {
          sitekey: TURNSTILE_KEY,
          appearance: "interaction-only",
          language: "id",
          callback: (t: string) => cb.current(t),
          "expired-callback": () => cb.current(""),
          "error-callback": () => {
            cb.current("");
            setGagal(true);
          },
        });
      })
      .catch(() => hidup && setGagal(true));
    return () => {
      hidup = false;
      if (id && window.turnstile) window.turnstile.remove(id);
    };
  }, [ulang]);
  if (!TURNSTILE_KEY) return null;
  return (
    <>
      <div ref={el} className="flex justify-center empty:hidden" />
      {gagal && <p className="text-center text-[12.5px] text-ink-2">Pemeriksaan keamanan tidak termuat. Matikan pemblokir iklan atau ganti jaringan, lalu muat ulang halaman.</p>}
    </>
  );
}

/** Opsi captcha untuk panggilan auth Supabase. */
export const captcha = (token: string) => (TURNSTILE_KEY && token ? { captchaToken: token } : {});
/** Tombol kirim ditahan sampai token siap (kalau Turnstile aktif). */
export const captchaSiap = (token: string) => !TURNSTILE_KEY || !!token;
