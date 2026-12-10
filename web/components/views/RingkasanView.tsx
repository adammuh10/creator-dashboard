"use client";
import { IlTren } from "../ui/Ilustrasi";
import { Temuan } from "./Temuan";
import { AngkaAkun, rentangPendek } from "./AngkaAkun";
import { AKUN, periodePas, type AkunKey, type Periode } from "@/lib/periode";
import { KelengkapanBanner } from "./Kelengkapan";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarHeat } from "../charts/CalendarHeat";
import { ChartCard } from "../charts/ChartCard";
import { Lollipop, kali } from "../charts/Lollipop";
import { Ribbon } from "../charts/Ribbon";
import { Funnel } from "../charts/Funnel";
import { GoalRings } from "../charts/GoalRings";
import { Heatmap } from "../charts/Heatmap";
import { Pyramid } from "../charts/Pyramid";
import { Sparkline } from "../charts/Sparkline";
import { Waffle } from "../charts/Waffle";
import { StackedArea } from "../charts/StackedArea";
import { Card, CardHead } from "../ui/Card";
import { CountUp } from "../ui/CountUp";
import { Delta } from "../ui/Delta";
import { Icon } from "../ui/Icon";
import { Insight } from "../ui/Insight";
import { Modal, Field, inputCls, btnCls, btnGhost } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { Filters, PageHeader } from "./PageHeader";
import { SaranCard } from "./SaranCard";
import {
  ageGender,
  audienceOf,
  bestTimes,
  calendarDays,
  consistency,
  dibagi,
  engagement,
  goalTargets,
  funnel,
  milestones,
  monthGoals,
  peaks,
  platformShare,
  platformsOf,
  postsIn,
  seriesByDay,
  sparkline,
  sum,
  totals,
  vsMedian,
  weeklyTarget,
  banding,
} from "@/lib/data";
import { PROFILE } from "@/lib/demo";
import { DS, dateOf, hasData } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth";
import { useLocal } from "@/lib/store";
import { EmptyData } from "./EmptyData";
import { BULAN_PANJANG as BULAN_ID } from "@/lib/cuan";
import { HARI, HARI_PANJANG, compact, num, pct, shortDate, dateY, plus } from "@/lib/format";
import { ringkasanMinggu, saranMingguIni } from "@/lib/insights";
import { Respon, responPer1000 } from "./Respon";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import type { Daily, Post } from "@/lib/types";
import { Sampul } from "../ui/Sampul";
import type { Metrik, Target } from "@/lib/dataset";

type Metric = "views" | "interactions";
const METRIC_LABEL: Record<Metric, string> = { views: "Views", interactions: "Interaksi" };
const COLS = ["", "lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3"];
const x = (n: number) => `${n.toFixed(1).replace(".", ",")}×`;

function Kpi({ label, value, format, d, spark, k, note }: { label: string; value: number | null; format: (n: number) => string; d?: number; spark?: number[]; k: string; note: string }) {
  return (
    <Card className="!p-4">
      <p className="text-[12.5px] font-medium text-ink-2">{label}</p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        {value === null ? <span className="text-[22px] font-bold leading-none sm:text-[24px]">–</span> : <CountUp value={value} format={format} className="whitespace-nowrap text-[22px] font-bold leading-none sm:text-[24px]" />}
        {d !== undefined && value !== null && <Delta value={d} />}
      </div>
      <div className="mt-2.5">{value === null || !spark ? <div className="h-[28px]" /> : <Sparkline values={spark} animKey={k} />}</div>
      <p className="mt-1.5 text-[11.5px] leading-snug text-ink-2">{note}</p>
    </Card>
  );
}

/** Ubah target bulanan. Kosong = otomatis (rata-rata 3 bulan sebelumnya + 10%). */
/** Api streak: menyala kalau streak berjalan, abu-abu kalau putus. */
function Nyala({ on }: { on: boolean }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 48 56" className="h-12 w-10 shrink-0" aria-hidden>
      <ellipse cx={24} cy={52} rx={13} ry={2.5} fill="var(--line)" />
      <motion.g style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }} animate={on && !reduce ? { scaleY: [1, 1.08, 0.96, 1], rotate: [0, -2, 2, 0] } : undefined} transition={{ duration: 1.6, repeat: Infinity }}>
        <path d="M24 4c2 8 12 13 12 26a12 12 0 0 1-24 0c0-6 3-10 6-13 0 5 2 8 5 9-2-8 0-15 1-22z" fill={on ? "var(--il-a)" : "var(--hl-soft)"} stroke="var(--il-c)" strokeWidth={2.2} strokeLinejoin="round" />
        <path d="M24 27c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3-1-3 0-5 1-8z" fill={on ? "var(--il-b)" : "var(--card)"} stroke="var(--il-c)" strokeWidth={1.8} strokeLinejoin="round" />
      </motion.g>
    </svg>
  );
}

