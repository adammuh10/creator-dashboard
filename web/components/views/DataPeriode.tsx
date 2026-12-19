"use client";
// "Data per periode": semua angka yang dipakai dashboard, per periode (7 hari sampai 1 tahun) dan per hari.
// Angka dihitung dengan lib/ringkas.ts, sumber yang sama dengan Ringkasan, jadi yang tampil di sini = yang tampil di sana.
// Sel kosong bisa diisi, sel yang salah bisa diubah. Isian sendiri disimpan per rentang, tidak menimpa data per hari.
import { useMemo, useState } from "react";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth";
import { DS } from "@/lib/dataset";
import { num, plusNum, singkat } from "@/lib/format";
import type { ImpDaily } from "@/lib/importer";
import { rentangPendek, tambahHari, type AkunKey } from "@/lib/periode";
import { PLATFORM_LABEL } from "@/lib/platforms";
import { ASAL_LABEL, PERIODE_PLATFORM, aturAkhir, angkaPlatform, isiManual, jendelaPlatform, labelHari, type Asal } from "@/lib/ringkas";
import type { Platform } from "@/lib/types";
import { Card, CardHead } from "../ui/Card";
import { Segmented } from "../ui/Segmented";
import { SelEdit } from "../ui/SelEdit";
import { KalenderTanggal } from "../ui/Tanggal";
import { TODAY } from "@/lib/hari";
import { bacaAngkaKetik, lokal } from "@/lib/lokal";

export const BARIS: Record<"tiktok" | "instagram", { k: AkunKey; label: string; minus?: boolean }[]> = {
  // persis kotak angka di TikTok Studio (Ikhtisar, Penonton, Pengikut); TikTok tidak memberi follow/unfollow terpisah
  tiktok: [
    { k: "views", label: "Tayangan postingan" },
    { k: "profileVisits", label: "Tampilan profil" },
    { k: "likes", label: "Suka" },
    { k: "comments", label: "Komentar" },
    { k: "shares", label: "Bagikan" },
    { k: "interactions", label: "Interaksi (suka + komentar + bagikan)" },
    { k: "viewers", label: "Total penonton" },
    { k: "newViewers", label: "Penonton baru" },
    { k: "netFollowers", label: "Pengikut neto", minus: true },
  ],
  instagram: [
    { k: "views", label: "Views" },
    { k: "viewers", label: "Penonton unik" },
    { k: "followerViews", label: "Views dari followers" },
    { k: "nonFollowerViews", label: "Views dari yang belum follow" },
    { k: "interactions", label: "Interaksi (total)" },
    { k: "likes", label: "Suka" },
    { k: "comments", label: "Komentar" },
    { k: "shares", label: "Dibagikan" },
    { k: "saves", label: "Disimpan" },
    { k: "profileVisits", label: "Kunjungan profil" },
    { k: "linkTaps", label: "Klik link bio" },
    { k: "follows", label: "Follow baru" },
    { k: "unfollows", label: "Unfollow" },
    { k: "netFollowers", label: "Followers bersih", minus: true },
  ],
};
const WARNA: Record<Asal, string> = { sinkron: "var(--c4)", screenshot: "var(--c1)", harian: "var(--c3)", turunan: "transparent", manual: "var(--c2)" };
/** Tanda asal angka: bentuknya juga beda (bulat, bulat kosong, kotak), jadi tidak bergantung warna saja. */
const Tanda = ({ a }: { a: Asal }) => (
  <span className={`h-2 w-2 shrink-0 border border-ink/40 ${a === "manual" ? "rounded-[2px]" : "rounded-full"}`} style={{ background: WARNA[a] }} aria-hidden />
);

type KunciHari = "views" | "interactions" | "profileVisits" | "follows" | "unfollows" | "followers";
const KOLOM_HARI: { k: KunciHari; label: string }[] = [
  { k: "views", label: "Views" },
  { k: "interactions", label: "Interaksi" },
  { k: "profileVisits", label: "Kunjungan profil" },
  { k: "follows", label: "Follow" },
  { k: "unfollows", label: "Unfollow" },
  { k: "followers", label: "Total followers" },
];

const baca = (s: string) => {
  const t = s.trim().replace(/−/g, "-").replace(/\s/g, "");
  if (!t) return null;
  if (!/^-?[\d.,]+$/.test(t)) return NaN;
  return Math.round(bacaAngkaKetik(t));
};

