"use client";
import { Icon } from "../ui/Icon";
import { useEffect, type ReactNode } from "react";
import { PLATFORM_LABEL } from "@/lib/platforms";
import { useData } from "@/lib/data-context";
import { platformsOf, postsIn, totals } from "@/lib/data";
import { periodeUntuk } from "@/lib/ringkas";
import { dateOf } from "@/lib/dataset";
import { dateY } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import type { Period, Platform, PlatformFilter } from "@/lib/types";
import { Segmented } from "../ui/Segmented";
import { Coretan, Lambang, type JenisLambang } from "../ui/Lambang";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { hariDalam, useBahasa, useT } from "@/lib/i18n";

const LAMBANG: JenisLambang[] = ["ringkasan", "saran", "postingan", "audiens", "tugas", "ide", "cuan", "laporan", "impor", "akun"];

/** Tautan kembali ke Pengaturan, untuk halaman Akun dan Apa yang baru. */
export function KePengaturan() {
  const t = useT();
  return (
    <Link href="/pengaturan" className="mb-2 inline-block text-[13px] font-semibold text-link">
      {t("← Pengaturan")}
    </Link>
  );
}

export function PageHeader({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  const t = useT();
  const s1 = usePathname().split("/")[1];
  const seg = (["pengaturan", "rilis"].includes(s1) ? "akun" : s1) as JenisLambang;
  const j = LAMBANG.includes(seg) ? seg : null;
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3 lg:mb-5">
      <div className="flex min-w-0 items-start gap-3 sm:gap-4">
        {j && <Lambang j={j} className="lambang-judul mt-0.5 h-12 w-12 sm:h-14 sm:w-14" />}
        <div className="min-w-0">
          <h1 className="font-display relative w-fit text-[26px] font-bold leading-tight sm:text-[32px]">
            {t(title)}
            <Coretan className="absolute -bottom-1.5 left-0 h-2.5 w-[min(100%,140px)]" />
          </h1>
          {sub && <p className="mt-2 max-w-2xl text-[13.5px] text-on-page-2">{typeof sub === "string" ? t(sub) : sub}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

/** Filter global: satu baris di atas semua grafik. Satu platform sekali lihat (TikTok atau
 *  Instagram; YouTube hanya muncul kalau ada datanya), supaya isi kartu bisa spesifik. */
export function Filters({ period = true, ringkasan = false }: { period?: boolean; /** Ringkasan: ada pilihan Gabungan, periode mengikuti aplikasinya, tanpa "Semua" */ ringkasan?: boolean }) {
  const { period: p, setPeriod, autoPeriod, periodPicked, platform, setPlatform } = usePrefs();
  const t = useT();
  const { bahasa } = useBahasa();
  const { ds } = useData();
  const URUT: Platform[] = ["tiktok", "instagram", "youtube"];
  const list = URUT.filter((x) => ds.platforms.includes(x));
  const gabung = ringkasan && list.length > 1;
  // periode sama dengan pilihan di TikTok Studio / Instagram Insights, supaya angka screenshot langsung cocok
  const periods: { value: Period; label: string }[] = [
    ...periodeUntuk(platform).map((n) => ({ value: n, label: hariDalam(bahasa, n) })),
    ...(!ringkasan && ds.days > 365 ? [{ value: ds.days, label: t("Semua") }] : []),
  ];
  const valid = periods.some((o) => o.value === p);
  useEffect(() => {
    if (list.length && ((platform === "all" && !gabung) || (platform !== "all" && !list.includes(platform)))) setPlatform(list[0]);
    // periode tidak ada di platform ini (mis. 28 hari saat pindah ke Instagram): pakai yang terdekat
    if (!valid) autoPeriod(periods.reduce((a, o) => (Math.abs(o.value - p) < Math.abs(a.value - p) ? o : a), periods[0]).value);
  }, [platform, list, setPlatform, p, valid, autoPeriod, gabung, periods]);
  const opts: { value: PlatformFilter; label: string }[] = [
    ...list.map((x) => ({ value: x, label: PLATFORM_LABEL[x] })),
    ...(gabung ? [{ value: "all" as PlatformFilter, label: t("Gabungan") }] : []),
  ];

  // Periode yang dipilih kosong padahal ada data lebih lama: beri tahu dan tawarkan periode yang pas
  let kosong: { last: string; ago: number; to: { value: Period; label: string } } | null = null;
  // "kosong" = tidak ada postingan DAN tidak ada views per hari (Instagram tidak punya views per hari, jadi views 0 saja belum berarti kosong)
  if (period && !ringkasan && valid && !ds.demo && postsIn(p, platform).length === 0 && totals(p, platform).views === 0) {
    const ps = platformsOf(platform);
    const lastDay = Math.max(-1, ...ds.posts.filter((x) => ps.includes(x.platform)).map((x) => x.day));
    if (lastDay >= 0) {
      const ago = ds.days - 1 - lastDay;
      const to = periods.find((o) => o.value > ago);
      if (to) kosong = { last: dateY(dateOf(lastDay)), ago, to };
    }
  }

  // Belum memilih periode sendiri: langsung tampilkan periode terkecil yang ada datanya
  const autoTo = kosong && !periodPicked ? kosong.to.value : null;
  useEffect(() => {
    if (autoTo) autoPeriod(autoTo);
  }, [autoTo, autoPeriod]);
  if (autoTo) kosong = null;

  return (
    <div className="mb-4 lg:mb-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {opts.length > 1 && <Segmented<PlatformFilter> label={t("Platform")} value={opts.some((o) => o.value === platform) ? platform : opts[0].value} onChange={setPlatform} options={opts} />}
        {period && <Segmented<Period> label={t("Periode")} value={valid ? p : periods[0].value} onChange={setPeriod} options={periods} />}
      </div>
      {kosong && (
        <div role="status" className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-card px-3 py-2.5 text-[13px]">
          <span className="flex-1">
            Belum ada postingan dalam {periods.find((o) => o.value === p)?.label.toLowerCase()} terakhir. Postingan terbarumu <b>{kosong.last}</b> ({kosong.ago} hari lalu).
          </span>
          <button onClick={() => setPeriod(kosong.to.value)} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--on-btn)]">
            <Icon name="arrow" className="h-4 w-4 shrink-0" />Lihat {kosong.to.label === "Semua" ? "semua data" : kosong.to.label}
          </button>
        </div>
      )}
    </div>
  );
}
