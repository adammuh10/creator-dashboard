"use client";
import { useEffect } from "react";
import { laporGalat } from "@/lib/galat";
import { Icon } from "@/components/ui/Icon";
import { btnCls, btnGhost } from "@/components/ui/Modal";

export default function Galat({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    laporGalat(error, "halaman");
  }, [error]);
  return (
    <div className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-4 text-center">
      <div>
        <h1 className="font-display text-[24px] font-bold text-on-page">Ada yang tidak beres di halaman ini</h1>
        <p className="mt-2 text-[14px] text-on-page-2">Datamu aman. Kesalahannya sudah tercatat otomatis supaya bisa kami perbaiki.</p>
        <div className="mt-5 flex justify-center gap-2">
          <button type="button" onClick={() => reset()} className={btnCls}><Icon name="refresh" className="h-4 w-4" />Coba lagi</button>
          <button type="button" onClick={() => location.reload()} className={btnGhost}>Muat ulang</button>
        </div>
      </div>
    </div>
  );
}
