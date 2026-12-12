"use client";
import { useEffect, useState } from "react";
import { Icon } from "../ui/Icon";
import { btnCls } from "../ui/Modal";

const INI = process.env.NEXT_PUBLIC_VERSI ?? "dev";

/** Tab yang terbuka sejak sebelum perbaikan terbaru dipasang masih memakai kode lama: tawarkan muat ulang. */
export function VersiBaru() {
  const [baru, setBaru] = useState(false);
  useEffect(() => {
    if (INI === "dev") return;
    let mati = false;
    const cek = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const j = (await (await fetch("/api/versi", { cache: "no-store" })).json()) as { v?: string };
        if (!mati && j.v && j.v !== "dev" && j.v !== INI) setBaru(true);
      } catch {}
    };
    const t = setInterval(cek, 5 * 60_000);
    document.addEventListener("visibilitychange", cek);
    window.addEventListener("focus", cek);
    return () => {
      mati = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", cek);
      window.removeEventListener("focus", cek);
    };
  }, []);
  if (!baru) return null;
  return (
    <div role="status" className="fixed inset-x-4 bottom-4 z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-line bg-card p-3 text-ink shadow-xl">
      <p className="min-w-0 flex-1 text-[13px]">
        <b className="block">Ada versi baru</b>
        <span className="text-ink-2">Muat ulang supaya perbaikan terbaru langsung terpakai.</span>
      </p>
      <button type="button" className={`${btnCls} shrink-0 !px-3 !py-2`} onClick={() => location.reload()}>
        <Icon name="refresh" className="h-4 w-4 shrink-0" />
        Muat ulang
      </button>
    </div>
  );
}
