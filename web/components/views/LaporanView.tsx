"use client";

// Rapor: angka per platform persis seperti TikTok Studio / Instagram Insights (screenshot, sinkron, file ekspor),
// dibanding periode sebelumnya. Tidak ada nilai/rumus buatan (ER, kelipatan median, skor).
import Link from "next/link";
import { useMemo, useState } from "react";
import { ChartCard } from "../charts/ChartCard";
import { StackedArea } from "../charts/StackedArea";
import { Card, CardHead } from "../ui/Card";
import { Delta } from "../ui/Delta";
import { btnCls } from "../ui/Modal";
import { Sampul } from "../ui/Sampul";
import { Segmented } from "../ui/Segmented";
import { Filters, PageHeader } from "./PageHeader";
import { EmptyData } from "./EmptyData";
import { MediaKit } from "./MediaKit";
import { LaporanKampanye } from "./LaporanKampanye";
import { KenapaKosong } from "./SumberData";
import { BARIS } from "./DataPeriode";
import { DEALS, type Deal } from "@/lib/cuan";
import { cakupan, platformsOf, postsIn, seriesByDay } from "@/lib/data";
import { DS, dateOf, hasData } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth";
import { useLocal } from "@/lib/store";
import { cetak } from "@/lib/cetak";
import { compact, dateY, num, plusNum, rupiah, singkat } from "@/lib/format";
import { cuanPeriode } from "@/lib/rapor";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import { rentangPendek } from "@/lib/periode";
import { angkaPlatform, angkaSebelum, jendelaPlatform, labelHari, type Nilai } from "@/lib/ringkas";
import type { Platform } from "@/lib/types";

type Jenis = "rapor" | "mediakit" | "kampanye";

export function LaporanView() {
  const { ds } = useData();
  const [jenis, setJenis] = useState<Jenis>("rapor");
  if (!hasData(ds.platforms))
    return (
      <>
        <PageHeader title="Laporan" sub="Rapor performa, media kit, dan laporan kampanye dari data impormu." />
        <EmptyData />
      </>
    );
  return (
    <>
      <PageHeader title="Laporan" sub="Rapor untuk dirimu sendiri, media kit untuk calon brand, dan laporan hasil untuk brand yang sudah bayar.">
        <button className={btnCls} onClick={() => cetak({ rapor: "Rapor performa", mediakit: "Media kit", kampanye: "Laporan kampanye" }[jenis])}>Unduh PDF</button>
      </PageHeader>
      <div className="scroll-x -mx-1 mb-4 px-1 pb-1">
        <Segmented<Jenis>
          label="Jenis laporan"
          value={jenis}
          onChange={setJenis}
          options={[
            { value: "rapor", label: "Rapor performa" },
            { value: "mediakit", label: "Media kit" },
            { value: "kampanye", label: "Laporan kampanye" },
          ]}
        />
      </div>
      {jenis === "rapor" && <RaporView />}
      {jenis === "mediakit" && <MediaKit />}
      {jenis === "kampanye" && <LaporanKampanye />}
    </>
  );
}

/* ---------------- Rapor ---------------- */
const tulis = (n: Nilai, minus?: boolean) => (n.bulat ? (minus && n.v > 0 ? "+" : "") + singkat(n.v) : minus ? plusNum(n.v) : num(n.v));
const sebanding = (a: Nilai, b: Nilai) => !a.bulat && !b.bulat && (a.ikut ?? []).join() === (b.ikut ?? []).join();

function TabelPlatform({ p, period }: { p: Platform; period: number }) {
  const { periode } = useData();
  const w = jendelaPlatform(p, period, periode);
  const a = angkaPlatform(p, periode, w);
  const prev = angkaSebelum(p, periode, w, a);
  const baris = p === "tiktok" || p === "instagram" ? BARIS[p] : [];
  const ada = baris.filter((b) => a[b.k]);
  const nPost = postsIn(period, p, 0, w.e).length;
  return (
    <Card className="!p-0">
      <div className="flex items-center gap-2 p-4 pb-1 sm:p-5 sm:pb-1">
        <span className="h-3 w-3 rounded-full" style={{ background: PLATFORM_COLOR[p] }} />
        <h3 className="text-[15px] font-semibold">{PLATFORM_LABEL[p]}</h3>
        <span className="text-[12px] text-ink-2">{rentangPendek(w)}</span>
      </div>
      {ada.length ? (
        <table className="tbl">
          <thead>
            <tr>
              <th>Metrik</th>
              <th className="num">Sekarang</th>
              <th className="num hidden sm:table-cell">Sebelumnya</th>
              <th className="num">Perubahan</th>
            </tr>
          </thead>
          <tbody>
            {ada.map((b) => {
              const n = a[b.k]!;
              const q = prev[b.k];
              const bisa = !!q && sebanding(n, q);
              // angka yang bisa minus (pengikut neto): tulis selisihnya, persen dari angka minus membingungkan
              const g = bisa && !b.minus && q!.v ? (n.v - q!.v) / Math.abs(q!.v) : undefined;
              return (
                <tr key={b.k}>
                  <td className="font-medium">{b.label}</td>
                  <td className="num text-[13.5px] font-bold">{tulis(n, b.minus)}</td>
                  <td className="num hidden text-ink-2 sm:table-cell">{q ? tulis(q, b.minus) : "–"}</td>
                  <td className="num">{g !== undefined ? <Delta value={g} label="" /> : bisa && b.minus ? <span className="tnum font-semibold">{plusNum(n.v - q!.v)}</span> : <span className="text-ink-2">–</span>}</td>
                </tr>
              );
            })}
            <tr>
              <td className="font-medium">Postingan diunggah</td>
              <td className="num text-[13.5px] font-bold">{num(nPost)}</td>
              <td className="num hidden text-ink-2 sm:table-cell">{num(postsIn(period, p, 1, w.e).length)}</td>
              <td className="num text-ink-2">–</td>
            </tr>
          </tbody>
        </table>
      ) : (
        <p className="m-4 rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2 sm:m-5">
          Belum ada angka {PLATFORM_LABEL[p]} untuk {labelHari(period)} ini. Upload screenshot periode yang sama di <Link href="/impor" className="font-semibold text-link">Impor</Link>.
        </p>
      )}
      <p className="px-4 pb-4 text-[11.5px] text-ink-2 sm:px-5">Angka ditulis seperti di aplikasinya. Perubahan hanya dihitung kalau kedua angka ditulis lengkap (bukan &quot;rb&quot;).</p>
    </Card>
  );
}

