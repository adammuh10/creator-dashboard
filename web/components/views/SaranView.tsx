"use client";
import { useMemo, useState } from "react";
import { Card } from "../ui/Card";
import { CountUp } from "../ui/CountUp";
import { Delta } from "../ui/Delta";
import { Filters, PageHeader } from "./PageHeader";
import { SaranCard } from "./SaranCard";
import { range } from "@/lib/data";
import { dateOf, hasData } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { platformsOf } from "@/lib/data";
import { EmptyData } from "./EmptyData";
import { compact, pct, shortDate, plus } from "@/lib/format";
import { ringkasanMinggu, saranBasis, saranMingguIni, type Kategori } from "@/lib/insights";
import { useLocal } from "@/lib/store";
import { PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";

export function SaranView() {
  const { platform } = usePrefs();
  const { ds } = useData();
  const all = useMemo(() => saranMingguIni(platform), [platform, ds]);
  const week = useMemo(() => ringkasanMinggu(platform), [platform, ds]);
  const [kat, setKat] = useState<Kategori | "Semua">("Semua");
  const [done, setDone] = useLocal<Record<string, boolean>>("saran-done", {});
  const basis = useMemo(() => saranBasis(platform), [platform, ds]);
  const cats = ["Semua", ...Array.from(new Set(all.map((s) => s.kategori)))] as (Kategori | "Semua")[];
  const list = kat === "Semua" ? all : all.filter((s) => s.kategori === kat);
  const r = range(7);
  const doneCount = all.filter((s) => done[s.id]).length;

  if (!hasData(platformsOf(platform)))
    return (
      <>
        <PageHeader title="Saran minggu ini" sub="Saran dihitung dari data impormu." />
        <Filters period={false} />
        <EmptyData />
      </>
    );

  return (
    <>
      <PageHeader title="Saran minggu ini" sub={basis.all ? `Dihitung dari ${basis.posts.length} postingan terakhirmu, karena 90 hari terakhir belum cukup postingan.` : `${shortDate(dateOf(r.start))} – ${shortDate(dateOf(r.end))} · dibuat dari angka insight-mu, bukan tebakan.`} />
      <Filters period={false} />

      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <p className="text-[12.5px] text-ink-2">Minggu ini</p>
          <p className="mt-1 text-[15px] font-semibold leading-snug">{week.kalimat}</p>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div>
              <p className="text-[12px] text-ink-2">Views</p>
              <CountUp value={week.cur.views} format={compact} className="text-[22px] font-bold" />
              {week.prev.views > 0 && <div><Delta value={week.d} label="vs minggu lalu" /></div>}
            </div>
            <div>
              <p className="text-[12px] text-ink-2">Followers baru</p>
              <CountUp value={week.cur.netFollowers} format={plus} className="text-[22px] font-bold" />
            </div>
            <div>
              <p className="text-[12px] text-ink-2">Postingan</p>
              <CountUp value={week.cur.posts} format={(n) => `${Math.round(n)}`} className="text-[22px] font-bold" />
            </div>
          </div>
          {week.best && (
            <p className="mt-3 text-[12.5px] text-ink-2">
              Terbaik: <span className="font-semibold text-ink">{week.best.title}</span> ({PLATFORM_LABEL[week.best.platform]}, {compact(week.best.views)} views)
            </p>
          )}
        </Card>
        {all.length > 0 && <Card>
          <p className="text-[12.5px] text-ink-2">Progres saran</p>
          <p className="mt-1 text-[22px] font-bold">
            {doneCount}/{all.length} <span className="text-[13px] font-medium text-ink-2">dilakukan</span>
          </p>
          <div className="mt-3 h-2.5 rounded-full bg-line/60">
            <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${(doneCount / Math.max(1, all.length)) * 100}%` }} />
          </div>
          <p className="mt-3 text-[12px] text-ink-2">Saran diperbarui setiap kamu impor data baru. Engagement minggu ini {pct(week.er)}.</p>
        </Card>}
      </div>

      {cats.length > 2 && <div className="scroll-x -mx-4 mt-4 flex gap-2 px-4 sm:mx-0 sm:px-0">
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setKat(c)}
            aria-pressed={kat === c}
            className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-[12.5px] font-medium ${kat === c ? "border-accent bg-accent text-on-accent" : "border-line bg-card text-ink-2 hover:text-ink"}`}
          >
            {c}
          </button>
        ))}
      </div>}

      {!all.length && <p className="mt-3 rounded-2xl border border-line bg-card p-4 text-[14px] text-ink">Belum ada pola yang cukup kuat untuk dijadikan saran. Saran butuh minimal 3 postingan; impor file Content terbaru supaya polanya terbaca.</p>}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {list.map((s, i) => (
          <SaranCard key={s.id} s={s} i={i} done={!!done[s.id]} onDone={() => setDone({ ...done, [s.id]: !done[s.id] })} />
        ))}
      </div>
      <p className="mt-4 text-[12px] text-ink-2">Saran dihitung dari pola di datamu. Hasil tiap konten tetap bisa berbeda.</p>
    </>
  );
}