/** Hero: views 7 hari terakhir, batang = minggu ini, garis putus = minggu lalu. */
function MingguBar({ data, k, kosong }: { data: { d: number; v: number; lalu: number }[]; k: string; kosong?: string }) {
  if (kosong)
    return (
      <div className="rounded-2xl bg-on-hero/10 p-3">
        <p className="mb-1 text-[11.5px] font-semibold">Views per hari</p>
        <p className="flex min-h-[96px] items-center text-[12.5px] opacity-85">{kosong}</p>
      </div>
    );
  const max = Math.max(1, ...data.flatMap((x) => [x.v, x.lalu]));
  const best = data.reduce((a, b) => (b.v > a.v ? b : a), data[0]);
  const h = (v: number) => `${(v / max) * 78}%`;
  return (
    <div className="rounded-2xl bg-on-hero/10 p-3">
      <div className="mb-1 flex items-center justify-between gap-2 text-[11.5px]">
        <span className="font-semibold">Views per hari</span>
        <span className="flex items-center gap-1.5 opacity-80">
          <span className="h-2.5 w-2.5 rounded-[3px] border border-dashed border-on-hero" />
          minggu lalu
        </span>
      </div>
      <div className="flex h-[96px] items-end gap-1.5" role="img" aria-label={`Views 7 hari: ${data.map((x) => `${HARI[(dateOf(x.d).getUTCDay() + 6) % 7]} ${compact(x.v)}`).join(", ")}`}>
        {data.map((x, i) => (
          <div key={x.d} className="relative flex h-full flex-1 items-end justify-center" title={`${shortDate(dateOf(x.d))}: ${num(x.v)} views (minggu lalu ${num(x.lalu)})`}>
            <span className="absolute bottom-0 w-full rounded-md border border-dashed border-on-hero/50" style={{ height: h(x.lalu) }} />
            <motion.span
              key={k}
              className={`relative w-[60%] rounded-md ${x === best ? "bg-on-hero" : "bg-on-hero/55"}`}
              style={{ height: h(x.v), transformOrigin: "bottom" }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ type: "spring", stiffness: 160, damping: 18, delay: 0.25 + i * 0.06 }}
            />
            {x === best && x.v > 0 && (
              <span className="tnum absolute whitespace-nowrap rounded-md bg-on-hero px-1 text-[10.5px] font-bold text-hero" style={{ bottom: `calc(${h(x.v)} + 4px)` }}>
                {compact(x.v)}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5 text-center text-[10.5px] opacity-80">
        {data.map((x) => (
          <span key={x.d} className={`flex-1 ${x === best ? "font-bold opacity-100" : ""}`}>{HARI[(dateOf(x.d).getUTCDay() + 6) % 7]}</span>
        ))}
      </div>
    </div>
  );
}

function TopMinggu({ posts }: { posts: Post[] }) {
  return (
    <div className="rounded-2xl bg-on-hero/10 p-3">
      <p className="mb-2 text-[11.5px] font-semibold">Terbaik minggu ini</p>
      {posts.length ? (
        <ol className="space-y-2">
          {posts.map((p, i) => (
            <motion.li key={p.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.08 }} className="flex items-center gap-2.5">
              <span className="relative shrink-0">
                <Sampul p={p} teks={false} className="h-11 w-9 rounded-lg ring-2 ring-on-hero/40" />
                <span className="tnum absolute -left-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-on-hero text-[9.5px] font-bold text-hero">{i + 1}</span>
              </span>
              <p className="line-clamp-2 min-w-0 flex-1 text-[12.5px] font-semibold leading-snug">{p.title}</p>
              <span className="tnum shrink-0 text-[12.5px] font-bold">{compact(p.views)}</span>
            </motion.li>
          ))}
        </ol>
      ) : (
        <p className="text-[12.5px] opacity-80">Belum ada postingan minggu ini. Unggah satu untuk menjaga ritme.</p>
      )}
    </div>
  );
}

function TargetEditor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { target, setTarget } = useData();
  const auto = goalTargets("all", false);
  const [v, setV] = useState<Record<keyof Target, string>>({ views: "", followers: "", posts: "" });
  const [seen, setSeen] = useState(false);
  if (open && !seen) {
    setSeen(true);
    setV({ views: target.views ? String(target.views) : "", followers: target.followers ? String(target.followers) : "", posts: target.posts ? String(target.posts) : "" });
  }
  if (!open && seen) setSeen(false);
  const n = (s: string) => Math.max(0, Math.round(Number(s.replace(/[^\d]/g, "")) || 0));
  const rows: { k: keyof Target; label: string; ph: number }[] = [
    { k: "views", label: "Views per bulan", ph: auto.views },
    { k: "followers", label: "Followers baru per bulan", ph: auto.followers },
    { k: "posts", label: "Postingan per bulan", ph: auto.posts },
  ];
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Target bulanan"
      footer={
        <>
          <button type="button" className={btnGhost} onClick={() => setV({ views: "", followers: "", posts: "" })}>Pakai otomatis</button>
          <button className={btnCls} type="submit" form="form-target">Simpan</button>
        </>
      }
    >
      <form
        id="form-target"
        onSubmit={(e) => {
          e.preventDefault();
          setTarget({ views: n(v.views) || undefined, followers: n(v.followers) || undefined, posts: n(v.posts) || undefined });
          onClose();
        }}
        className="space-y-3"
      >
        <p className="text-[13px] text-ink-2">Kosongkan kolom untuk memakai target otomatis: rata-rata 3 bulan sebelumnya ditambah 10%.</p>
        {rows.map((r) => (
          <Field key={r.k} label={r.label}>
            <input inputMode="numeric" className={inputCls} placeholder={`Otomatis: ${num(r.ph)}`} value={v[r.k]} onChange={(e) => setV({ ...v, [r.k]: e.target.value.replace(/[^\d.]/g, "") })} />
          </Field>
        ))}
      </form>
    </Modal>
  );
}

export function RingkasanView() {
  const { period, platform } = usePrefs();
  const { ds, periode } = useData();
  const { demo, session } = useAuth();
  const [profil] = useLocal("profil", { nama: demo ? PROFILE.name : "", email: "" });
  const nama = profil.nama || session?.user.email?.split("@")[0] || "kreator";
  const [metric, setMetric] = useState<Metric>("views");
  const [editTarget, setEditTarget] = useState(false);
  const k = `${period}-${platform}`;

  const D = useMemo(() => {
    const cur = totals(period, platform);
    const prev = period * 2 <= ds.days ? totals(period, platform, 1) : null;
    const posts = postsIn(period, platform);
    const posts90 = postsIn(90, platform);
    const postsBt = posts90.length >= 5 ? posts90 : postsIn(ds.days, platform);
    const bt = bestTimes(postsBt);
    const avg90 = sum(posts90, (p) => p.views) / Math.max(1, posts90.length);
    const target = weeklyTarget(platform);
    const a = audienceOf(platform);
    const flat = a?.active.flat() ?? [];
    const peakHour = flat.length && Math.max(...flat) > 0 ? flat.indexOf(Math.max(...flat)) % 24 : null;
    const cal = calendarDays(platform);
    const vs = vsMedian(platform, 10);
    return {
      cur,
      prev,
      posts,
      saves: sum(posts, dibagi),
      prevSaves: prev ? sum(postsIn(period, platform, 1), dibagi) : 0,
      bt,
      btTimes: bt.best.v / Math.max(1, sum(postsBt, (p) => p.views) / Math.max(1, postsBt.length)),
      btN: postsBt.length,
      btAll: postsBt !== posts90,
      respon: responPer1000(posts90.length >= 6 ? posts90 : postsIn(ds.days, platform)),
      target,
      cons: consistency(platform, 8, target),
      week: ringkasanMinggu(platform),
      saran: saranMingguIni(platform),
      fun: funnel(period, platform),
      share: platformShare(period),
      goals: monthGoals(platform),
      a,
      peakHour,
      cal,
      postDays: cal.filter((c) => c.posts > 0).length,
      vs,
      above: vs.filter((v) => v.ratio >= 1).length,
      miles: milestones(platform),
      top: [...posts].sort((a, b) => b.views - a.views).slice(0, 6),
      mg: (() => {
        const psf = platformsOf(platform);
        const hv = (d: number) => sum(DS.daily.filter((x) => x.day === d && psf.includes(x.platform)), (x) => x.views);
        return Array.from({ length: 7 }, (_, i) => ({ d: ds.days - 7 + i, v: hv(ds.days - 7 + i), lalu: hv(ds.days - 14 + i) }));
      })(),
      topMg: [...postsIn(7, platform)].sort((a, b) => b.views - a.views).slice(0, 3),
    };
  }, [period, platform, ds]);

  const line = useMemo(() => seriesByDay(period, platform, metric as keyof Daily), [period, platform, metric, ds]);
  const pk = useMemo(() => (metric === "views" ? peaks(period, platform) : []), [period, platform, metric, ds]);
  const dd = (m: Metrik, a: number, b?: number) => (D.prev ? banding(a, b, cur.cov[m], D.prev.cov[m]) : undefined);
  // angka yang tidak punya data di periode ini tampil "–"; yang sebagian/perkiraan diberi keterangan
  // dihitung dari postingan baru, tapi periode ini tidak ada postingan: angkanya tidak diketahui ("–"), bukan 0
  const tanpaPost = (m: Metrik) => cur.cov[m].status === "perkiraan" && !cur.posts;
  const val = (m: Metrik, v: number) => (cur.cov[m].status === "kosong" || tanpaPost(m) ? null : v);
  const ket = (m: Metrik, biasa: string) =>
    tanpaPost(m) ? (platform === "instagram" ? "Belum ada postingan baru. Upload screenshot Insight untuk total akun" : "Belum ada postingan baru di periode ini") : (cur.cov[m].singkat ?? biasa);
  const sp = (key: keyof Daily) => sparkline(period, platform, key);
  const { cur, prev, week, goals, fun } = D;
  const lineTotal = line.series.reduce((acc, s) => acc + sum(s.values, (v) => v), 0);
  const leader = [...line.series].sort((a, b) => sum(b.values, (v) => v) - sum(a.values, (v) => v))[0];
  const leaky = fun.slice(1).map((s, i) => ({ s, rate: s.value / Math.max(1, fun[i].value) })).sort((a, b) => a.rate - b.rate)[0];
  const per1000 = (label: string) => num(((fun.find((s) => s.label === label)?.value ?? 0) / Math.max(1, fun[0].value)) * 1000);
  const daysLeft = goals.daysInMonth - goals.dayOfMonth;
  const viewsNeed = Math.max(0, goals.views.target - goals.views.value) / Math.max(1, daysLeft);
  const views = D.share[0].parts;
  const miss = (m: "profileVisits" | "saves" | "follows") => !!ds.missing?.includes(m);
  // Angka akun dari screenshot Insight yang rentangnya sama dengan periode ini (ss) atau 7 hari terakhir (ss7).
  // Dipakai hanya kalau data per hari untuk metrik itu tidak lengkap; rentang persisnya selalu ditulis.
  const akhirIni = dateOf(ds.days - 1).toISOString().slice(0, 10);
  const ss = periodePas(periode, platform, period, akhirIni);
  const ss7 = periodePas(periode, platform, 7, akhirIni);
  const dariSS = (x: Periode | undefined, key: AkunKey, harianLengkap: boolean) => (x && !harianLengkap ? x.akun[key] : undefined);
  const erSS = (x: Periode | undefined, harianLengkap: boolean) => (x && !harianLengkap && x.akun.interactions !== undefined && x.akun.views ? x.akun.interactions / x.akun.views : undefined);
  const pvKosong = miss("profileVisits") || cur.cov.profileVisits.status === "kosong";
  const pvSS = periode.filter((p) => platform !== "all" && p.platform === platform && p.akun.profileVisits !== undefined);
  const k1 = {
    views: dariSS(ss, "views", cur.cov.views.status === "penuh"),
    er: erSS(ss, cur.cov.interactions.status === "penuh"),
    net: dariSS(ss, "netFollowers", !miss("follows") && cur.cov.net.status === "penuh"),
    pv: dariSS(ss, "profileVisits", !pvKosong),
  };
  const notaSS = ss ? `Dari screenshot ${rentangPendek(ss)}` : "";
  // minggu ini
  const w = {
    views: dariSS(ss7, "views", week.cur.cov.views.status === "penuh"),
    net: dariSS(ss7, "netFollowers", !miss("follows") && week.cur.cov.net.status === "penuh"),
    er: erSS(ss7, week.cur.cov.interactions.status === "penuh"),
  };
  const ket7 = ss7 ? `Insight ${rentangPendek(ss7)}` : undefined;
  let kalimatMinggu = week.kalimat;
  let subMinggu = week.sub;
  if (ss7 && week.cur.cov.views.status !== "penuh") {
    if (w.views !== undefined) {
      kalimatMinggu = `${compact(w.views)} views dalam 7 hari terakhir.`;
      subMinggu = `Dari screenshot Insight ${PLATFORM_LABEL[ss7.platform]} ${rentangPendek(ss7)}. ${week.cur.posts ? `${week.cur.posts} postingan baru minggu ini.` : "Belum ada postingan baru minggu ini."}`;
    } else {
      const isi = (Object.keys(ss7.akun) as AkunKey[]).filter((x) => x !== "followers").map((x) => AKUN[x]);
      subMinggu = `Screenshot 7 hari (${rentangPendek(ss7)}) baru berisi ${isi.join(", ")}. Untuk views minggu ini, screenshot juga bagian Views di Insight 7 hari.`;
    }
  }
  // views dihitung dari postingan baru, dan minggu ini tidak ada postingan: angkanya tidak diketahui, bukan 0
  const viewsMingguTakTahu = week.cur.cov.views.status === "kosong" || (week.cur.cov.views.status === "perkiraan" && !week.cur.posts);
  // simpan hanya dari Instagram; TikTok cukup dibagikan
  const adaSimpan = platform !== "tiktok" && !miss("saves") && D.posts.some((p) => p.platform === "instagram" && p.saves > 0);
  const showFunnel = fun[0].value > 0 && fun.length >= 3;
  const showShare = ds.platforms.length > 1 && platform === "all";
  const shareTop = [...views].sort((a, b) => b.pct - a.pct)[0];
  const showBt = D.btN >= 3;
  const showRespon = D.respon.rows.length >= 2;
  const fols = D.share[2].parts;
  const tt = (arr: typeof views, p: string) => arr.find((x) => x.platform === p)?.pct ?? 0;

  if (!hasData(platformsOf(platform)))
    return (
      <>
        <PageHeader title={`Halo, ${nama}`} sub="Dashboard-mu masih kosong. Mulai dengan impor data." />
        <Filters />
        <EmptyData platformName={platform === "all" ? undefined : PLATFORM_LABEL[platform]} />
      </>
    );

  return (
    <>
      <PageHeader title={`Halo, ${nama}`} sub="Ringkasan performa semua akunmu. Arahkan atau ketuk grafik untuk melihat angkanya." />
      <Filters />
      <KelengkapanBanner />

      {/* ---------- Hero + target ---------- */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-hero p-5 text-on-hero sm:p-6 lg:col-span-8"
        >
          <motion.span
            aria-hidden
            className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-on-hero/15"
            animate={{ scale: [1, 1.08, 1], rotate: [0, 8, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold uppercase tracking-wide opacity-80">Minggu ini · {shortDate(dateOf(ds.days - 7))} – {shortDate(dateOf(ds.days - 1))}</p>
              <h2 className="font-display mt-1 max-w-xl text-[22px] font-bold leading-snug sm:text-[26px]">{kalimatMinggu}</h2>
              {subMinggu && <p className="mt-1 max-w-xl text-[13px] opacity-85">{subMinggu}</p>}
            </div>
            <IlTren className="hidden h-20 w-24 shrink-0 text-on-hero sm:block" />
          </div>
          <div className="relative mt-4 grid grid-cols-3 gap-2 sm:gap-3">
            {[
              w.views !== undefined
                ? { l: "Views", v: w.views, f: compact, ket: ket7 }
                : { l: "Views", v: viewsMingguTakTahu ? null : week.cur.views, f: compact, d: banding(week.cur.views, week.prev.views, week.cur.cov.views, week.prev.cov.views), ket: week.cur.cov.views.status === "sebagian" ? week.cur.cov.views.singkat : week.cur.cov.views.status === "perkiraan" && week.cur.posts ? "dari postingan baru" : undefined },
              w.net !== undefined
                ? { l: "Followers baru", v: w.net, f: plus, ket: ket7 }
                : miss("follows") ? { l: "Postingan", v: week.cur.posts, f: (n: number) => num(n) } : { l: "Followers baru", v: week.cur.cov.net.status === "kosong" ? null : week.cur.netFollowers, f: plus, ket: week.cur.cov.net.status === "sebagian" ? week.cur.cov.net.singkat : undefined },
              w.er !== undefined ? { l: "Engagement", v: w.er, f: (n: number) => pct(n), ket: ket7 } : { l: "Engagement", v: week.cur.posts ? week.er : null, f: (n: number) => pct(n), ket: week.cur.posts ? "postingan baru" : undefined },
            ].map((s) => (
              <div key={s.l} className="rounded-2xl bg-card px-3 py-2.5 text-ink">
                <p className="text-[11.5px] text-ink-2">{s.l}</p>
                {s.v === null ? <span className="block text-[18px] font-bold text-ink-2 sm:text-[22px]">–</span> : <CountUp value={s.v} format={s.f} className="block text-[18px] font-bold sm:text-[22px]" />}
                {s.d !== undefined && <Delta value={s.d} label="vs minggu lalu" />}
                {"ket" in s && s.ket && <p className="mt-0.5 text-[10.5px] leading-tight text-ink-2">{s.ket.replace(/^.+?: /, "")}</p>}
              </div>
            ))}
          </div>
          <div className="relative mt-3 grid gap-3 sm:grid-cols-[1.2fr_1fr]">
            <MingguBar
              data={D.mg}
              k={k}
              kosong={
                D.mg.every((x) => !x.v && !x.lalu) && week.cur.cov.views.status !== "penuh" && week.cur.cov.views.status !== "sebagian"
                  ? platform === "instagram"
                    ? "Instagram tidak membagikan views per hari, jadi grafik ini kosong. Total minggu ini ada di kotak Views."
                    : "Belum ada views per hari untuk dua minggu terakhir."
                  : undefined
              }
            />
            <TopMinggu posts={D.topMg} />
          </div>
          {D.saran[0] && (
            <Link href="/saran" className="relative mt-3 flex items-center gap-3 rounded-2xl border-2 border-on-hero/30 px-4 py-3 text-on-hero transition hover:bg-on-hero/10">
              <Icon name="spark" className="h-5 w-5 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-[11.5px] opacity-70">Fokus minggu ini</span>
                <span className="block truncate text-[14px] font-semibold">{D.saran[0].judul}</span>
              </span>
              <Icon name="arrow" className="h-4 w-4 shrink-0" />
            </Link>
          )}
        </motion.section>

        <Card className="lg:col-span-4">
          <CardHead
            title={`Target ${BULAN_ID[dateOf(ds.days - 1).getUTCMonth()]}`}
            sub={`Hari ke-${goals.dayOfMonth} dari ${goals.daysInMonth}${goals.auto ? " · otomatis" : ""}`}
            right={<button onClick={() => setEditTarget(true)} className="rounded-lg border border-line px-2.5 py-1 text-[12px] font-semibold hover:bg-hl-soft">Ubah</button>}
          />
          <TargetEditor open={editTarget} onClose={() => setEditTarget(false)} />
          <GoalRings
            animKey={k}
            goals={[
              { label: "Views", value: goals.views.value, target: goals.views.target, display: `${compact(goals.views.value)} / ${compact(goals.views.target)}`, color: "var(--d-blue)" },
              { label: "Followers baru", value: goals.followers.value, target: goals.followers.target, display: `${num(goals.followers.value)} / ${num(goals.followers.target)}`, color: "var(--d-soft)" },
              { label: "Postingan", value: goals.posts.value, target: goals.posts.target, display: `${goals.posts.value} / ${goals.posts.target} post`, color: "var(--d-ink)" },
            ]}
          />
          <Insight>
            {viewsNeed > 0 ? (
              <>Butuh sekitar <b>{compact(viewsNeed)} views per hari</b> selama {daysLeft} hari tersisa untuk mencapai target views.</>
            ) : (
              <>Target views bulan ini sudah tercapai. Pertahankan ritme posting.</>
            )}
          </Insight>
        </Card>
      </div>

      {/* ---------- Temuan: pola yang tidak ada di insight bawaan ---------- */}
      <Temuan f={platform} />

      {/* ---------- KPI ---------- */}
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5 [&>*:last-child]:col-span-2 md:[&>*:last-child]:col-span-1">
        {k1.views !== undefined ? (
          <Kpi k={k} label="Views" value={k1.views} format={compact} note={`${notaSS} · ± ${compact(k1.views / ss!.days)} per hari`} />
        ) : (
          <Kpi k={k} label="Views" value={val("views", cur.views)} format={compact} d={dd("views", cur.views, prev?.views)} spark={sp("views")} note={ket("views", `± ${compact(cur.views / period)} per hari`)} />
        )}
        {k1.er !== undefined ? (
          <Kpi k={k} label="Engagement" value={k1.er} format={(n) => pct(n)} note={`Interaksi ÷ views · screenshot ${rentangPendek(ss!)}`} />
        ) : (
          <Kpi k={k} label="Engagement" value={val("interactions", cur.er)} format={(n) => pct(n)} d={dd("interactions", cur.er, prev?.er)} spark={sp("interactions")} note={ket("interactions", "Interaksi dibagi views")} />
        )}
        {k1.net !== undefined ? (
          <Kpi k={k} label="Followers baru" value={k1.net} format={plus} note={ss!.akun.follows !== undefined && ss!.akun.unfollows !== undefined ? `${notaSS}: ${num(ss!.akun.follows)} follow, ${num(ss!.akun.unfollows)} unfollow` : notaSS} />
        ) : (
          <Kpi k={k} label="Followers baru" value={miss("follows") ? null : val("net", cur.netFollowers)} format={plus} d={dd("net", cur.netFollowers, prev?.netFollowers)} spark={sp("follows")} note={miss("follows") ? "Mulai tercatat sejak akun terhubung, atau upload file Pengikut" : ket("net", `${num(cur.follows)} follow, ${num(cur.unfollows)} unfollow`)} />
        )}
        <Kpi k={k} label={adaSimpan ? "Dibagikan & disimpan" : "Dibagikan"} value={D.posts.length ? D.saves : null} format={compact} d={D.prev && D.prevSaves ? (D.saves - D.prevSaves) / D.prevSaves : undefined} spark={sp("interactions")} note={!D.posts.length ? "Belum ada postingan di periode ini" : adaSimpan && platform === "all" ? "Simpan hanya dihitung dari Instagram" : "Tanda konten dianggap berguna"} />
        {k1.pv !== undefined ? (
          <Kpi k={k} label="Kunjungan profil" value={k1.pv} format={compact} note={notaSS} />
        ) : (
          <Kpi
            k={k}
            label="Kunjungan profil"
            value={pvKosong ? null : val("profileVisits", cur.profileVisits)}
            format={compact}
            d={dd("profileVisits", cur.profileVisits, prev?.profileVisits)}
            spark={sp("profileVisits")}
            note={
              !pvKosong
                ? ket("profileVisits", `${pct(cur.profileVisits / Math.max(1, cur.views), 1)} dari views`)
                : pvSS.length
                  ? `Dari screenshot hanya ada ${[...new Set(pvSS.map((p) => p.days))].join(" & ")} hari, lihat Angka akun di bawah`
                  : platform === "instagram"
                    ? "Upload screenshot Insight Instagram untuk angka ini"
                    : "Butuh file ekspor Overview untuk angka ini"
            }
          />
        )}
      </div>
      <AngkaAkun platforms={platformsOf(platform)} />

      {/* ---------- Tren + saran ---------- */}
      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-8"
          title={`${METRIC_LABEL[metric]} per hari`}
          sub={platformsOf(platform).every((p) => ds.derived?.includes(p)) ? "Views postingan menurut tanggal unggah. Impor file Overview untuk views harian yang tepat." : "Tumpukan per platform, total di garis paling atas"}
          right={
            <Segmented<Metric>
              size="sm"
              label="Metrik"
              value={metric}
              onChange={setMetric}
              options={[
                { value: "views" as Metric, label: "Views" },
                { value: "interactions" as Metric, label: "Interaksi" },
              ]}
            />
          }
          table={{ columns: ["Tanggal", ...line.series.map((s) => PLATFORM_LABEL[s.platform])], rows: line.labels.map((l, i) => [l, ...line.series.map((s) => ({ v: s.values[i], t: num(s.values[i]) }))]), total: true, warna: [undefined, ...line.series.map((s) => PLATFORM_COLOR[s.platform])] }}
        >
          <StackedArea
            animKey={`${k}${metric}`}
            ariaLabel={`Grafik ${METRIC_LABEL[metric]} per hari`}
            labels={line.labels}
            format={num}
            yFormat={compact}
            annotations={pk}
            series={line.series.map((s) => ({ key: s.platform, label: PLATFORM_LABEL[s.platform], color: PLATFORM_COLOR[s.platform], values: s.values }))}
          />
          <Insight>
            {leader && line.series.length > 1 ? (
              <>
                <b>{PLATFORM_LABEL[leader.platform]}</b> menyumbang {pct(sum(leader.values, (v) => v) / Math.max(1, lineTotal), 0)} {METRIC_LABEL[metric].toLowerCase()} periode ini.
                {pk[0] && <> Puncak tertinggi dipicu {pk[0].text}.</>}
              </>
            ) : (
              <>Total {compact(lineTotal)} {METRIC_LABEL[metric].toLowerCase()} dalam {period} hari.{pk[0] && <> Puncak tertinggi dipicu {pk[0].text}.</>}</>
            )}
          </Insight>
        </ChartCard>

        <Card className="lg:col-span-4">
          <CardHead
            title="Saran minggu ini"
            sub="Dihitung dari angka insight-mu"
            right={
              <Link href="/saran" className="flex items-center gap-1 text-[12.5px] font-semibold text-link">
                Semua {D.saran.length} <Icon name="arrow" className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {D.saran.length ? (
            <div className="space-y-2">
              {D.saran.slice(0, 4).map((s, i) => (
                <SaranCard key={s.id} s={s} i={i} compact />
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Saran muncul setelah ada minimal 3 postingan. Impor file Content terbaru dari TikTok Studio, Instagram, atau YouTube.</p>
          )}
        </Card>
      </div>

      {/* ---------- Corong, kontribusi, jam ---------- */}
      <div className={`mt-3 grid gap-3 md:grid-cols-2 ${COLS[[showFunnel, showShare, showBt].filter(Boolean).length]}`}>
        {showFunnel && <Card>
          <CardHead title="Dari views jadi followers" sub="Persen dari langkah sebelumnya" />
          <Funnel animKey={k} steps={fun} />
          <Insight>
            Dari 1.000 penonton, <b>{per1000("Interaksi")}</b> berinteraksi dan <b>{per1000("Follow")}</b> jadi followers.{leaky && <> Paling banyak hilang di langkah <b>{leaky.s.label.toLowerCase()}</b>.</>}
          </Insight>
        </Card>}

        {showShare && <Card>
          <CardHead title="Platform mana yang menghasilkan?" sub={`Porsi tiap platform dari views sampai follow, ${period} hari`} />
          <Ribbon
            animKey={k}
            cols={D.share.map((row) => ({ label: row.label === "Follow baru" ? "Follow" : row.label, parts: row.parts.map((p) => ({ key: p.platform, pct: p.pct })) }))}
            names={PLATFORM_LABEL}
            colors={PLATFORM_COLOR}
          />
          {shareTop && (
            <Insight>
              <b>{PLATFORM_LABEL[shareTop.platform]}</b> memberi {pct(shareTop.pct, 0)} views dan {pct(tt(fols, shareTop.platform), 0)} follow baru.{" "}
              {(() => {
                const conv = views.map((v) => ({ p: v.platform, r: tt(fols, v.platform) / Math.max(0.001, v.pct) })).filter((x) => tt(views, x.p) > 0.05).sort((a, b) => b.r - a.r)[0];
                return conv && conv.r > 1.15 ? <>Paling efektif mengubah penonton jadi followers: <b>{PLATFORM_LABEL[conv.p]}</b> (pita melebar ke kanan).</> : null;
              })()}
            </Insight>
          )}
        </Card>}

        {showBt && <ChartCard
          title="Jam terbaik posting"
          sub={D.btAll ? `Rata-rata views per jam unggah, dari ${D.btN} postingan` : "Rata-rata views per hari dan jam unggah"}
          table={{ columns: ["Hari", ...D.bt.blocks], rows: D.bt.grid.map((r, i) => [HARI[i], ...r.map((v) => ({ v, t: v ? compact(v) : "–" }))]), mode: "heat" }}
        >
          <Heatmap animKey={k} rows={HARI} cols={D.bt.blocks} values={D.bt.grid} format={(v) => (v ? `${compact(v)} views` : "belum ada post")} caption={(r, c, v) => `${r} ${c}: ${v}`} />
          <Insight>
            Postingan <b>{HARI_PANJANG[D.bt.best.d]} {D.bt.blocks[D.bt.best.b]}</b> rata-rata {x(D.btTimes)} views biasanya.
          </Insight>
        </ChartCard>}
      </div>

      {/* ---------- Respons penonton, vs rata-rata ---------- */}
      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
        {showRespon && <Respon r={D.respon} animKey={k} />}

        <Card className={showRespon ? "lg:col-span-5" : "lg:col-span-12"}>
          <CardHead title={`${D.vs.length} postingan terakhir`} sub="Dibanding median views platformnya. Tengah = biasanya." />
          {D.vs.length ? (
            <Lollipop
              animKey={k}
              items={D.vs.map((v) => {
                const t = dateOf(v.post.day);
                return { id: v.post.id, label: v.post.title, sub: `${PLATFORM_LABEL[v.post.platform]} · ${dateY(t)}`, ratio: v.ratio, tag: `${t.getUTCDate()}/${t.getUTCMonth() + 1}` };
              })}
            />
          ) : (
            <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Belum ada postingan.</p>
          )}
          {D.vs.length >= 3 && (
            <Insight>
              {(() => {
                const akhir = D.vs.slice(-3);
                const top = [...D.vs].sort((a, b) => b.ratio - a.ratio)[0];
                return (
                  <>
                    <b>{D.above} dari {D.vs.length}</b> di atas median.{" "}
                    {akhir.every((v) => v.ratio >= 1)
                      ? <>Tiga terakhir semuanya di atas median: momentum sedang bagus, jangan putus jadwal.</>
                      : akhir.every((v) => v.ratio < 1)
                        ? <>Tiga terakhir di bawah median. Ulangi pola postingan tertinggi, “{top.post.title.slice(0, 50)}” ({kali(top.ratio)}).</>
                        : <>Tertinggi: “{top.post.title.slice(0, 50)}” ({kali(top.ratio)} median).</>}
                  </>
                );
              })()}
            </Insight>
          )}
        </Card>
      </div>

      {/* ---------- Kalender, konsistensi ---------- */}
      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <Card className="min-w-0 lg:col-span-8">
          <CardHead title={`Kalender posting ${D.cal.length >= 365 ? "1 tahun" : `${D.cal.length} hari`}`} sub="Arahkan ke kotak untuk melihat detail" />
          <CalendarHeat animKey={k} days={D.cal} />
          <Insight>
            Kamu posting di <b>{D.postDays} dari {D.cal.length} hari</b>, rata-rata {(D.cal.reduce((a, c) => a + c.posts, 0) / (D.cal.length / 7)).toFixed(1).replace(".", ",")} post per minggu.
          </Insight>
        </Card>

        <Card className="lg:col-span-4">
          <CardHead title="Streak konsistensi" sub={`Target ${D.target} post per minggu, 8 minggu terakhir`} />
          {(() => {
            const w = D.cons.weeks;
            let streak = 0;
            for (let i = w.length - 1; i >= 0 && w[i].posts >= D.target; i--) streak++;
            // minggu berjalan belum selesai: kalau belum tercapai, hitung streak dari minggu sebelumnya
            if (!streak && w.length > 1) for (let i = w.length - 2; i >= 0 && w[i].posts >= D.target; i--) streak++;
            return (
              <>
                <div className="flex items-end gap-3">
                  <p className="font-display text-[44px] font-bold leading-none">{streak}</p>
                  <p className="pb-1 text-[13px] leading-tight">
                    minggu berturut-turut
                    <br />
                    <span className="text-ink-2">{D.cons.hit} dari 8 minggu tercapai</span>
                  </p>
                </div>
                <ol className="mt-4 grid grid-cols-8 gap-1.5" aria-label="Post per minggu">
                  {w.map((x, i) => {
                    const ok = x.posts >= D.target;
                    return (
                      <motion.li
                        key={`${x.week}${k}`}
                        title={`${i === w.length - 1 ? "Minggu ini" : `${w.length - 1 - i} minggu lalu`}: ${x.posts} post`}
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 260, damping: 18, delay: i * 0.05 }}
                        className={`grid aspect-square place-items-center rounded-xl text-[13px] font-bold ${ok ? "bg-[var(--c1)] text-[var(--on-c1)]" : x.posts ? "border-2 border-dashed border-[var(--c3)] text-ink" : "border-2 border-dashed border-line text-ink-2"}`}
                      >
                        {x.posts}
                      </motion.li>
                    );
                  })}
                </ol>
                <div className="mt-1 flex justify-between text-[10.5px] text-ink-2"><span>8 mgg lalu</span><span>minggu ini</span></div>
                <div className="mt-4 flex items-center gap-3 rounded-xl bg-hl-soft p-2.5">
                <Nyala on={streak > 0} />
                <p className="text-[12px] text-ink-2">
                  {w[w.length - 1].posts >= D.target
                    ? "Target minggu ini sudah tercapai."
                    : `Kurang ${D.target - w[w.length - 1].posts} post lagi minggu ini untuk menjaga streak.`}
                </p>
                </div>
              </>
            );
          })()}
        </Card>

      </div>

      {/* ---------- Audiens singkat, teratas, momen ---------- */}
      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHead
            title="Siapa penontonmu"
            sub={D.a?.age.length ? "Umur × gender" : "Gender dan lokasi"}
            right={
              <Link href="/audiens" className="flex items-center gap-1 text-[12.5px] font-semibold text-link">
                Audiens <Icon name="arrow" className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {D.a && D.a.age.length ? (
            <Pyramid animKey={k} rows={ageGender(D.a)} />
          ) : D.a?.gender.length ? (
            <Waffle animKey={k} parts={D.a.gender.map((g, i) => ({ label: g.label, pct: g.pct, color: ["var(--c1)", "var(--c2)", "var(--c3)"][i] ?? "var(--c4)" }))} />
          ) : (
            <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Impor file audiens (umur, gender, negara) di menu Impor untuk melihat bagian ini.</p>
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(D.a?.cities.length ? D.a.cities : (D.a?.countries ?? [])).slice(0, 4).map((c) => (
              <span key={c.label} className="rounded-full bg-hl-soft px-2.5 py-1 text-[11.5px] font-medium text-hl">
                {c.label} {pct(c.pct, 0)}
              </span>
            ))}
          </div>
          {(D.peakHour !== null || D.a?.newViewers !== undefined) && (
            <Insight>
              {D.peakHour !== null && <>Paling aktif sekitar <b>jam {String(D.peakHour).padStart(2, "0")}.00</b>. </>}
              {D.a?.newViewers !== undefined && <>{pct(D.a.newViewers, 0)} penonton adalah orang baru.</>}
            </Insight>
          )}
        </Card>

        <Card className="lg:col-span-5">
          <CardHead
            title="Postingan teratas"
            sub={`${period} hari terakhir`}
            right={
              <Link href="/postingan" className="flex items-center gap-1 text-[12.5px] font-semibold text-link">
                Semua <Icon name="arrow" className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {!D.top.length && <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Belum ada postingan di periode ini.</p>}
          <ol className="space-y-2">
            {D.top.map((p, i) => {
              const mx = D.top[0].views;
              return (
                <motion.li key={`${p.id}${k}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-3">
                  <span className="font-display w-5 text-center text-[16px] font-bold text-ink-2">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-[13px] font-medium">{p.title}</p>
                      <p className="tnum shrink-0 text-[13px] font-semibold">{compact(p.views)}</p>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-line/60">
                      <motion.div className="h-full rounded-full" style={{ background: PLATFORM_COLOR[p.platform] }} initial={{ width: 0 }} animate={{ width: `${(p.views / mx) * 100}%` }} transition={{ delay: 0.2 + i * 0.05, type: "spring", stiffness: 100, damping: 18 }} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-2">
                      {PLATFORM_LABEL[p.platform]} · {p.format} · ER {pct(engagement(p))} · {compact(p.shares)} dibagikan
                    </p>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </Card>

        <Card className="lg:col-span-3">
          <CardHead title="Momen penting" sub={ds.days > 365 ? "Dari semua data" : ds.days === 365 ? "Setahun terakhir" : "90 hari terakhir"} />
          <ol className="relative space-y-3 border-l-2 border-line pl-4">
            {D.miles.map((m, i) => (
              <motion.li key={`${m.title}${k}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="relative">
                <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-card bg-accent" />
                <p className="text-[11px] text-ink-2">{dateY(dateOf(m.day))}</p>
                <p className="text-[13px] font-semibold leading-snug">{m.title}</p>
                <p className="text-[11.5px] text-ink-2">{m.sub}</p>
              </motion.li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}
