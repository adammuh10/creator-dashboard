"use client";
import { useEffect, useRef, useState } from "react";

/** Site key Turnstile bersifat publik (memang tampil di halaman), jadi aman ditulis di kode.
 *  Hanya dipakai di domain utama; alamat lain (localhost, Vercel) tidak memakai Turnstile. */
const KUNCI_SITUS = "0x4AAAAAAGsXaDD1yX8mofac";
export function turnstileKey() {
  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (typeof window === "undefined") return "";
  const h = window.location.hostname;
  return h === "kreatorku.my.id" || h.endsWith(".kreatorku.my.id") ? KUNCI_SITUS : "";
}
/** Dibaca setelah halaman tampil, supaya tampilan server dan browser sama. */
export function useCaptchaAktif() {
  const [aktif, setAktif] = useState(false);
  useEffect(() => setAktif(!!turnstileKey()), []);
  return aktif;
}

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
  const aktif = useCaptchaAktif();
  useEffect(() => {
    if (!aktif || !el.current) return;
    let id = "";
    let hidup = true;
    cb.current("");
    muatSkrip()
      .then(() => {
        if (!hidup || !el.current || !window.turnstile) return;
        id = window.turnstile.render(el.current, {
          sitekey: turnstileKey(),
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
  }, [ulang, aktif]);
  if (!aktif) return null;
  return (
    <>
      <div ref={el} className="flex justify-center empty:hidden" />
      {gagal && <p className="text-center text-[12.5px] text-ink-2">Pemeriksaan keamanan tidak termuat. Matikan pemblokir iklan atau ganti jaringan, lalu muat ulang halaman.</p>}
    </>
  );
}

/** Opsi captcha untuk panggilan auth Supabase. */
export const captcha = (token: string) => (token ? { captchaToken: token } : {});
/** Tombol kirim ditahan sampai token siap (kalau Turnstile aktif). */
export const captchaSiap = (token: string, aktif: boolean) => !aktif || !!token;
