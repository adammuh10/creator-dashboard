"use client";
// Pengaturan: bahasa, tampilan, lalu tautan ke Akun dan Apa yang baru (dulu ada di menu utama).
import Link from "next/link";
import { BAHASA, useBahasa, useT } from "@/lib/i18n";
import { VERSI, useRilisBaru } from "@/lib/rilis";
import { ThemePicker } from "../shell/ThemePicker";
import { Card, CardHead } from "../ui/Card";
import { Icon } from "../ui/Icon";
import { PageHeader } from "./PageHeader";
import { useTur } from "../shell/Tur";
import { PilihMataUang } from "./PilihMataUang";

export function PengaturanView() {
  const t = useT();
  const { bahasa, setBahasa } = useBahasa();
  const baru = useRilisBaru();
  const tur = useTur();
  const baris = [
    { href: "/akun", icon: "user", judul: t("Akun"), sub: t("Profil, keamanan, privasi, unduh atau hapus data"), kanan: null },
    {
      href: "/rilis",
      icon: "gift",
      judul: t("Apa yang baru"),
      sub: t("Riwayat perubahan aplikasi"),
      kanan: baru ? <span className="rounded-md bg-accent px-1.5 py-0.5 text-[10.5px] font-semibold text-on-accent">{t("baru")}</span> : <span className="text-[12px] text-ink-2">v{VERSI}</span>,
    },
    { href: "/pengaturan/masukan", icon: "chat", judul: t("Saran & ulasan"), sub: t("Kirim saran, lapor bug, atau beri bintang"), kanan: null },
  ];
  return (
    <>
      <PageHeader title="Pengaturan" sub="Bahasa, mata uang, tampilan, akun, catatan rilis, serta saran & ulasan." />
      <Card>
        <ul className="divide-y divide-line">
          {baris.map((b) => (
            <li key={b.href}>
              <Link href={b.href} className="flex items-center gap-3 py-3 hover:opacity-80">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-hl-soft text-hl">
                  <Icon name={b.icon} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold">{b.judul}</span>
                  <span className="block text-[12.5px] text-ink-2">{b.sub}</span>
                </span>
                {b.kanan}
                <Icon name="arrow" className="h-4 w-4 shrink-0 text-ink-2" />
              </Link>
            </li>
          ))}
          <li>
            <button type="button" onClick={tur.mulai} className="flex w-full items-center gap-3 py-3 text-left hover:opacity-80">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-hl-soft text-hl">
                <Icon name="spark" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold">{t("Tur fitur")}</span>
                <span className="block text-[12.5px] text-ink-2">{t("Lihat lagi pengenalan semua fitur")}</span>
              </span>
              <span className="rounded-lg border border-line px-2.5 py-1 text-[12px] font-semibold">{t("Mulai tur")}</span>
            </button>
          </li>
        </ul>
      </Card>
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
        <div className="space-y-3">
        <Card>
          <CardHead title={t("Bahasa")} />
          <div role="radiogroup" aria-label={t("Bahasa")} className="space-y-2">
            {BAHASA.map((b) => (
              <label key={b.v} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${bahasa === b.v ? "border-accent bg-accent-soft" : "border-line hover:bg-hl-soft"}`}>
                <input type="radio" name="bahasa" className="h-4 w-4 accent-[var(--accent)]" checked={bahasa === b.v} onChange={() => setBahasa(b.v)} />
                <span>
                  <span className="block text-[14px] font-semibold">{b.label}</span>
                  <span className="block text-[12px] text-ink-2">{b.ket}</span>
                </span>
              </label>
            ))}
          </div>
          {bahasa !== "id" && <p className="mt-3 rounded-xl bg-hl-soft p-3 text-[12.5px] text-ink-2">{t("Menu, judul halaman, dan Ringkasan sudah diterjemahkan. Penjelasan di halaman lain masih dalam Bahasa Indonesia dan diterjemahkan bertahap.")}</p>}
        </Card>
        <PilihMataUang />
        </div>
        <Card>
          <CardHead title={t("Tampilan")} sub={t("Mode, gaya, dan warna")} />
          <ThemePicker />
        </Card>
      </div>
    </>
  );
}
