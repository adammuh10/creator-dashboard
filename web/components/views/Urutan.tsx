"use client";
// Urutan baris tabel ala Notion: bawaan "Prioritas", bisa diganti lewat tombol Urut atau klik judul kolom.
import { useState } from "react";
import { PilihanSel, SelEdit } from "../ui/SelEdit";

export type Nilai = string | number | undefined;
/** naik = arah bawaan menaik (A–Z, terdekat dulu); nilai = kunci urut berurutan, kosong selalu paling bawah */
export type DefUrut<T> = { kunci: string; label: string; ket?: string; naik: boolean; nilai: (x: T) => Nilai[]; diMenu?: boolean };
type Urut = { kunci: string; arah: 1 | -1 };

/** "2026-12-19" -> 20261219, supaya tanggal bisa dibalik (minus) untuk urutan terbaru dulu */
export const tglN = (s?: string) => (s ? Number(s.replaceAll("-", "")) : undefined);

function banding(a: Nilai[], b: Nilai[], arah: 1 | -1) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i];
    const y = b[i];
    if (x === y) continue;
    if (x === undefined) return 1;
    if (y === undefined) return -1;
    const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "id", { sensitivity: "base" });
    if (c) return c * arah;
  }
  return 0;
}

export function useUrut<T>(defs: DefUrut<T>[]) {
  const [urut, setUrut] = useState<Urut>({ kunci: defs[0].kunci, arah: 1 });
  const def = defs.find((d) => d.kunci === urut.kunci) ?? defs[0];
  const arah = def === defs[0] && urut.kunci !== def.kunci ? 1 : urut.arah;
  return {
    def,
    arah,
    setUrut,
    sortir: (rows: T[]) => [...rows].sort((a, b) => banding(def.nilai(a), def.nilai(b), arah)),
    /** props untuk judul kolom: klik pertama = arah bawaan, klik lagi = dibalik */
    kepala: (kunci: string) => ({
      aktif: def.kunci === kunci,
      naik: def.naik === (arah === 1),
      onKlik: () => setUrut((u) => (u.kunci === kunci ? { kunci, arah: u.arah === 1 ? -1 : 1 } : { kunci, arah: 1 })),
    }),
  };
}

export function UrutPilih<T>({ defs, u }: { defs: DefUrut<T>[]; u: ReturnType<typeof useUrut<T>> }) {
  return (
    <SelEdit
      label={`Urutkan baris, sekarang ${u.def.label}`}
      lebar={288}
      tombolCls="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-line bg-card px-2.5 py-1.5 text-[13px] font-semibold text-ink hover:bg-hl-soft sm:text-[12.5px]"
      isi={
        <>
          <span className="font-normal text-ink-2">Urut:</span>
          <span>{u.arah === -1 ? `${u.def.label} (dibalik)` : u.def.label}</span>
          <svg viewBox="0 0 12 12" className="h-3 w-3 shrink-0 opacity-60" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 4.5 6 7.5l3-3" />
          </svg>
        </>
      }
    >
      {(tutup) => (
        <div>
          <PilihanSel
            judul="Urutkan baris"
            opsi={defs
              .filter((d) => d.diMenu !== false)
              .map((d) => ({
                kunci: d.kunci,
                isi: <span className="font-medium">{d.label}</span>,
                ket: d.ket,
                aktif: u.def.kunci === d.kunci,
                onPilih: () => {
                  u.setUrut({ kunci: d.kunci, arah: 1 });
                  tutup();
                },
              }))}
          />
          <div className="mt-1 border-t border-line pt-1">
            <button
              type="button"
              onClick={() => {
                u.setUrut((x) => ({ kunci: u.def.kunci, arah: x.arah === 1 ? -1 : 1 }));
                tutup();
              }}
              className="w-full rounded-lg px-2 py-2 text-left text-[12.5px] font-semibold text-link hover:bg-hl-soft sm:py-1.5"
            >
              Balik urutan
            </button>
            <p className="px-2 pb-1.5 text-[11.5px] text-ink-2">Bisa juga klik judul kolom. Setiap halaman dibuka, urutan kembali ke Prioritas.</p>
          </div>
        </div>
      )}
    </SelEdit>
  );
}
