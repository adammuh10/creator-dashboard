"use client";
// Pemilih tanggal ala Notion: kalender kecil dengan "Hari ini", panah bulan, ketik tanggal, dan "Kosongkan".
// Dipakai di semua isian tanggal (form dan sel tabel) supaya tampilan dan cara pakainya sama di HP dan laptop.
import { useState, type ReactNode } from "react";
import { BULAN_PANJANG, TODAY } from "@/lib/cuan";
import { HARI } from "@/lib/format";
import { SelEdit } from "./SelEdit";

/** 2026-12-19 → 19/12/2026 */
export const tglAngka = (iso?: string) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
const pad = (n: number) => String(n).padStart(2, "0");
const geserBulan = (ym: string, n: number) => {
  const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
};
/** "19/12/2026", "19-12-26", "19 12" (tahun ini) → ISO; null kalau bukan tanggal. */
function bacaKetikan(s: string): string | null {
  const m = s.trim().match(/^(\d{1,2})[/.\-\s](\d{1,2})(?:[/.\-\s](\d{2,4}))?$/);
  if (!m) return null;
  const d = +m[1];
  const b = +m[2];
  const t = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : +TODAY.slice(0, 4);
  const x = new Date(Date.UTC(t, b - 1, d));
  if (x.getUTCMonth() !== b - 1 || x.getUTCDate() !== d) return null;
  return `${t}-${pad(b)}-${pad(d)}`;
}

/** Isi panel kalender. `onPilih(undefined)` = dikosongkan. */
export function KalenderTanggal({ value, onPilih, bolehKosong = true, max, min, bawah }: {
  value?: string;
  onPilih: (iso: string | undefined) => void;
  bolehKosong?: boolean;
  max?: string;
  min?: string;
  /** isian tambahan di bawah kalender, mis. jam unggah */
  bawah?: ReactNode;
}) {
  const [bulan, setBulan] = useState((value || TODAY).slice(0, 7));
  const [ketik, setKetik] = useState(tglAngka(value));
  const [salah, setSalah] = useState(false);
  const hariPertama = new Date(`${bulan}-01T00:00:00Z`).getUTCDay();
  const jumlah = new Date(Date.UTC(+bulan.slice(0, 4), +bulan.slice(5, 7), 0)).getUTCDate();
  const sel = [...Array((hariPertama + 6) % 7).fill(null), ...Array.from({ length: jumlah }, (_, i) => `${bulan}-${pad(i + 1)}`)] as (string | null)[];
  const luar = (iso: string) => (max && iso > max) || (min && iso < min);
  const pilih = (iso: string) => !luar(iso) && onPilih(iso);
  const panah = "grid h-8 w-8 place-items-center rounded-md text-ink-2 hover:bg-hl-soft hover:text-ink";
  return (
    <div className="p-1.5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!ketik.trim()) return bolehKosong ? onPilih(undefined) : undefined;
          const iso = bacaKetikan(ketik);
          if (!iso || luar(iso)) return setSalah(true);
          onPilih(iso);
        }}
      >
        <input
          aria-label="Ketik tanggal"
          inputMode="numeric"
          className={`tnum w-full rounded-md border bg-hl-soft/60 px-2.5 py-1.5 text-[16px] text-ink outline-none focus:border-accent sm:text-[13px] ${salah ? "border-[#e5484d]" : "border-line"}`}
          value={ketik}
          placeholder="dd/mm/yyyy"
          onChange={(e) => {
            setKetik(e.target.value);
            setSalah(false);
            const iso = bacaKetikan(e.target.value);
            if (iso) setBulan(iso.slice(0, 7));
          }}
        />
      </form>
      <div className="mt-2 flex items-center gap-1">
        <p className="flex-1 pl-1 text-[13px] font-semibold">
          {BULAN_PANJANG[+bulan.slice(5, 7) - 1]} {bulan.slice(0, 4)}
        </p>
        <button type="button" onClick={() => setBulan(TODAY.slice(0, 7))} className="rounded-md px-2 py-1.5 text-[12px] font-semibold text-ink-2 hover:bg-hl-soft hover:text-ink">Hari ini</button>
        <button type="button" onClick={() => setBulan(geserBulan(bulan, -1))} className={panah} aria-label="Bulan sebelumnya">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M10 3.5L5.5 8l4.5 4.5" /></svg>
        </button>
        <button type="button" onClick={() => setBulan(geserBulan(bulan, 1))} className={panah} aria-label="Bulan berikutnya">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 3.5L10.5 8 6 12.5" /></svg>
        </button>
      </div>
      <div className="mt-1 grid grid-cols-7 text-center">
        {HARI.map((h) => (
          <span key={h} className="py-1 text-[12px] text-ink-2">{h}</span>
        ))}
        {sel.map((iso, i) =>
          iso ? (
            <button
              key={iso}
              type="button"
              disabled={!!luar(iso)}
              aria-pressed={iso === value}
              aria-label={tglAngka(iso)}
              onClick={() => pilih(iso)}
              className={`tnum mx-auto grid h-9 w-9 place-items-center rounded-full text-[13px] outline-none transition-colors disabled:opacity-30 sm:h-8 sm:w-8 ${
                iso === value
                  ? "bg-[var(--btn)] font-semibold text-[var(--on-btn)]"
                  : iso === TODAY
                    ? "font-bold text-[#e5484d] hover:bg-hl-soft focus-visible:bg-hl-soft"
                    : "hover:bg-hl-soft focus-visible:bg-hl-soft"
              }`}
            >
              {+iso.slice(8, 10)}
            </button>
          ) : (
            <span key={`k${i}`} />
          ),
        )}
      </div>
      {bawah && <div className="mt-2 border-t border-line pt-2">{bawah}</div>}
      {bolehKosong && value && (
        <button type="button" onClick={() => onPilih(undefined)} className="mt-1.5 w-full rounded-md px-2 py-2 text-left text-[13px] text-ink-2 hover:bg-hl-soft hover:text-ink sm:py-1.5">
          Kosongkan
        </button>
      )}
    </div>
  );
}