/** Satu sel angka: ketuk untuk mengisi atau mengubah. Kosongkan lalu simpan untuk menghapus isianmu. */
function Sel({ v, asal, judul, minus, format, simpan, kunci }: { v?: number; asal?: Asal; judul: string; minus?: boolean; format: (n: number) => string; simpan?: (v: number | null) => void; kunci: boolean }) {
  const [buka, setBuka] = useState(false);
  const [t, setT] = useState("");
  const [salah, setSalah] = useState(false);
  if (buka && simpan)
    return (
      <form
        className="flex min-w-[96px] items-center gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          const n = baca(t);
          if (Number.isNaN(n) || (n !== null && !minus && n < 0)) return setSalah(true);
          simpan(n);
          setBuka(false);
        }}
      >
        <input
          autoFocus
          aria-label={judul}
          aria-invalid={salah}
          inputMode={minus ? "text" : "numeric"}
          className={`tnum w-full min-w-0 rounded-md border bg-page px-1.5 py-0.5 text-right text-[13px] outline-none ${salah ? "border-bad" : "border-line focus:border-ink"}`}
          value={t}
          onChange={(e) => {
            setT(e.target.value);
            setSalah(false);
          }}
          onKeyDown={(e) => e.key === "Escape" && setBuka(false)}
        />
        <button type="submit" className="rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-bold text-page" aria-label="Simpan">✓</button>
      </form>
    );
  if (v === undefined)
    return kunci || !simpan ? (
      <span className="text-ink-2">–</span>
    ) : (
      <button type="button" onClick={() => (setT(""), setSalah(false), setBuka(true))} className="rounded-md border border-dashed border-line px-2 text-[12px] font-semibold text-link hover:bg-hl-soft" aria-label={`Isi ${judul}`}>
        + isi
      </button>
    );
  return (
    <button
      type="button"
      disabled={kunci || !simpan}
      onClick={() => (setT(String(v)), setSalah(false), setBuka(true))}
      className="tnum inline-flex items-center gap-1.5 rounded-md px-1 text-[13px] hover:bg-hl-soft disabled:hover:bg-transparent"
      title={asal ? `${ASAL_LABEL[asal]}${simpan && !kunci ? " · ketuk untuk mengubah" : ""}` : undefined}
      aria-label={`${judul}: ${format(v)}${asal ? `, ${ASAL_LABEL[asal]}` : ""}`}
    >
      {asal && <Tanda a={asal} />}
      {format(v)}
    </button>
  );
}

