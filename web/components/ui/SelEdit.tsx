"use client";
// Sel tabel yang bisa langsung diubah ala Notion: klik isinya, panel kecil muncul tepat di bawahnya.
// Panel dipasang di <body> (portal) supaya tidak terpotong tabel yang bisa digulir, dan tidak keluar layar HP.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export function SelEdit({ label, isi, children, lebar = 248, className = "", onBuka, kanan, tombolCls, id }: {
  /** nama untuk pembaca layar, mis. "Ubah status bayar Kopi Kerja" */
  label: string;
  /** isi sel saat tidak diubah */
  isi: ReactNode;
  /** isi panel; panggil tutup() setelah memilih */
  children: (tutup: () => void) => ReactNode;
  lebar?: number;
  className?: string;
  onBuka?: (buka: boolean) => void;
  /** isi rata kanan (angka) */
  kanan?: boolean;
  /** ganti gaya tombol bawaan (sel tabel), mis. supaya mirip kolom isian di form */
  tombolCls?: string;
  id?: string;
}) {
  const [buka, setBuka] = useState(false);
  const [siap, setSiap] = useState(false);
  useEffect(() => setSiap(true), []);
  const [pos, setPos] = useState<{ top: number; left: number; w: number; maxH: number } | null>(null);
  const tombol = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const ubahBuka = (b: boolean) => {
    setBuka(b);
    if (!b) setPos(null);
    onBuka?.(b);
  };
  const tutup = () => ubahBuka(false);
  const atur = () => {
    const r = tombol.current?.getBoundingClientRect();
    if (!r) return;
    const w = Math.min(lebar, window.innerWidth - 16);
    const h = panel.current?.scrollHeight ?? 240;
    const bawah = window.innerHeight - r.bottom - 12;
    const atas = r.top - 12;
    const keAtas = bawah < Math.min(h, 320) && atas > bawah;
    const maxH = Math.max(160, keAtas ? atas : bawah);
    const top = keAtas ? Math.max(8, r.top - Math.min(h, maxH) - 4) : r.bottom + 4;
    setPos({ top, left: Math.min(Math.max(8, r.left), window.innerWidth - w - 8), w, maxH });
  };
  useLayoutEffect(() => {
    if (!buka) return;
    atur();
    const p = panel.current;
    (p?.querySelector<HTMLElement>("[aria-pressed='true']") ?? p)?.focus({ preventScroll: true });
  }, [buka]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!buka) return;
    const luar = (e: Event) => {
      const t = e.target as Node;
      if (panel.current?.contains(t) || tombol.current?.contains(t)) return;
      tutup();
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      tutup();
      tombol.current?.focus();
    };
    const gulir = (e: Event) => {
      if (panel.current?.contains(e.target as Node)) return;
      atur();
    };
    document.addEventListener("pointerdown", luar);
    document.addEventListener("keydown", esc, true);
    window.addEventListener("resize", atur);
    document.addEventListener("scroll", gulir, true);
    return () => {
      document.removeEventListener("pointerdown", luar);
      document.removeEventListener("keydown", esc, true);
      window.removeEventListener("resize", atur);
      document.removeEventListener("scroll", gulir, true);
    };
  }, [buka]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <button
        ref={tombol}
        id={id}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="dialog"
        aria-expanded={buka}
        onClick={() => ubahBuka(!buka)}
        className={
          tombolCls ??
          `-mx-1.5 -my-1 block w-[calc(100%+12px)] rounded-md px-1.5 py-1 transition-colors ${kanan ? "text-right" : "text-left"} hover:bg-[color-mix(in_oklab,var(--ink)_7%,transparent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${buka ? "bg-[color-mix(in_oklab,var(--ink)_7%,transparent)]" : ""} ${className}`
        }
      >
        {isi}
      </button>
      {siap &&
        buka &&
        createPortal(
          <div
            ref={panel}
            role="dialog"
            aria-label={label}
            tabIndex={-1}
            className="fixed z-[60] overflow-y-auto overscroll-contain rounded-xl border border-line bg-card p-1 text-[13px] text-ink shadow-[0_12px_32px_rgba(0,0,0,.16)] outline-none"
            style={pos ? { top: pos.top, left: pos.left, width: pos.w, maxHeight: pos.maxH } : { top: -9999, left: 0, width: Math.min(lebar, 320), visibility: "hidden" }}
          >
            {children(tutup)}
          </div>,
          document.body,
        )}
    </>
  );
}

/** Daftar pilihan di dalam panel: satu baris per pilihan, yang aktif bertanda centang. */
export function PilihanSel({ judul, opsi, catatan }: {
  judul?: string;
  opsi: { kunci: string; isi: ReactNode; ket?: string; aktif: boolean; onPilih: () => void }[];
  catatan?: ReactNode;
}) {
  return (
    <div>
      {judul && <p className="px-2 pb-1 pt-1 text-[11.5px] font-semibold text-ink-2">{judul}</p>}
      {opsi.map((o) => (
        <button
          key={o.kunci}
          type="button"
          aria-pressed={o.aktif}
          onClick={o.onPilih}
          className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left outline-none hover:bg-hl-soft focus-visible:bg-hl-soft sm:py-1.5 ${o.aktif ? "bg-hl-soft" : ""}`}
        >
          <span className="min-w-0 flex-1">
            {o.isi}
            {o.ket && <span className="mt-0.5 block text-[11.5px] text-ink-2">{o.ket}</span>}
          </span>
          {o.aktif && (
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-link" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M3 8.5l3 3 7-7" />
            </svg>
          )}
        </button>
      ))}
      {catatan && <div className="mt-1 border-t border-line px-2 pb-1 pt-1.5 text-[12px] text-ink-2">{catatan}</div>}
    </div>
  );
}