/** Isian tanggal di form: terlihat seperti kolom isian biasa, membuka kalender ala Notion. */
export function TanggalInput({ value, onChange, label, id, kosong = "Kosong", bolehKosong = true, max, min, disabled, kecil }: {
  value?: string;
  onChange: (iso: string | undefined) => void;
  /** nama untuk pembaca layar */
  label: string;
  id?: string;
  /** teks abu-abu saat belum diisi */
  kosong?: string;
  bolehKosong?: boolean;
  max?: string;
  min?: string;
  disabled?: boolean;
  /** ukuran kecil (baris filter), bukan kolom form */
  kecil?: boolean;
}) {
  const cls = kecil
    ? "tnum inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-2 py-1 text-left text-[12px] text-ink hover:bg-hl-soft disabled:opacity-60"
    : "tnum flex w-full items-center gap-2 rounded-xl border border-line bg-card px-3 py-2.5 text-left text-[16px] text-ink outline-none hover:bg-hl-soft/60 focus-visible:border-accent sm:text-[14px] disabled:cursor-not-allowed disabled:border-transparent disabled:bg-hl-soft disabled:text-ink-2";
  const isi = (
    <>
      <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-ink-2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
        <rect x="2.5" y="3.5" width="11" height="10" rx="2" /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
      </svg>
      <span className={`min-w-0 flex-1 truncate ${value ? "" : "text-ink-2/70"}`}>{value ? tglAngka(value) : kosong}</span>
    </>
  );
  if (disabled)
    return (
      <button type="button" id={id} disabled aria-label={label} className={cls}>
        {isi}
      </button>
    );
  return (
    <SelEdit label={label} id={id} lebar={288} tombolCls={cls} isi={isi}>
      {(tutup) => (
        <KalenderTanggal
          value={value}
          bolehKosong={bolehKosong}
          max={max}
          min={min}
          onPilih={(iso) => {
            onChange(iso);
            tutup();
          }}
        />
      )}
    </SelEdit>
  );
}