export function DataPeriode() {
  const { ds, periode, setPeriode, daily, setDaily } = useData();
  const { demo } = useAuth();
  const ada = (["tiktok", "instagram"] as const).filter((p) => ds.platforms.includes(p));
  const pilihan = ada.length ? ada : (["tiktok", "instagram"] as const);
  const [pf, setPf] = useState<"tiktok" | "instagram">(pilihan[0]);
  const platform: "tiktok" | "instagram" = pilihan.includes(pf as never) ? pf : pilihan[0];
  const [mode, setMode] = useState<"periode" | "hari">("periode");
  // HP: satu kolom saja yang tampil (dipilih di atas tabel), supaya tabel tidak perlu digeser ke samping
  const [kolHp, setKolHp] = useState<number | null>(null);
  const [hariHp, setHariHp] = useState<string | null>(null);
  const [nHari, setNHari] = useState(14);

  const kolom = useMemo(
    () =>
      PERIODE_PLATFORM[platform].map((days) => {
        const w = jendelaPlatform(platform as Platform, days, periode);
        return { days, w, a: angkaPlatform(platform as Platform, periode, w) };
      }),
    [platform, periode, ds],
  );

  // per hari: baris mentah dari data tersimpan, terbaru di atas, sampai kemarin
  const kemarin = new Date(Date.now() - 864e5).toLocaleDateString("sv-SE");
  const tanggal = Array.from({ length: nHari }, (_, i) => tambahHari(kemarin, -i));
  const peta = useMemo(() => new Map(daily.filter((d) => d.platform === platform).map((d) => [d.date, d])), [daily, platform]);
  const nilaiHari = (d: ImpDaily | undefined, k: KunciHari) => {
    if (!d) return undefined;
    // baris sinkron akun berisi views 0 sebagai pengisi: itu bukan angka views
    if (k === "views") return d.views > 0 || d.interactions !== undefined || d.profileVisits !== undefined || d.likes !== undefined || d.comments !== undefined || d.shares !== undefined ? d.views : undefined;
    return d[k];
  };
  const simpanHari = (date: string, k: KunciHari) => (v: number | null) =>
    setDaily((l) => {
      const i = l.findIndex((d) => d.platform === platform && d.date === date);
      const lama: ImpDaily = i >= 0 ? l[i] : { platform: platform as Platform, date, views: 0 };
      const baru: ImpDaily = { ...lama };
      if (k === "views") baru.views = v ?? 0;
      else if (v === null) delete baru[k];
      else baru[k] = v;
      return i >= 0 ? l.map((d, j) => (j === i ? baru : d)) : [...l, baru];
    });

  const baris = BARIS[platform];
  const kolAktif = kolom.some((c) => c.days === kolHp) ? kolHp : kolom[0]?.days;
  const hariAktif: string = KOLOM_HARI.some((c) => c.k === hariHp) ? hariHp! : KOLOM_HARI[0].k;
  const pakai = new Set(kolom.flatMap((c) => Object.values(c.a).map((n) => n!.asal)));

  return (
    <div id="data-periode" className="mt-3 scroll-mt-20">
    <Card>
      <CardHead
        title="Data per periode"
        sub={demo ? "Mode demo: hanya bisa dilihat." : "Semua angka yang dipakai Ringkasan. Ada yang kosong? Ketuk “+ isi”. Ada yang salah? Ketuk angkanya. Tanggal tidak sesuai? Ketuk tanggal di atas kolom."}
      />
      <div className="mb-3 flex flex-wrap gap-2">
        {pilihan.length > 1 && <Segmented label="Platform data" value={platform} onChange={(v) => setPf(v)} options={pilihan.map((p) => ({ value: p, label: PLATFORM_LABEL[p] }))} />}
        <Segmented
          label="Tampilan data"
          value={mode}
          onChange={setMode}
          options={[
            { value: "periode", label: "Per periode" },
            { value: "hari", label: "Per hari" },
          ]}
        />
      </div>

      {mode === "periode" ? (
        <>
          {kolom.length > 1 && (
            <div className="mb-2 sm:hidden">
              <Segmented size="sm" label="Periode yang ditampilkan" value={kolom.some((c) => c.days === kolHp) ? kolHp! : kolom[0].days} onChange={setKolHp} options={kolom.map((c) => ({ value: c.days, label: labelHari(c.days) }))} />
            </div>
          )}
          <div className="sm:overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-[13px] sm:w-max sm:min-w-full">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 bg-card pb-2 pr-3 text-left text-[12px] font-medium text-ink-2">Angka</th>
                  {kolom.map((c) => (
                    <th key={c.days} className={`min-w-[92px] pb-2 pl-3 text-right align-bottom ${c.days !== kolAktif ? "max-sm:hidden" : ""}`}>
                      <span className="block text-[12.5px] font-semibold">{labelHari(c.days)}</span>
                      {demo ? (
                        <span className="block whitespace-nowrap text-[12px] font-normal text-ink-2 sm:text-[10.5px]">{rentangPendek(c.w)}</span>
                      ) : (
                        <SelEdit
                          label={`Tanggal akhir ${labelHari(c.days)}`}
                          lebar={288}
                          kanan
                          tombolCls="block w-full cursor-pointer whitespace-nowrap text-right text-[12px] font-normal text-ink-2 underline decoration-dotted underline-offset-2 hover:text-ink sm:text-[10.5px]"
                          isi={<>{rentangPendek(c.w)} ✎</>}
                        >
                          {(tutup) => (
                            <KalenderTanggal
                              value={c.w.end}
                              max={TODAY}
                              bolehKosong={false}
                              onPilih={(iso) => {
                                if (iso) setPeriode((l) => aturAkhir(l, platform as Platform, c.w, iso));
                                tutup();
                              }}
                            />
                          )}
                        </SelEdit>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {baris.map((b, i) => (
                  <tr key={b.k} className={i % 2 ? "" : "bg-hl-soft/40"}>
                    <th scope="row" className={`sticky left-0 z-10 w-[118px] min-w-[118px] py-1.5 pr-2 text-left text-[12px] font-medium leading-tight sm:w-auto sm:text-[12.5px] ${i % 2 ? "bg-card" : "bg-[color-mix(in_oklab,var(--hl-soft)_40%,var(--card))]"}`}>
                      {b.label}
                    </th>
                    {kolom.map((c) => {
                      const n = c.a[b.k];
                      return (
                        <td key={c.days} className={`py-1.5 pl-3 text-right ${c.days !== kolAktif ? "max-sm:hidden" : ""}`}>
                          <Sel
                            v={n?.v}
                            asal={n?.asal}
                            judul={`${b.label} ${labelHari(c.days)}`}
                            minus={b.minus}
                            format={n?.bulat ? (x) => (b.minus && x > 0 ? "+" : "") + singkat(x) : b.minus ? plusNum : num}
                            kunci={demo}
                            simpan={(v) => setPeriode((l) => isiManual(l, platform as Platform, c.w, b.k, v))}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-ink-2">
            {(Object.keys(WARNA) as Asal[])
              .filter((x) => pakai.has(x) || x === "manual")
              .map((x) => (
                <li key={x} className="flex items-center gap-1.5">
                  <Tanda a={x} />
                  {ASAL_LABEL[x]}
                </li>
              ))}
          </ul>
          {platform === "tiktok" && kolom.some((c) => !c.a.likes) && daily.some((d) => d.platform === "tiktok" && d.profileVisits !== undefined && d.likes === undefined) && (
            <p className="mt-2 rounded-xl bg-hl-soft px-3 py-2 text-[12.5px] text-ink">
              Suka, komentar, dan bagikan per hari belum tersimpan dari file Overview yang kamu upload sebelum 11 Des (totalnya ada di baris Interaksi). Upload ulang file Overview 365 hari dari TikTok Studio sekali saja, barisnya langsung terisi.
            </p>
          )}
          <p className="mt-2 text-[12px] text-ink-2">
            Tanggal tiap kolom mengikuti data terbarumu. Angka yang kamu isi dipakai untuk rentang itu saja dan tidak mengubah angka per hari. Kosongkan lalu tekan ✓ untuk menghapus isianmu.
          </p>
        </>
      ) : (
        <>
          <div className="mb-2 sm:hidden">
            <Segmented size="sm" label="Angka yang ditampilkan" value={hariAktif} onChange={setHariHp} options={KOLOM_HARI.map((c) => ({ value: c.k as string, label: c.label }))} />
          </div>
          <div className="sm:overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-[13px] sm:w-max sm:min-w-full">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 bg-card pb-2 pr-3 text-left text-[12px] font-medium text-ink-2">Tanggal</th>
                  {KOLOM_HARI.map((c) => (
                    <th key={c.k} className={`min-w-[88px] pb-2 pl-3 text-right text-[12px] font-semibold ${c.k !== hariAktif ? "max-sm:hidden" : ""}`}>{c.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tanggal.map((t, i) => {
                  const d = peta.get(t);
                  const tg = new Date(t + "T00:00:00Z").toLocaleDateString(lokal(), { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
                  return (
                    <tr key={t} className={i % 2 ? "" : "bg-hl-soft/40"}>
                      <th scope="row" className={`sticky left-0 z-10 whitespace-nowrap py-1.5 pr-3 text-left text-[12.5px] font-medium ${i % 2 ? "bg-card" : "bg-[color-mix(in_oklab,var(--hl-soft)_40%,var(--card))]"}`}>{tg}</th>
                      {KOLOM_HARI.map((c) => (
                        <td key={c.k} className={`py-1.5 pl-3 text-right ${c.k !== hariAktif ? "max-sm:hidden" : ""}`}>
                          <Sel v={nilaiHari(d, c.k)} judul={`${c.label} ${tg}`} format={num} kunci={demo} simpan={simpanHari(t, c.k)} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {nHari < 365 && (
              <button type="button" onClick={() => setNHari((n) => Math.min(365, n + 30))} className="rounded-lg border border-line px-3 py-1.5 text-[12.5px] font-semibold hover:bg-hl-soft">
                Tampilkan 30 hari sebelumnya
              </button>
            )}
            <p className="text-[12px] text-ink-2">
              {platform === "instagram" ? "Instagram tidak membagikan angka per hari lewat file. Isi di sini kalau kamu mencatatnya sendiri, atau isi totalnya di tab Per periode." : "Angka per hari dari file Overview TikTok Studio. Hari yang kosong bisa kamu isi sendiri."}
            </p>
          </div>
        </>
      )}
      {!DS.platforms.length && <p className="mt-2 text-[12px] text-ink-2">Belum ada data. Impor file atau screenshot dulu, atau isi angkanya langsung di tabel ini.</p>}
    </Card>
    </div>
  );
}
