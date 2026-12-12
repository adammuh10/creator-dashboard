"use client";
// Kirim error yang terjadi di browser pengguna ke /api/galat (maks. 5 per sesi, tanpa duplikat).
const terkirim = new Set<string>();
const ABAIKAN = /ResizeObserver loop|chrome-extension:|moz-extension:|safari-extension:|Non-Error promise rejection|Load failed|Failed to fetch|NetworkError|AbortError|The operation was aborted/i;

export function laporGalat(err: unknown, jenis = "error") {
  try {
    const e = err instanceof Error ? err : new Error(typeof err === "string" ? err : JSON.stringify(err)?.slice(0, 300) ?? "?");
    const pesan = `${e.name}: ${e.message}`;
    if (ABAIKAN.test(pesan) || ABAIKAN.test(e.stack ?? "") || terkirim.has(pesan) || terkirim.size >= 5) return;
    terkirim.add(pesan);
    const body = JSON.stringify({ pesan, jenis, stack: e.stack ?? "", halaman: location.pathname, versi: process.env.NEXT_PUBLIC_VERSI ?? "dev" });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/galat", new Blob([body], { type: "text/plain" }));
    else fetch("/api/galat", { method: "POST", body, keepalive: true }).catch(() => {});
  } catch {}
}
