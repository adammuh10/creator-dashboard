"use client";
// "Apa yang bikin penonton bergerak": komentar, bagikan, dan simpan (Instagram) per 1.000 views,
// per topik (atau per format). Dihitung dari total, jadi satu video viral tidak mendominasi.
import { motion, useReducedMotionConfig } from "motion/react";
import { sum } from "@/lib/data";
import type { Post } from "@/lib/types";
import { Card, CardHead } from "../ui/Card";
import { Insight } from "../ui/Insight";
import { koma } from "@/lib/lokal";

type Baris = { label: string; n: number; komentar: number; bagikan: number; simpan: number | null };
export type HasilRespon = { rows: Baris[]; base: Baris; kunci: "topik" | "format"; nPost: number; adaSimpan: boolean };

const MIN = 3;
const per1k = (ps: Post[], f: (p: Post) => number) => (sum(ps, f) / Math.max(1, sum(ps, (p) => p.views))) * 1000;
const baris = (label: string, ps: Post[]): Baris => {
  const ig = ps.filter((p) => p.platform === "instagram");
  return {
    label,
    n: ps.length,
    komentar: per1k(ps, (p) => p.comments),
    bagikan: per1k(ps, (p) => p.shares),
    simpan: ig.length ? per1k(ig, (p) => p.saves) : null,
  };
};
export const satuDesimal = (x: number) => (x >= 100 ? String(Math.round(x)) : x.toFixed(1).replace(".", koma()));

export function responPer1000(all: Post[]): HasilRespon {
  const posts = all.filter((p) => p.views > 0);
  const adaSimpan = posts.some((p) => p.platform === "instagram" && p.saves > 0);
  const kosong: HasilRespon = { rows: [], base: baris("Semua", posts), kunci: "topik", nPost: posts.length, adaSimpan };
  const grup = (key: (p: Post) => string) => {
    const m = new Map<string, Post[]>();
    for (const p of posts) m.set(key(p), [...(m.get(key(p)) ?? []), p]);
    return [...m.entries()].filter(([, ps]) => ps.length >= MIN).sort((a, b) => b[1].length - a[1].length).slice(0, 6);
  };
  const topik = grup((p) => p.topic);
  const format = grup((p) => p.format);
  const pakai = topik.length >= 2 ? { g: topik, kunci: "topik" as const } : format.length >= 2 ? { g: format, kunci: "format" as const } : null;
  if (!pakai) return kosong;
  return { ...kosong, kunci: pakai.kunci, rows: pakai.g.map(([l, ps]) => baris(l, ps)) };
}

function Sel({ v, max, top, delay }: { v: number | null; max: number; top: boolean; delay: number }) {
  const reduce = useReducedMotionConfig();
  if (v === null) return <td className="py-1.5 pl-2 text-right text-ink-2">–</td>;
  return (
    <td className="py-1.5 pl-2 align-middle">
      <span className={`tnum block text-right text-[13px] ${top ? "font-bold text-ink" : "text-ink-2"}`}>{satuDesimal(v)}</span>
      <span className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-hl-soft">
        <motion.span
          className="block h-full rounded-full"
          style={{ background: top ? "var(--c1)" : "var(--c3)" }}
          initial={reduce ? false : { width: 0 }}
          animate={{ width: `${max > 0 ? Math.max(3, (v / max) * 100) : 0}%` }}
          transition={{ duration: 0.6, delay }}
        />
      </span>
    </td>
  );
}

export function Respon({ r, animKey, className = "lg:col-span-7" }: { r: HasilRespon; animKey: string; className?: string }) {
  const kol: { k: "komentar" | "bagikan" | "simpan"; label: string }[] = [
    { k: "komentar", label: "Komentar" },
    { k: "bagikan", label: "Dibagikan" },
    ...(r.adaSimpan ? [{ k: "simpan" as const, label: "Disimpan (IG)" }] : []),
  ];
  const nilai = (b: Baris, k: (typeof kol)[number]["k"]) => b[k];
  const juara = (k: (typeof kol)[number]["k"]) => {
    const xs = r.rows.filter((b) => (nilai(b, k) ?? 0) > 0);
    return xs.length ? xs.reduce((a, b) => ((nilai(b, k) ?? 0) > (nilai(a, k) ?? 0) ? b : a)) : null;
  };
  const jb = juara("bagikan");
  const jk = juara("komentar");
  const js = r.adaSimpan ? juara("simpan") : null;
  const kali = (a: number, b: number) => (b > 0 ? `${(a / b).toFixed(1).replace(".", koma())}×` : "");
  return (
    <Card className={`min-w-0 ${className}`}>
      <CardHead
        title="Apa yang bikin penonton bergerak"
        sub={`Per 1.000 views, per ${r.kunci}, dari ${r.nPost} postingan. Angka terbesar di tiap kolom ditebalkan.`}
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[320px] text-[12.5px]" key={animKey}>
          <thead>
            <tr className="text-left text-[11.5px] text-ink-2">
              <th className="pb-1 font-medium capitalize">{r.kunci}</th>
              {kol.map((c) => <th key={c.k} className="w-[22%] pb-1 pl-2 text-right font-medium">{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {r.rows.map((b, i) => (
              <tr key={b.label} className="border-t border-line">
                <td className="max-w-[160px] py-1.5 pr-2">
                  <span className="block [overflow-wrap:anywhere] font-medium" title={b.label}>{b.label}</span>
                  <span className="text-[11px] text-ink-2">{b.n} postingan</span>
                </td>
                {kol.map((c) => {
                  const max = Math.max(...r.rows.map((x) => nilai(x, c.k) ?? 0));
                  const v = nilai(b, c.k);
                  return <Sel key={c.k} v={v} max={max} top={v !== null && v > 0 && v === max} delay={i * 0.05} />;
                })}
              </tr>
            ))}
            <tr className="border-t-2 border-line text-ink-2">
              <td className="py-1.5 pr-2 font-medium">Rata-rata semua</td>
              {kol.map((c) => {
                const v = nilai(r.base, c.k);
                return <td key={c.k} className="tnum py-1.5 pl-2 text-right">{v === null ? "–" : satuDesimal(v)}</td>;
              })}
            </tr>
          </tbody>
        </table>
      </div>
      <Insight>
        {jb && jk && jb === jk ? (
          <><b>{jb.label}</b> unggul untuk dibagikan dan dikomentari ({satuDesimal(jb.bagikan)} bagikan, {satuDesimal(jk.komentar)} komentar per 1.000 views). Jadikan ini seri.</>
        ) : (
          <>
            {jb && <>Untuk menjangkau orang baru, ulangi <b>{jb.label}</b>: paling sering dibagikan ({satuDesimal(jb.bagikan)} per 1.000 views{r.base.bagikan > 0 ? `, ${kali(jb.bagikan, r.base.bagikan)} rata-rata` : ""}). </>}
            {jk && <>Untuk memancing obrolan, <b>{jk.label}</b> paling banyak dikomentari ({satuDesimal(jk.komentar)} per 1.000 views).</>}
          </>
        )}
        {js && js.simpan !== null && <> Di Instagram, <b>{js.label}</b> paling sering disimpan.</>}
      </Insight>
    </Card>
  );
}
