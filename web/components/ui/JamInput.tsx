"use client";
// Pilih jam yang bisa dipakai di semua browser (input type="time" di Safari laptop tidak punya pemilih, jadi terasa tidak bisa diisi).
import { inputCls } from "./Modal";

const JAM = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`);

export function JamInput({ value, onChange, label = "Jam unggah", kosong = "Pilih jam" }: { value?: string; onChange: (v: string | undefined) => void; label?: string; kosong?: string }) {
  // jam lama yang tidak tepat kelipatan 15 menit tetap tampil
  const opsi = value && !JAM.includes(value) ? [...JAM, value].sort() : JAM;
  return (
    <select aria-label={label} className={inputCls} value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)}>
      <option value="">{kosong}</option>
      {opsi.map((j) => (
        <option key={j} value={j}>
          {j.replace(":", ".")}
        </option>
      ))}
    </select>
  );
}
