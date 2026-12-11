"use client";
// Kolom isian nominal. Nilai yang disimpan selalu rupiah; yang diketik mengikuti mata uang pilihan.
import { useState, type InputHTMLAttributes } from "react";
import { bacaIsian, mataUangAktif, rapikanIsian, simbolAktif, uangIsian } from "@/lib/uang";
import { inputCls } from "./Modal";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & { value: number; onChange: (idr: number) => void; simbol?: boolean };

export function UangInput({ value, onChange, className = "", simbol = true, placeholder = "0", ...rest }: Props) {
  const [teks, setTeks] = useState<string | null>(null);
  const s = simbolAktif();
  return (
    <span className="relative block">
      {simbol && <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-ink-2">{s}</span>}
      <input
        {...rest}
        inputMode={mataUangAktif() === "IDR" ? "numeric" : "decimal"}
        className={`${inputCls} tnum text-right ${className}`}
        style={simbol ? { paddingLeft: `${12 + s.length * 9}px` } : undefined}
        value={teks ?? uangIsian(value)}
        placeholder={placeholder}
        onChange={(e) => {
          const t = rapikanIsian(e.target.value);
          setTeks(t);
          onChange(bacaIsian(t));
        }}
        onBlur={(e) => {
          setTeks(null);
          rest.onBlur?.(e);
        }}
      />
    </span>
  );
}
