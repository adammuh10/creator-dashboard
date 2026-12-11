"use client";
// Menyimpan pilihan mata uang (ikut akun) dan kurs terbaru, lalu mengatur format nominal di seluruh dashboard.
import { createContext, Fragment, useContext, useEffect, useState, type ReactNode } from "react";
import { useLocal } from "@/lib/store";
import { aturMataUang, type Kurs, type MataUang } from "@/lib/uang";

const KUNCI = "cd-kurs";
const Ctx = createContext<{ kode: MataUang; setKode: (k: MataUang) => void; kurs: Kurs | null }>({ kode: "IDR", setKode: () => {}, kurs: null });
export const useMataUang = () => useContext(Ctx);

export function UangProvider({ children }: { children: ReactNode }) {
  const [kode, setKode] = useLocal<MataUang>("mata-uang", "IDR");
  const [kurs, setKurs] = useState<Kurs | null>(null);
  useEffect(() => {
    let simpan: (Kurs & { diambil?: number }) | null = null;
    try {
      simpan = JSON.parse(localStorage.getItem(KUNCI) ?? "null");
    } catch {}
    if (simpan?.idrPer) setKurs(simpan);
    if (simpan?.diambil && Date.now() - simpan.diambil < 12 * 3600e3 && simpan.sumber !== "perkiraan") return;
    fetch("/api/kurs")
      .then((r) => r.json())
      .then((k: Kurs) => {
        if (!k?.idrPer?.USD) return;
        setKurs(k);
        try {
          localStorage.setItem(KUNCI, JSON.stringify({ ...k, diambil: Date.now() }));
        } catch {}
      })
      .catch(() => {});
  }, []);
  aturMataUang(kode, kurs);
  // pasang ulang isi halaman saat mata uang (atau kursnya) berganti, supaya semua nominal ikut berubah
  const kunci = kode === "IDR" ? "IDR" : `${kode}-${kurs?.idrPer[kode] ?? 0}`;
  return (
    <Ctx.Provider value={{ kode, setKode, kurs }}>
      <Fragment key={kunci}>{children}</Fragment>
    </Ctx.Provider>
  );
}