function RaporView() {
  const { ds } = useData();
  const { demo } = useAuth();
  const { period, platform } = usePrefs();
  const [deals] = useLocal<Deal[]>("deals", demo ? DEALS : []);
  const ps = platformsOf(platform);
  const { periode } = useData();
  const D = useMemo(() => {
    // akhir = tanggal akhir periode yang dipakai tabel (dari screenshot / data terbaru), supaya grafik dan tabel sama rentangnya
    const akhir = Math.min(ds.days - 1, Math.max(...ps.map((p) => jendelaPlatform(p, period, periode).e)));
    const posts = postsIn(period, platform, 0, akhir);
    const cov = cakupan("views", period, platform, 0, akhir);
    return {
      top: [...posts].sort((x, y) => y.views - x.views).slice(0, 5),
      line: cov.status === "kosong" ? null : seriesByDay(period, platform, "views", akhir),
    };
  }, [period, platform, ds, periode]);
  const cuan = useMemo(() => cuanPeriode(deals, period), [deals, period]);
  const hari = labelHari(period);

  return (
    <>
      <Filters ringkasan />
      <div className="print-area space-y-3">
        <div className={`grid gap-3 ${ps.length > 1 ? "lg:grid-cols-2" : ""}`}>
          {ps.map((p) => (
            <TabelPlatform key={p} p={p} period={period} />
          ))}
        </div>

        {D.line && D.line.series.length > 0 && (
          <ChartCard title="Views per hari" sub="Dari file ekspor atau sinkron akun" table={{ columns: ["Tanggal", ...D.line.series.map((s) => PLATFORM_LABEL[s.platform])], rows: D.line.labels.map((l, i) => [l, ...D.line!.series.map((s) => ({ v: s.values[i], t: num(s.values[i]) }))]), total: true, warna: [undefined, ...D.line.series.map((s) => PLATFORM_COLOR[s.platform])] }}>
            <StackedArea animKey={`${period}${platform}`} ariaLabel="Views per hari" labels={D.line.labels} format={num} yFormat={compact} series={D.line.series.map((s) => ({ key: s.platform, label: PLATFORM_LABEL[s.platform], color: PLATFORM_COLOR[s.platform], values: s.values }))} />
          </ChartCard>
        )}

        <Card>
          <CardHead title="Postingan teratas" sub={`Views terbanyak, diunggah dalam ${hari} terakhir`} />
          {!D.top.length && <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Belum ada postingan di periode ini. Coba periode yang lebih panjang.</p>}
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {D.top.map((p, i) => (
              <li key={p.id} className="min-w-0">
                <Sampul p={p} className="aspect-[4/5] w-full rounded-xl" fs={11} />
                <p className="mt-1.5 line-clamp-2 text-[12.5px] font-medium leading-snug"><b className="mr-1 text-link">#{i + 1}</b>{p.title}</p>
                <p className="tnum text-[11.5px] text-ink-2">{PLATFORM_LABEL[p.platform]} · {dateY(dateOf(p.day))}</p>
                <p className="tnum text-[11.5px] text-ink-2">{num(p.views)} views · {num(p.likes)} suka · {num(p.comments)} komentar</p>
              </li>
            ))}
          </ol>
        </Card>

        <Card>
          <CardHead title="Cuan periode ini" sub="Dari catatan kerja sama di menu Cuan" />
          {deals.length ? (
            <>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  ["Sudah cair", rupiah(cuan.cair), `${cuan.nCair} deal`],
                  ["Belum dibayar", rupiah(cuan.nunggak), cuan.telat ? `${cuan.telat} telat` : `${cuan.nNunggak} deal`],
                  ["Tayang", String(cuan.tayang), "kerja sama"],
                ].map(([x, y, z], i) => (
                  <div key={x} className={`rounded-xl p-2.5 ${i === 1 && cuan.telat ? "bg-ink text-card" : "bg-hl-soft"}`}>
                    <p className="tnum text-[14px] font-bold leading-tight sm:text-[15px]">{y}</p>
                    <p className="mt-0.5 text-[11px] opacity-75">{x} · {z}</p>
                  </div>
                ))}
              </div>
              {cuan.telat > 0 && <Link href="/cuan" className="mt-2 inline-block text-[13px] font-semibold text-link">Tagih yang telat di menu Cuan →</Link>}
            </>
          ) : (
            <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">
              Catat kerja sama dan invoice di <Link href="/cuan" className="font-semibold text-link">menu Cuan</Link>, nanti pemasukan dan tagihan yang belum dibayar ikut masuk rapor.
            </p>
          )}
        </Card>
        {DS.platforms.length > 0 && <KenapaKosong />}
      </div>
    </>
  );
}
