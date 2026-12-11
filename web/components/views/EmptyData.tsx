"use client";
import { Icon } from "../ui/Icon";
import { IlSambung } from "../ui/Ilustrasi";
import Link from "next/link";

/** Tampil saat pengguna belum mengimpor data apa pun (atau untuk platform yang dipilih). */
export function EmptyData({ title = "Belum ada data", platformName }: { title?: string; platformName?: string }) {
  return (
    <section className="rounded-3xl border border-line bg-card p-6 text-center text-ink sm:p-10">
      <IlSambung className="mx-auto h-28 w-40" />
      <h2 className="font-display mt-3 text-[26px] font-bold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-[14.5px] text-ink-2">
        {platformName ? `Belum ada data ${platformName}. ` : ""}Hubungkan akun TikTok atau Instagram, atau upload file ekspor insight. Grafik, saran, dan laporan akan terisi otomatis dari datamu.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Link href="/impor" className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--btn)] px-4 py-2 text-[13.5px] font-semibold text-[var(--on-btn)]">
          <Icon name="link" className="h-4 w-4 shrink-0" />Hubungkan akun
        </Link>
        <Link href="/impor" className="rounded-xl border border-line px-4 py-2 text-[13.5px] font-semibold hover:border-accent">
          Upload file ekspor
        </Link>
      </div>
    </section>
  );
}
