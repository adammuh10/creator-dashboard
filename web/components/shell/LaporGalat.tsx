"use client";
import { useEffect } from "react";
import { laporGalat } from "@/lib/galat";

/** Pasang penangkap error global sekali di layout. */
export function LaporGalat() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    const onErr = (e: ErrorEvent) => laporGalat(e.error ?? e.message, "error");
    const onRej = (e: PromiseRejectionEvent) => laporGalat(e.reason, "promise");
    window.addEventListener("error", onErr);
    window.addEventListener("unhandledrejection", onRej);
    return () => {
      window.removeEventListener("error", onErr);
      window.removeEventListener("unhandledrejection", onRej);
    };
  }, []);
  return null;
}
