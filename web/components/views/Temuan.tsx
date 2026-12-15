"use client";
// "Temuan dari datamu": pola yang tidak ditampilkan TikTok Studio / Instagram Insights.
// Semua dibandingkan dengan median kreator itu sendiri (bukan rata-rata, supaya satu video viral tidak menipu).
import { motion, useReducedMotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { DS, dateOf } from "@/lib/dataset";
import { engagement, followersNow, platformsOf, postsIn } from "@/lib/data";
import { HARI, compact, num, pct, shortDate } from "@/lib/format";
import { labelHari } from "@/lib/ringkas";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import type { PlatformFilter, Post } from "@/lib/types";
import { Card } from "../ui/Card";
import { koma } from "@/lib/lokal";

const med = (xs: number[]) => {
  const a = [...xs].sort((x, y) => x - y);
  return a.length ? (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2) : 0;
};
const kali = (x: number) => `${x.toFixed(1).replace(".", koma())}×`;
const MIN = 3; // minimal postingan per kelompok supaya tidak menyimpulkan dari 1 video

type Bar = { label: string; v: number; n: number };
type Temu = { key: string; kicker: string; judul: ReactNode; detail: string; viz: ReactNode };

/** Batang kecil dengan garis 1× (= median kamu). */
function MiniBars({ bars, best, semua, garis = "biasanya" }: { bars: Bar[]; best: number; semua?: boolean; garis?: string }) {
  const reduce = useReducedMotionConfig();
  const max = Math.max(1.2, ...bars.map((b) => b.v)) * 1.18;
  return (
    <div className="mt-3">
      <div className="relative flex h-20 items-end gap-1.5 border-b border-line">
        <span className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-[var(--axis)]" style={{ bottom: `${(1 / max) * 100}%` }}>
          <span className="absolute -top-[9px] left-0 rounded bg-card px-1 text-[10px] leading-none text-ink-2">{garis}</span>
        </span>
        {bars.map((b, i) => (
          <div key={b.label} className="relative flex h-full min-w-0 flex-1 items-end" title={`${b.label}: ${kali(b.v)} ${garis}, ${b.n} postingan`}>
            <motion.span
              className="w-full rounded-t-[5px]"
              style={{ background: b.n < MIN ? "var(--hl-soft)" : i === best ? "var(--c1)" : "var(--c3)" }}
              initial={reduce ? false : { height: 0 }}
              animate={{ height: `${Math.max(2, (b.v / max) * 100)}%` }}
              transition={{ duration: 0.6, delay: i * 0.05 }}
            />
            {(i === best || semua) && (
              <span className="absolute inset-x-0 text-center text-[10.5px] font-bold" style={{ bottom: `calc(${(b.v / max) * 100}% + 2px)` }}>
                {kali(b.v)}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5">
        {bars.map((b, i) => (
          <span key={b.label} className={`min-w-0 flex-1 truncate text-center text-[10px] ${i === best ? "font-bold text-ink" : "text-ink-2"}`}>{b.label}</span>
        ))}
      </div>
    </div>
  );
}

function kelompok(posts: (Post & { r: number })[], keyOf: (p: Post) => number, labels: string[]): { bars: Bar[]; best: number } {
  const bars = labels.map((label, i) => {
    const ps = posts.filter((p) => keyOf(p) === i);
    return { label, v: ps.length ? med(ps.map((p) => p.r)) : 0, n: ps.length };
  });
  let best = -1;
  bars.forEach((b, i) => { if (b.n >= MIN && (best < 0 || b.v > bars[best].v)) best = i; });
  return { bars, best };
}

/** Pola dari postingan di periode yang dipilih. "Biasanya" = median views semua postinganmu di platform itu. */
export function hitungTemuan(f: PlatformFilter, days: number = DS.days, akhir?: number): { temuan: Temu[]; n: number; sejak: string } {
  const all = postsIn(days, f, 0, akhir);
  const dasar = postsIn(DS.days, f);
  const medPf = new Map(platformsOf(f).map((p) => [p, med(dasar.filter((x) => x.platform === p).map((x) => x.views))]));
  const posts = all.map((p) => ({ ...p, r: p.views / Math.max(1, medPf.get(p.platform) ?? 1) }));
  const out: Temu[] = [];
  if (posts.length < 6) return { temuan: out, n: posts.length, sejak: "" };

  // 1. Jam posting yang terbukti, bukan jam followers online.
  const jamL = ["0–3", "3–6", "6–9", "9–12", "12–15", "15–18", "18–21", "21–24"];
  const jam = kelompok(posts, (p) => Math.floor(p.hour / 3), jamL);
  if (jam.best >= 0 && jam.bars[jam.best].v >= 1.15)
    out.push({
      key: "jam",
      kicker: "Jam unggah terbaik",
      judul: <>Unggah jam <b>{String(jam.best * 3).padStart(2, "0")}.00–{String(jam.best * 3 + 3).padStart(2, "0")}.00</b>: views-nya <b>{kali(jam.bars[jam.best].v)}</b> dari biasanya</>,
      detail: `Dari ${jam.bars[jam.best].n} postingan yang kamu unggah di jam itu. Ini jam unggah yang terbukti dapat views, bukan sekadar jam followers online.`,
      viz: <MiniBars {...jam} />,
    });

  // 2. Durasi efektif.
  const vid = posts.filter((p) => p.durationSec);
  if (vid.length >= 6) {
    const durL = ["≤15 dtk", "16–30", "31–60", "61–180", ">3 mnt"];
    const ix = (p: Post) => { const d = p.durationSec!; return d <= 15 ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : d <= 180 ? 3 : 4; };
    const dur = kelompok(vid, ix, durL);
    if (dur.best >= 0 && dur.bars[dur.best].v >= 1.15 && dur.bars.filter((b) => b.n >= MIN).length >= 2)
      out.push({
        key: "durasi",
        kicker: "Durasi video terbaik",
        judul: <>Video berdurasi <b>{durL[dur.best]}{dur.best > 0 && dur.best < 4 ? " dtk" : ""}</b> dapat <b>{kali(dur.bars[dur.best].v)}</b> views dari biasanya</>,
        detail: `Bandingkan tiap batang dengan garis “biasanya”. Batang pudar = kurang dari ${MIN} video, belum bisa disimpulkan.`,
        viz: <MiniBars {...dur} />,
      });
  }

  // 3. Hari unggah.
  const hari = kelompok(posts, (p) => (dateOf(p.day).getUTCDay() + 6) % 7, HARI);
  if (hari.best >= 0 && hari.bars[hari.best].v >= 1.15)
    out.push({
      key: "hari",
      kicker: "Hari unggah terbaik",
      judul: <>Postingan hari <b>{HARI[hari.best]}</b> dapat <b>{kali(hari.bars[hari.best].v)}</b> views dari biasanya</>,
      detail: `Dari ${hari.bars[hari.best].n} postingan di hari itu. Unggah ide terbaikmu di hari ini.`,
      viz: <MiniBars {...hari} />,
    });

  // 3b. Jeda sejak postingan sebelumnya (per platform): posting rapat menurunkan views atau tidak?
  const jeda = new Map<string, number>();
  for (const pf of platformsOf(f)) {
    const ps = all.filter((x) => x.platform === pf).sort((x, y) => x.day - y.day || x.hour - y.hour);
    ps.forEach((x, i) => i && jeda.set(x.id, x.day - ps[i - 1].day));
  }
  const jedaL = ["Hari sama", "1 hari", "2–3 hari", "4–7 hari", "> 7 hari"];
  const jedaIx = (p: Post) => { const g = jeda.get(p.id); return g === undefined ? -1 : g === 0 ? 0 : g === 1 ? 1 : g <= 3 ? 2 : g <= 7 ? 3 : 4; };
  const jd = kelompok(posts, jedaIx, jedaL);
  if (jd.best >= 0 && jd.bars[jd.best].v >= 1.15 && jd.bars.filter((b) => b.n >= MIN).length >= 2)
    out.push({
      key: "jeda",
      kicker: "Seberapa sering sebaiknya posting",
      judul:
        jd.best === 0
          ? <>Video yang diunggah <b>di hari yang sama</b> dengan video sebelumnya tetap dapat <b>{kali(jd.bars[jd.best].v)}</b> views dari biasanya</>
          : jd.best === 1
            ? <>Video yang diunggah <b>sehari setelah</b> video sebelumnya dapat <b>{kali(jd.bars[jd.best].v)}</b> views dari biasanya</>
            : <>Video yang diberi jeda <b>{jedaL[jd.best]}</b> dari video sebelumnya dapat <b>{kali(jd.bars[jd.best].v)}</b> views dari biasanya</>,
      detail: jd.best === 0
        ? "Artinya: posting lebih dari sekali sehari tidak membuat views-mu turun. Kamu aman posting sesering ini."
        : jd.best === 1
          ? "Artinya: posting setiap hari cocok untukmu dan tidak membuat views turun."
          : `Artinya: video yang diunggah terlalu berdekatan dapat views lebih sedikit. Beri jeda ${jedaL[jd.best]} antar video.`,
      viz: <MiniBars {...jd} />,
    });

  // 3c. Caption bertanya vs tidak: komentar per 1.000 views.
  const k1k = (ps: Post[]) => (ps.reduce((a, p) => a + p.comments, 0) / Math.max(1, ps.reduce((a, p) => a + p.views, 0))) * 1000;
  const tanya = posts.filter((p) => p.views > 0 && p.title.includes("?"));
  const lain = posts.filter((p) => p.views > 0 && !p.title.includes("?"));
  if (tanya.length >= MIN && lain.length >= MIN && k1k(lain) > 0 && k1k(tanya) / k1k(lain) >= 1.25) {
    const x = k1k(tanya) / k1k(lain);
    out.push({
      key: "tanya",
      kicker: "Cara memancing komentar",
      judul: <>Caption yang diakhiri <b>pertanyaan</b> dapat <b>{kali(x)}</b> lebih banyak komentar</>,
      detail: `Caption bertanya (${tanya.length} postingan): ${k1k(tanya).toFixed(1).replace(".", koma())} komentar tiap 1.000 views. Caption biasa: ${k1k(lain).toFixed(1).replace(".", koma())}. Tutup caption dengan pertanyaan yang gampang dijawab.`,
      viz: (
        <MiniBars
          bars={[
            { label: "Caption lain", v: 1, n: lain.length },
            { label: "Caption bertanya", v: x, n: tanya.length },
          ]}
          best={1}
          semua
          garis="caption lain"
        />
      ),
    });
  }

  // 3d. Instagram: format yang paling sering disimpan.
  const ig = all.filter((p) => p.platform === "instagram" && p.views > 0);
  if (ig.some((p) => p.saves > 0)) {
    const s1k = (ps: Post[]) => (ps.reduce((a, p) => a + p.saves, 0) / Math.max(1, ps.reduce((a, p) => a + p.views, 0))) * 1000;
    const rata = s1k(ig);
    const fm = [...new Set(ig.map((p) => p.format))]
      .map((label) => { const ps = ig.filter((p) => p.format === label); return { label, n: ps.length, s: s1k(ps) }; })
      .filter((x) => x.n >= MIN)
      .sort((a, b) => b.s - a.s);
    if (fm.length >= 2 && rata > 0 && fm.at(-1)!.s > 0 && fm[0].s / fm.at(-1)!.s >= 1.3)
      out.push({
        key: "simpan",
        kicker: "Paling sering disimpan (Instagram)",
        judul: <><b>{fm[0].label}</b> disimpan <b>{kali(fm[0].s / fm.at(-1)!.s)}</b> lebih sering dari {fm.at(-1)!.label}</>,
        detail: `${fm[0].label}: ${fm[0].s.toFixed(1).replace(".", koma())} simpanan tiap 1.000 views. Orang menyimpan konten yang ingin dibuka lagi, jadi tips terbaikmu cocok dibuat ${fm[0].label}.`,
        viz: <MiniBars bars={fm.map((x) => ({ label: x.label, v: x.s / rata, n: x.n }))} best={0} semua garis="rata-rata IG" />,
      });
  }

  // 4. Periode ini vs periode sebelumnya, per postingan (tidak terpengaruh seberapa sering kamu posting)
  const last = DS.days - 1;
  const n = Math.min(days, 365);
  const baru = posts;
  const lama = postsIn(n, f, 1, akhir).map((p) => ({ ...p, r: p.views / Math.max(1, medPf.get(p.platform) ?? 1) }));
  if (baru.length >= MIN && lama.length >= MIN) {
    const a = med(lama.map((p) => p.r));
    const b = med(baru.map((p) => p.r));
    const d = b / Math.max(0.001, a) - 1;
    out.push({
      key: "momentum",
      kicker: "Dibanding periode sebelumnya",
      judul: Math.abs(d) < 0.08 ? <>Views per postingan <b>stabil</b> dibanding {labelHari(n)} sebelumnya</> : <>Views per postingan <b>{d > 0 ? "naik" : "turun"} {pct(Math.abs(d), 0)}</b> dibanding {labelHari(n)} sebelumnya</>,
      detail: `${baru.length} postingan di ${labelHari(n)} terakhir dibanding ${lama.length} postingan di ${labelHari(n)} sebelumnya. Yang dibandingkan views tiap postingan, bukan jumlah postingan.`,
      viz: (
        <MiniBars
          bars={[
            { label: "Sebelumnya", v: a, n: lama.length },
            { label: "Periode ini", v: b, n: baru.length },
          ]}
          best={1}
          semua
        />
      ),
    });
  }

  // 5. Lintas platform: hanya bisa dilihat di sini.
  const pf = platformsOf(f).filter((p) => all.filter((x) => x.platform === p).length >= MIN);
  if (pf.length >= 2) {
    const rows = pf.map((p) => {
      const ps = all.filter((x) => x.platform === p);
      return { p, v: med(ps.map((x) => x.views)), er: med(ps.map(engagement)) };
    }).sort((x, y) => y.v - x.v);
    const erTop = [...rows].sort((x, y) => y.er - x.er)[0];
    out.push({
      key: "platform",
      kicker: "TikTok vs Instagram",
      judul: <>Satu postingan <b>{PLATFORM_LABEL[rows[0].p]}</b> biasanya dapat <b>{kali(rows[0].v / Math.max(1, rows.at(-1)!.v))}</b> views postingan {PLATFORM_LABEL[rows.at(-1)!.p]}</>,
      detail: erTop.p === rows[0].p ? `${PLATFORM_LABEL[erTop.p]} juga paling tinggi engagement-nya (${pct(erTop.er)}).` : `Tapi engagement tertinggi di ${PLATFORM_LABEL[erTop.p]} (${pct(erTop.er)}): penontonnya lebih terlibat.`,
      viz: (
        <ul className="mt-3 space-y-2">
          {rows.map((r, i) => (
            <li key={r.p} className="text-[12px]">
              <span className="flex justify-between"><span className="font-medium">{PLATFORM_LABEL[r.p]}</span><span className="tnum text-ink-2">{compact(r.v)} views · ER {pct(r.er)}</span></span>
              <span className="mt-1 block h-2 overflow-hidden rounded-full bg-hl-soft">
                <motion.span className="block h-full rounded-full" style={{ background: PLATFORM_COLOR[r.p] }} initial={{ width: 0 }} animate={{ width: `${(r.v / rows[0].v) * 100}%` }} transition={{ duration: 0.6, delay: i * 0.08 }} />
              </span>
            </li>
          ))}
        </ul>
      ),
    });
  }

  // 6. Prediksi followers dari laju 30 hari terakhir.
  let laju = 0;
  let ada = false;
  for (const p of platformsOf(f)) {
    const s = DS.daily.filter((d) => d.platform === p && d.followers > 0 && d.day > last - 30);
    if (s.length >= 2 && s.at(-1)!.day - s[0].day >= 7) {
      laju += (s.at(-1)!.followers - s[0].followers) / (s.at(-1)!.day - s[0].day);
      ada = true;
    }
  }
  const now = followersNow(f);
  if (ada && now > 0) {
    const step = now < 1e3 ? 100 : now < 1e4 ? 1e3 : now < 1e5 ? 5e3 : now < 1e6 ? 5e4 : 5e5;
    const target = Math.ceil((now + 1) / step) * step;
    const hariLagi = laju > 0 ? Math.ceil((target - now) / laju) : null;
    const tgl = hariLagi !== null ? new Date(DS.last + hariLagi * 864e5) : null;
    out.push({
      key: "prediksi",
      kicker: "Kapan tembus followers berikutnya",
      judul: tgl && hariLagi! <= 730 ? <><b>{compact(target)} followers</b> sekitar {shortDate(tgl)} {tgl.getUTCFullYear()}</> : <>Followers {laju > 0 ? "tumbuh pelan" : "belum bertambah"} bulan ini</>,
      detail: `Followers-mu ${laju >= 0 ? "bertambah" : "berkurang"} sekitar ${num(Math.abs(Math.round(laju)))} per hari dalam 30 hari terakhir. ${hariLagi ? `Butuh ${num(target - now)} lagi menuju ${compact(target)}.` : "Ulangi jenis konten yang dapat views 2× dari biasanya."}`,
      viz: (
        <Proyeksi
          hist={Array.from({ length: 30 }, (_, i) => platformsOf(f).reduce((a, p) => a + (DS.daily.find((x) => x.platform === p && x.day === last - 29 + i)?.followers ?? 0), 0))}
          now={now}
          laju={laju}
          target={target}
          hariLagi={hariLagi}
        />
      ),
    });
  }

  const d0 = Math.min(...all.map((p) => p.day));
  return { temuan: out, n: all.length, sejak: `${shortDate(dateOf(d0))} ${dateOf(d0).getUTCFullYear()}` };
}

const NADA = ["bg-[var(--c1)] text-[var(--on-c1)]", "bg-ink text-card", "bg-[var(--bubble)] text-ink"];

const MAKS = 6;

export function Temuan({ f, days, akhir }: { f: PlatformFilter; days?: number; akhir?: number }) {
  const { temuan, n } = hitungTemuan(f, days, akhir);
  const [semua, setSemua] = useState(false);
  if (!temuan.length)
    return days ? (
      <p className="mt-3 rounded-2xl border border-line bg-card px-4 py-3 text-[13px] text-ink-2">
        <b className="text-ink">Temuan dari datamu</b> muncul kalau ada minimal 6 postingan di periode ini (sekarang {n}). Pilih periode yang lebih panjang untuk melihat pola.
      </p>
    ) : null;
  const tampil = semua ? temuan : temuan.slice(0, MAKS);
  return (
    <section className="mt-3" aria-labelledby="temuan-judul">
      <div className="mb-2 flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <h2 id="temuan-judul" className="font-display text-[22px] font-bold leading-tight text-on-page">Temuan dari datamu</h2>
          <p className="text-[12.5px] text-on-page-2">Pola dari {n} postingan {days ? `dalam ${labelHari(days)} terakhir` : "yang tersimpan"}. “Biasanya” = views postinganmu yang paling umum (nilai tengah), jadi satu video viral tidak membuat angkanya menipu.</p>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {tampil.map((t, i) => (
          <Card key={t.key} className="flex flex-col">
            <span className={`self-start rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${NADA[i % NADA.length]}`}>{t.kicker}</span>
            <h3 className="mt-2 text-[16px] leading-snug">{t.judul}</h3>
            <p className="mt-1 text-[12.5px] text-ink-2">{t.detail}</p>
            <div className="mt-auto">{t.viz}</div>
          </Card>
        ))}
      </div>
      {temuan.length > MAKS && (
        <button className="mt-2 px-1 text-[13px] font-semibold text-on-page underline-offset-2 hover:underline" onClick={() => setSemua((x) => !x)} aria-expanded={semua}>
          {semua ? "Tampilkan lebih sedikit" : `Lihat ${temuan.length - MAKS} temuan lain`}
        </button>
      )}
    </section>
  );
}

/** 30 hari terakhir (garis penuh) + proyeksi laju sekarang (putus-putus) menuju target. */
function Proyeksi({ hist, now, laju, target, hariLagi }: { hist: number[]; now: number; laju: number; target: number; hariLagi: number | null }) {
  const reduce = useReducedMotionConfig();
  const H = Math.min(Math.max(Math.ceil((hariLagi ?? 30) * 1.15), 14), 90);
  const akhir = now + Math.max(0, laju) * H;
  const pts = hist.map((v, i) => ({ x: i - 29, v })).filter((p) => p.v > 0);
  const lo = Math.min(...pts.map((p) => p.v), now);
  const hi = Math.max(target, akhir, now);
  const pad = (hi - lo) * 0.12 || 1;
  const W = 300, T = 14, B = 72;
  const X = (d: number) => 6 + ((d + 29) / (29 + H)) * (W - 12);
  const Y = (v: number) => B - ((v - lo + pad) / (hi - lo + pad * 2)) * (B - T);
  const garis = pts.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)} ${Y(p.v).toFixed(1)}`).join("");
  const sampai = hariLagi !== null && hariLagi <= H;
  return (
    <svg viewBox={`0 0 ${W} 92`} className="mt-3 w-full" role="img" aria-label={`Followers sekarang ${compact(now)}, proyeksi ${compact(akhir)} dalam ${H} hari`}>
      <defs>
        <linearGradient id="proy-g" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--c1)" stopOpacity={0.28} />
          <stop offset="1" stopColor="var(--c1)" stopOpacity={0} />
        </linearGradient>
      </defs>
      <line x1={6} x2={W - 6} y1={Y(target)} y2={Y(target)} stroke="var(--line)" strokeDasharray="3 4" />
      <text x={6} y={Y(target) - 4} fontSize={10} fill="var(--ink-2)">target {compact(target)}</text>
      {garis && <path d={`${garis}L${X(0)} ${B}L${X(pts[0].x)} ${B}Z`} fill="url(#proy-g)" />}
      <motion.path d={garis} fill="none" stroke="var(--c1)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9 }} />
      <motion.path
        d={`M${X(0)} ${Y(now)}L${X(H)} ${Y(akhir)}`}
        fill="none"
        stroke="var(--c1)"
        strokeWidth={2.5}
        strokeDasharray="5 5"
        strokeLinecap="round"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1, strokeDashoffset: reduce ? 0 : [0, -20] }}
        transition={{ opacity: { delay: 0.8 }, strokeDashoffset: { duration: 1.2, repeat: Infinity, ease: "linear" } }}
      />
      <line x1={X(0)} x2={X(0)} y1={T - 4} y2={B} stroke="var(--line)" />
      <circle cx={X(0)} cy={Y(now)} r={4.5} fill="var(--card)" stroke="var(--c1)" strokeWidth={2.5} />
      {sampai && (
        <motion.g initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.1, type: "spring" }} style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
          <path d={`M${X(hariLagi!)} ${Y(target)}V${Y(target) - 16}`} stroke="var(--ink)" strokeWidth={1.6} />
          <path d={`M${X(hariLagi!)} ${Y(target) - 16}h10l-3 3.5 3 3.5h-10z`} fill="var(--c1)" />
          <circle cx={X(hariLagi!)} cy={Y(target)} r={3.5} fill="var(--c1)" />
        </motion.g>
      )}
      {X(0) > 130 && <text x={6} y={88} fontSize={10} fill="var(--ink-2)">30 hari lalu</text>}
      <text x={X(0)} y={88} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--ink)">hari ini · {compact(now)}</text>
      <text x={W - 6} y={88} textAnchor="end" fontSize={10} fill="var(--ink-2)">+{H} hari</text>
    </svg>
  );
}
