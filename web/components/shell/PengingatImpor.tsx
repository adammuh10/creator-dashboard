"use client";
// Pengingat impor mingguan di dalam dashboard (diatur di Akun → Notifikasi & tampilan).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useLocal } from "@/lib/store";

export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export type Notif = { aktif?: boolean; hari: string; jam: string };
export const NOTIF_AWAL: Notif = { aktif: true, hari: "Senin", jam: "08.00" };

/** Waktu jadwal terakhir yang sudah lewat (hari & jam pilihan pada minggu ini atau minggu lalu). */
export function jadwalTerakhir(n: Notif, now = new Date()) {
  const [h, m] = n.jam.split(".").map(Number);
  const t = new Date(now);
  t.setHours(h || 0, m || 0, 0, 0);
  const selisih = (now.getDay() - Math.max(0, HARI.indexOf(n.hari)) + 7) % 7;
  t.setDate(t.getDate() - selisih);
  if (t > now) t.setDate(t.getDate() - 7);
  return t;
}

export function PengingatImpor() {
  const [n] = useLocal<Notif>("notif", NOTIF_AWAL);
  const [tutup, setTutup, siap] = useLocal<string>("notif-tutup", "");
  const path = usePathname() ?? "";
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 10 * 60_000);
    return () => clearInterval(t);
  }, []);
  // pengguna baru: pengingat pertama muncul di jadwal berikutnya, bukan langsung saat pertama buka
  useEffect(() => {
    if (siap && !tutup) setTutup(new Date().toISOString());
  }, [siap, tutup, setTutup]);
  if (!now || !siap || !tutup || n.aktif === false || path.startsWith("/impor")) return null;
  const jadwal = jadwalTerakhir(n, now);
  if (Date.parse(tutup) >= jadwal.getTime()) return null;
  const selesai = () => setTutup(new Date().toISOString());
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-[var(--accent)] bg-accent-soft px-3 py-2 text-[13px] text-ink">
      <p className="min-w-[200px] flex-1"><b>Waktunya impor data minggu ini.</b> Upload screenshot atau file terbaru supaya grafik dan saranmu tetap baru.</p>
      <button type="button" onClick={selesai} className="rounded-lg px-2 py-1 font-semibold text-ink-2 hover:bg-card">Nanti</button>
      <Link href="/impor" onClick={selesai} className="rounded-lg bg-[var(--btn)] px-3 py-1.5 font-semibold text-[var(--on-btn)]">Impor sekarang</Link>
    </div>
  );
}
