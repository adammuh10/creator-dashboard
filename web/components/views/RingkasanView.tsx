"use client";
// Ringkasan: SEMUA bagian mengikuti platform dan periode yang dipilih di atas.
// Angka akun (views, followers baru, engagement, kunjungan profil) diambil dari lib/ringkas.ts,
// sumber yang sama dengan tabel "Data per periode" di Impor. Angka yang belum ada bisa langsung diisi di kotaknya.
import { motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { IlTren } from "../ui/Ilustrasi";
import { Temuan } from "./Temuan";
import { KelengkapanBanner } from "./Kelengkapan";
import { CalendarHeat } from "../charts/CalendarHeat";
import { ChartCard } from "../charts/ChartCard";
import { Lollipop, kali } from "../charts/Lollipop";
import { Ribbon } from "../charts/Ribbon";
import { Funnel } from "../charts/Funnel";
import { GoalRings } from "../charts/GoalRings";
import { Heatmap } from "../charts/Heatmap";
import { StackedArea } from "../charts/StackedArea";
import { Card, CardHead } from "../ui/Card";
import { CountUp } from "../ui/CountUp";
import { Delta } from "../ui/Delta";
import { Icon } from "../ui/Icon";
import { Insight } from "../ui/Insight";
import { Modal, Field, inputCls, btnCls, btnGhost } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { Filters, PageHeader } from "./PageHeader";
import { bestTimes, cakupan, calendarDays, engagement, goalTargets, median, peaks, platformsOf, postsIn, seriesByDay, sum, vsMedian, weeklyTarget } from "@/lib/data";
import { PROFILE } from "@/lib/demo";
import { DS, dateOf, hasData, type Target } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth";
import { useLocal } from "@/lib/store";
import { EmptyData } from "./EmptyData";
import { HARI, HARI_PANJANG, compact, num, pct, dateY, plus, plusNum, singkat } from "@/lib/format";
import { saranMingguIni } from "@/lib/insights";
import { Respon, responPer1000 } from "./Respon";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import { hariDalam, useBahasa, useT } from "@/lib/i18n";
import type { Daily, Platform } from "@/lib/types";
import { rentangPendek, type AkunKey } from "@/lib/periode";
import { ASAL_LABEL, angkaGabungan, angkaPlatform, angkaSebelum, engagementDari, isiManual, jendelaPlatform, labelHari, periodeCocok, type Angka, type JendelaHari, type Nilai } from "@/lib/ringkas";

type Metric = "views" | "interactions";
const METRIC_LABEL: Record<Metric, string> = { views: "Views", interactions: "Interaksi" };
const COLS = ["", "lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3"];
const x1 = (n: number) => `${n.toFixed(1).replace(".", ",")}×`;
const JENIS: Record<string, string> = { Posts: "Foto & carousel", Reels: "Reels", Stories: "Story", "Live videos": "Live", Videos: "Video" };

/** Ubah "12.345" / "-69" / "1,2 rb" sederhana jadi angka bulat. */
const bacaAngka = (s: string) => {
  const t = s.trim().replace(/−/g, "-").replace(/\s/g, "");
  if (!/^-?[\d.,]+$/.test(t)) return null;
  const n = Number(t.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? Math.round(n) : null;
};

/** Satu kotak angka di hero. Kalau angkanya belum ada, kotak ini langsung bisa diisi. */
function Ubin({ label, v, f, sub, asal, delta, isi, kosong }: {
  label: string;
  v?: number;
  f: (n: number) => string;
  sub?: ReactNode;
  asal?: string;
  delta?: ReactNode;
  isi?: { judul: string; minus?: boolean; simpan: (v: number | null) => void };
  kosong?: string;
}) {
  const [buka, setBuka] = useState(false);
  const [t, setT] = useState("");
  const [salah, setSalah] = useState(false);
  const tr = useT();
  const mulai = () => {
    setT(v === undefined ? "" : String(v));
    setSalah(false);
    setBuka(true);
  };
  return (
    <div className="min-w-0 rounded-2xl bg-card px-3 py-2.5 text-ink">
      <div className="flex items-start justify-between gap-1">
        <p className="text-[11.5px] text-ink-2">{tr(label)}</p>
        {isi && v !== undefined && !buka && (
          <button type="button" onClick={mulai} className="-mr-1 -mt-0.5 rounded-md px-1 text-[10.5px] font-semibold text-link hover:bg-hl-soft" aria-label={`${tr("Ubah")} ${tr(label)}`}>
            {tr("Ubah")}
          </button>
        )}
      </div>
      {buka && isi ? (
        <form
          className="mt-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (!t.trim()) {
              isi.simpan(null);
              setBuka(false);
              return;
            }
            const n = bacaAngka(t);
            if (n === null || (!isi.minus && n < 0)) return setSalah(true);
            isi.simpan(n);
            setBuka(false);
          }}
        >
          <label className="sr-only" htmlFor={`isi-${label}`}>{isi.judul}</label>
          <input
            id={`isi-${label}`}
            autoFocus
            inputMode={isi.minus ? "text" : "numeric"}
            placeholder={isi.minus ? "mis. -69" : "mis. 3.050"}
            className="tnum w-full rounded-lg border border-line bg-page px-2 py-1 text-[14px] font-bold outline-none focus:border-ink"
            value={t}
            onChange={(e) => setT(e.target.value)}
            aria-invalid={salah}
          />
          {salah && <p className="mt-0.5 text-[10.5px] text-bad">Isi angka saja{isi.minus ? "" : ", tanpa minus"}.</p>}
          <p className="mt-0.5 text-[10px] leading-tight text-ink-2">{isi.judul}</p>
          <div className="mt-1 flex gap-1">
            <button type="submit" className="rounded-md bg-ink px-2 py-0.5 text-[11px] font-semibold text-page">{tr("Simpan")}</button>
            <button type="button" onClick={() => setBuka(false)} className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-ink-2 hover:bg-hl-soft">{tr("Batal")}</button>
          </div>
        </form>
      ) : v === undefined ? (
        isi ? (
          <button type="button" onClick={mulai} className="mt-1 block w-full rounded-lg border-2 border-dashed border-line px-2 py-1 text-left text-[13px] font-semibold text-link hover:bg-hl-soft">
            {tr("+ Isi angka")}
          </button>
        ) : (
          <span className="block text-[18px] font-bold text-ink-2 sm:text-[22px]">–</span>
        )
      ) : (
        <CountUp value={v} format={f} className="block whitespace-nowrap text-[18px] font-bold sm:text-[22px]" />
      )}
      {!buka && delta}
      {!buka && (v === undefined ? kosong : sub) && <p className="mt-0.5 text-[10.5px] leading-tight text-ink-2">{v === undefined ? kosong : sub}</p>}
      {!buka && v !== undefined && asal && <p className="mt-0.5 text-[10px] leading-tight text-ink-2 opacity-80">{asal}</p>}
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

const sumberTeks = (n: Nilai | undefined, utama: { start: string; end: string }) =>
  !n ? undefined : n.ikut ? (n.ket?.startsWith("hanya") ? n.ket : undefined) : `${ASAL_LABEL[n.asal]}${n.ket ? ` (${n.ket})` : ""}${n.start !== utama.start || n.end !== utama.end ? ` · ${rentangPendek(n)}` : ""}`;
/** Dua angka boleh dibandingkan hanya kalau platform yang dijumlah sama. */
const sebanding = (a: Nilai, b: Nilai) => (a.ikut ?? []).join() === (b.ikut ?? []).join();

export function RingkasanView() {
  const { period, platform } = usePrefs();
  const { ds, periode, setPeriode } = useData();
  const { demo, session } = useAuth();
  const [profil] = useLocal("profil", { nama: demo ? PROFILE.name : "", email: "" });
  const nama = profil.nama || (session?.user.user_metadata?.nama as string | undefined) || session?.user.email?.split("@")[0] || "kreator";
  const [metric, setMetric] = useState<Metric>("views");
  const [editTarget, setEditTarget] = useState(false);
  const { target } = useData();
  const tgt = useMemo(() => goalTargets(platform), [platform, target, ds]);
  const k = `${period}-${platform}`;
  const ps = platformsOf(platform);
  const satu = platform === "all" ? null : (platform as Platform);
  const nmPlatform = satu ? PLATFORM_LABEL[satu] : ps.map((p) => PLATFORM_LABEL[p]).join(" + ");
  const t = useT();
  const { bahasa } = useBahasa();
  const hari = labelHari(period);
  const hariT = hariDalam(bahasa, period);

  // ---------- angka akun untuk periode ini (satu sumber) ----------
  const A = useMemo(() => {
    // tiap platform memakai rentang data terbarunya sendiri; Gabungan memakai yang paling baru
    const ws = Object.fromEntries(ps.map((p) => [p, jendelaPlatform(p, period, periode)])) as Record<Platform, JendelaHari>;
    const w = satu ? ws[satu] : ps.map((p) => ws[p]).sort((x, y) => y.e - x.e)[0];
    const per = Object.fromEntries(ps.map((p) => [p, angkaPlatform(p, periode, ws[p])])) as Record<Platform, Angka>;
    const prevPer = Object.fromEntries(ps.map((p) => [p, angkaSebelum(p, periode, ws[p], per[p])])) as Record<Platform, Angka>;
    const a = satu ? per[satu] : angkaGabungan(per);
    const prev = satu ? prevPer[satu] : angkaGabungan(prevPer);
    const er = satu ? engagementDari(a) : a.interactions && a.views?.v && a.interactions.ket === a.views.ket ? a.interactions.v / a.views.v : undefined;
    const prevEr = satu ? engagementDari(prev) : undefined;
    // rentang utama = rentang angka views (atau angka pertama yang ada), supaya tanggal di judul sama dengan angkanya
    const acuan = a.views ?? Object.values(a)[0];
    const utama = acuan && satu ? { start: acuan.start, end: acuan.end } : { start: w.start, end: w.end };
    const cocok = satu ? periodeCocok(periode, satu, w) : undefined;
    // grafik per hari: berakhir di hari terakhir yang punya views per hari
    const akhirHarian = Math.max(-1, ...ps.map((p) => DS.sumber?.[p]?.views).map((sb) => (sb?.jenis === "harian" && sb.hari.size ? Math.max(...sb.hari) : -1)));
    return { w, ws, per, a, prev, er, prevEr, utama, cocok, akhirGrafik: !DS.sumber ? ds.days - 1 : Math.min(ds.days - 1, akhirHarian) };
  }, [period, platform, periode, ds]);
  const akhir = A.w.e;

  // ---------- postingan di periode ini ----------
  const D = useMemo(() => {
    const posts = postsIn(period, platform, 0, akhir);
    const prevPosts = postsIn(period, platform, 1, akhir);
    const bt = bestTimes(posts);
    const avg = sum(posts, (p) => p.views) / Math.max(1, posts.length);
    const medPf = Object.fromEntries(DS.platforms.map((p) => [p, median(DS.posts.filter((x) => x.platform === p).map((x) => x.views))]));
    const cal = calendarDays(platform, period, akhir);
    const vs = vsMedian(platform, 10, period, akhir);
    const lastPost = Math.max(-1, ...DS.posts.filter((p) => ps.includes(p.platform)).map((p) => p.day));
    return {
      posts,
      prevPosts,
      bt,
      btTimes: bt.best.v / Math.max(1, avg),
      respon: responPer1000(posts),
      medPf,
      cal,
      postDays: cal.filter((c) => c.posts > 0).length,
      vs,
      above: vs.filter((v) => v.ratio >= 1).length,
      top: [...posts].sort((a, b) => b.views - a.views).slice(0, 6),
      lastPost,
      saran: saranMingguIni(platform),
      target: weeklyTarget(platform),
      covViews: cakupan("views", period, platform, 0, A.akhirGrafik),
      covInter: cakupan("interactions", period, platform, 0, A.akhirGrafik),
    };
  }, [period, platform, ds, akhir, A.akhirGrafik]);

  const harianViews = D.covViews.status === "penuh" || D.covViews.status === "sebagian";
  const harianInter = D.covInter.status === "penuh" || D.covInter.status === "sebagian";
  const m: Metric = harianInter ? metric : "views";
  const line = useMemo(() => seriesByDay(period, platform, m as keyof Daily, A.akhirGrafik), [period, platform, m, ds, A.akhirGrafik]);
  const pk = useMemo(() => (m === "views" ? peaks(period, platform, 2, A.akhirGrafik) : []), [period, platform, m, ds, A.akhirGrafik]);

  if (!hasData(ps))
    return (
      <>
        <PageHeader title={t("Halo, {nama}", { nama })} sub="Dashboard-mu masih kosong. Mulai dengan impor data." />
        <Filters ringkasan />
        <EmptyData platformName={satu ? PLATFORM_LABEL[satu] : undefined} />
      </>
    );

  const { a, prev, er, utama, w, cocok } = A;
  const simpan = (key: AkunKey) => (v: number | null) => satu && setPeriode((l) => isiManual(l, satu, w, key, v));
  const isi = (key: AkunKey, judul: string, minus = false) => (satu ? { judul, minus, simpan: simpan(key) } : undefined);
  const kosongTeks = satu ? undefined : "Pilih TikTok atau Instagram di atas untuk mengisi";
  const naik = (key: AkunKey) => {
    const n = a[key];
    const p = prev[key];
    if (!n || !p || !p.v || !sebanding(n, p)) return undefined;
    return <Delta value={(n.v - p.v) / Math.abs(p.v)} label={`vs ${hari} sebelumnya`} />;
  };
  const rentangSebelum = prev.views ? rentangPendek(prev.views) : null;
  const dViews = a.views && prev.views?.v && sebanding(a.views, prev.views) ? (a.views.v - prev.views.v) / prev.views.v : undefined;
  // Gabungan: tiap platform punya rentang data terbarunya sendiri, tulis semuanya
  const rentangPf = ps.map((p) => ({ p, r: rentangPendek(A.ws[p]) }));
  const kicker = satu || new Set(rentangPf.map((x) => x.r)).size === 1 ? rentangPendek(utama) : rentangPf.map((x) => `${PLATFORM_LABEL[x.p]} ${x.r}`).join(" · ");

  // kalimat utama hero
  const judul = a.views ? t("{v} views dalam {h} terakhir", { v: compact(a.views.v), h: hariT }) : t("Views {h} terakhir belum ada", { h: hariT });
  const subJudul = a.views
    ? [
        dViews !== undefined ? `${dViews >= 0 ? "Naik" : "Turun"} ${pct(Math.abs(dViews), 0)} dari ${hari} sebelumnya (${rentangSebelum}).` : null,
        a.views.ket?.startsWith("hanya") ? `Views ${a.views.ket}; platform lain belum punya angka ${hari} ini.` : null,
        D.posts.length ? `${D.posts.length} postingan diunggah di periode ini.` : "Tidak ada postingan baru di periode ini, views datang dari konten lama.",
      ]
        .filter(Boolean)
        .join(" ")
    : satu
      ? `Isi angkanya di kotak Views di bawah, atau upload screenshot ${satu === "instagram" ? "Insight Instagram" : "TikTok Studio"} ${hari} di menu Impor.`
      : "Pilih TikTok atau Instagram di atas untuk mengisi angkanya.";

  // ---------- kotak hero ----------
  const net = a.netFollowers;
  const subNet = a.follows && a.unfollows ? `${num(a.follows.v)} follow, ${num(a.unfollows.v)} unfollow` : cocok?.akun.followers ? `Total followers sekarang ${num(cocok.akun.followers)}` : undefined;
  const subEr = a.interactions ? `${num(a.interactions.v)} interaksi dari ${a.views ? compact(a.views.v) : "?"} views` : undefined;
  const kosongEr = !a.views ? "Butuh angka views dulu" : undefined;
  const subPv = [a.views && a.profileVisits ? `${pct(a.profileVisits.v / Math.max(1, a.views.v), 1)} dari views` : null, a.linkTaps ? `${num(a.linkTaps.v)} klik link bio` : null].filter(Boolean).join(" · ") || undefined;
  const avgViews = D.posts.length ? sum(D.posts, (p) => p.views) / D.posts.length : 0;
  const subPost = D.posts.length
    ? `rata-rata ${compact(avgViews)} views per postingan`
    : D.lastPost >= 0 && D.lastPost < w.s
      ? `postingan terakhir yang diimpor: ${dateY(dateOf(D.lastPost))}`
      : "belum ada yang diunggah";

  // ---------- corong: views → kunjungan profil → follow ----------
  const fun = [
    a.views && { label: "Views", value: a.views.v, hint: "kontenmu ditonton" },
    a.profileVisits && { label: "Kunjungan profil", value: a.profileVisits.v, hint: "penasaran lalu buka profilmu" },
    a.follows && { label: "Follow", value: a.follows.v, hint: "jadi followers" },
  ].filter(Boolean) as { label: string; value: number; hint: string }[];
  const showFunnel = fun.length >= 2 && fun[0].label === "Views";
  const per1000 = (label: string) => {
    const s = fun.find((x) => x.label === label);
    return s && a.views ? num(Math.round((s.value / Math.max(1, a.views.v)) * 1000)) : null;
  };

  // ---------- dari mana views (Instagram: followers vs bukan, per jenis konten) ----------
  const fv = cocok?.akun.followerViews;
  const nfv = cocok?.akun.nonFollowerViews;
  const tipe = cocok?.viewsByType
    ? Object.entries(cocok.viewsByType)
        .filter(([, v]) => v > 0)
        .map(([label, v]) => ({ label: JENIS[label] ?? label, v, i: cocok.interactionsByType?.[label] }))
        .sort((x, y) => y.v - x.v)
    : [];
  const showAsal = !!cocok && ((fv !== undefined && nfv !== undefined && fv + nfv > 0) || tipe.length >= 2);
  const tipeMaks = Math.max(1, ...tipe.map((t) => t.v));
  const tipeTerbaik = tipe.filter((t) => t.i !== undefined && t.v >= 100).sort((x, y) => y.i! / y.v - x.i! / x.v)[0];

  // ---------- gabungan: porsi tiap platform ----------
  const kolomShare = (["views", "interactions", "profileVisits"] as AkunKey[])
    .filter((key) => ps.every((p) => A.per[p]?.[key] && A.per[p][key]!.v >= 0) && ps.some((p) => A.per[p][key]!.v > 0))
    .map((key) => {
      const t = sum(ps, (p) => A.per[p][key]!.v) || 1;
      return { label: key === "views" ? "Views" : key === "interactions" ? "Interaksi" : "Kunjungan profil", parts: ps.map((p) => ({ key: p, pct: A.per[p][key]!.v / t })) };
    });
  const showShare = !satu && ps.length > 1 && kolomShare.length > 0;
  const shareTop = showShare ? [...kolomShare[0].parts].sort((x, y) => y.pct - x.pct)[0] : null;

  const showBt = D.posts.length >= 3;
  const lineTotal = line.series.reduce((acc, s) => acc + sum(s.values, (v) => v), 0);
  const leader = [...line.series].sort((x, y) => sum(y.values, (v) => v) - sum(x.values, (v) => v))[0];

  // ---------- target: target bulanan disesuaikan ke panjang periode, dibanding angka yang SAMA dengan kotak di kiri ----------
  const skala = period === 365 ? 12 : period / 30;
  const tViews = Math.max(1, Math.round(tgt.views * skala));
  const tFol = Math.max(1, Math.round(tgt.followers * skala));
  const tPost = Math.max(1, Math.round(tgt.posts * skala));
  const kalimatTarget = [
    a.views ? (a.views.v >= tViews ? `Target views ${hari} tercapai.` : `Views ${hari} ini ${pct(a.views.v / tViews, 0)} dari target.`) : `Isi angka views ${hari} supaya target bisa dihitung.`,
    net && net.v < 0 ? "Followers masih minus, jadi lingkarannya dihitung 0 sampai kembali positif." : null,
    D.posts.length < tPost ? `Kurang ${tPost - D.posts.length} postingan dari target.` : "Target postingan tercapai.",
  ]
    .filter(Boolean)
    .join(" ");
  const nBaris = [showFunnel, showShare || showAsal, showBt].filter(Boolean).length;

  return (
    <>
      <PageHeader title={t("Halo, {nama}", { nama })} sub={t("Semua angka di halaman ini untuk {p}, {h} terakhir. Ganti periode di bawah, semua bagian ikut berubah.", { p: nmPlatform, h: hariT })} />
      <Filters ringkasan />
      <KelengkapanBanner />

      {/* ---------- Hero periode + target ---------- */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative flex flex-col overflow-hidden rounded-3xl bg-hero p-5 text-on-hero sm:p-6 lg:col-span-8">
          <motion.span aria-hidden className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-on-hero/15" animate={{ scale: [1, 1.08, 1], rotate: [0, 8, 0] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold uppercase tracking-wide opacity-80">
                {nmPlatform} · {t("{h} terakhir", { h: hariT })} · {kicker}
              </p>
              <h2 className="font-display mt-1 max-w-xl text-[22px] font-bold leading-snug sm:text-[26px]">{judul}</h2>
              <p className="mt-1 max-w-xl text-[13px] opacity-85">{subJudul}</p>
            </div>
            <IlTren className="hidden h-20 w-24 shrink-0 text-on-hero sm:block" />
          </div>
          <div className="relative mb-3 mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-2.5 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1">
            <Ubin key={`v${k}`} label="Views" v={a.views?.v} f={a.views?.bulat ? singkat : num} delta={naik("views")} asal={sumberTeks(a.views, utama)} isi={isi("views", `Total views ${hari} terakhir`)} kosong={kosongTeks} />
            <Ubin
              key={`n${k}`}
              label="Followers baru"
              v={net?.v}
              f={plusNum}
              sub={subNet}
              asal={sumberTeks(net, utama)}
              delta={prev.netFollowers && net && sebanding(net, prev.netFollowers) ? <span className="block text-[10.5px] text-ink-2">{hari} sebelumnya {plusNum(prev.netFollowers.v)}</span> : undefined}
              isi={isi("netFollowers", "Followers bersih (follow − unfollow), boleh minus", true)}
              kosong={kosongTeks}
            />
            <Ubin
              key={`e${k}`}
              label="Engagement"
              v={er}
              f={(n) => pct(n, 1)}
              sub={subEr}
              asal={sumberTeks(a.interactions, utama)}
              delta={er !== undefined && A.prevEr ? <Delta value={(er - A.prevEr) / A.prevEr} label={`vs ${hari} sebelumnya`} /> : undefined}
              isi={a.views ? isi("interactions", `Total interaksi ${hari} terakhir (suka + komentar + bagikan${satu === "instagram" ? " + simpan" : ""})`) : undefined}
              kosong={kosongEr ?? kosongTeks}
            />
            <Ubin key={`p${k}`} label="Kunjungan profil" v={a.profileVisits?.v} f={a.profileVisits?.bulat ? singkat : num} sub={subPv} delta={naik("profileVisits")} asal={sumberTeks(a.profileVisits, utama)} isi={isi("profileVisits", `Kunjungan profil ${hari} terakhir`)} kosong={kosongTeks} />
            <Ubin
              key={`o${k}`}
              label="Postingan baru"
              v={D.posts.length}
              f={num}
              sub={subPost}
              delta={D.prevPosts.length ? <span className="block text-[10.5px] text-ink-2">{hari} sebelumnya {D.prevPosts.length}</span> : undefined}
            />
          </div>
          <Link href="/impor#data-periode" className="relative mb-3 self-start text-[12.5px] font-semibold underline decoration-on-hero/40 underline-offset-2 hover:decoration-on-hero">
            {t("Lihat dan ubah semua angka per periode →")}
          </Link>
          {D.saran[0] && (
            <Link href="/saran" className="relative flex items-center lg:mt-auto gap-3 rounded-2xl border-2 border-on-hero/30 px-4 py-3 text-on-hero transition hover:bg-on-hero/10">
              <Icon name="spark" className="h-5 w-5 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-[11.5px] opacity-70">{t("Saran utama untukmu")}</span>
                <span className="block truncate text-[14px] font-semibold">{D.saran[0].judul}</span>
              </span>
              <Icon name="arrow" className="h-4 w-4 shrink-0" />
            </Link>
          )}
        </motion.section>

        <Card className="lg:col-span-4">
          <CardHead
            title={t("Target {h}", { h: hariT })}
            sub={`Target bulanan${tgt.auto ? " otomatis" : "-mu"}, disesuaikan ke ${hari}`}
            right={<button onClick={() => setEditTarget(true)} className="rounded-lg border border-line px-2.5 py-1 text-[12px] font-semibold hover:bg-hl-soft">Ubah</button>}
          />
          <TargetEditor open={editTarget} onClose={() => setEditTarget(false)} />
          <GoalRings
            animKey={k}
            goals={[
              { label: "Views", value: a.views?.v ?? 0, target: tViews, display: a.views ? `${compact(a.views.v)} / ${compact(tViews)}` : `belum ada / ${compact(tViews)}`, color: "var(--d-blue)" },
              { label: "Followers baru", value: net?.v ?? 0, target: tFol, display: net ? `${plus(net.v)} / ${num(tFol)}` : `belum ada / ${num(tFol)}`, color: "var(--d-soft)" },
              { label: "Postingan", value: D.posts.length, target: tPost, display: `${D.posts.length} / ${tPost} post`, color: "var(--d-ink)" },
            ]}
          />
          <Insight>{kalimatTarget}</Insight>
        </Card>
      </div>

      {/* ---------- Temuan dari postingan di periode ini ---------- */}
      <Temuan f={platform} days={period} akhir={akhir} />

      {/* ---------- Views per hari: hanya kalau angka per harinya memang ada ---------- */}
      {harianViews && line.series.length > 0 && (
        <div className="mt-3">
          <ChartCard
            title={t(`${METRIC_LABEL[m]} per hari`)}
            sub={`${line.labels[0]} – ${line.labels.at(-1)}${D.covViews.status === "sebagian" ? ` · ${D.covViews.singkat ?? "sebagian hari belum ada datanya"}` : line.series.length > 1 ? " · tumpukan per platform" : ""}`}
            right={
              harianInter ? (
                <Segmented<Metric>
                  size="sm"
                  label="Metrik"
                  value={m}
                  onChange={setMetric}
                  options={[
                    { value: "views" as Metric, label: "Views" },
                    { value: "interactions" as Metric, label: "Interaksi" },
                  ]}
                />
              ) : undefined
            }
            table={{ columns: ["Tanggal", ...line.series.map((s) => PLATFORM_LABEL[s.platform])], rows: line.labels.map((l, i) => [l, ...line.series.map((s) => ({ v: s.values[i], t: num(s.values[i]) }))]), total: true, warna: [undefined, ...line.series.map((s) => PLATFORM_COLOR[s.platform])] }}
          >
            <StackedArea
              animKey={`${k}${m}`}
              ariaLabel={`Grafik ${METRIC_LABEL[m]} per hari`}
              labels={line.labels}
              format={num}
              yFormat={compact}
              annotations={pk}
              series={line.series.map((s) => ({ key: s.platform, label: PLATFORM_LABEL[s.platform], color: PLATFORM_COLOR[s.platform], values: s.values }))}
            />
            <Insight>
              {leader && line.series.length > 1 ? (
                <>
                  <b>{PLATFORM_LABEL[leader.platform]}</b> menyumbang {pct(sum(leader.values, (v) => v) / Math.max(1, lineTotal), 0)} {METRIC_LABEL[m].toLowerCase()} di periode ini.
                  {pk[0] && <> Hari tertinggi dipicu {pk[0].text}.</>}
                </>
              ) : (
                <>Total {compact(lineTotal)} {METRIC_LABEL[m].toLowerCase()} dalam {hari}.{pk[0] && <> Hari tertinggi dipicu {pk[0].text}.</>}</>
              )}
            </Insight>
          </ChartCard>
        </div>
      )}

      {/* ---------- Corong, asal views / porsi platform, jam ---------- */}
      {nBaris > 0 && (
        <div className={`mt-3 grid gap-3 md:grid-cols-2 ${COLS[nBaris]}`}>
          {showFunnel && (
            <Card>
              <CardHead title={t("Dari penonton jadi followers")} sub={`${hari} terakhir · persen dari langkah sebelumnya`} />
              <Funnel animKey={k} steps={fun} />
              <Insight>
                Dari setiap 1.000 views, <b>{per1000("Kunjungan profil") ?? "?"}</b> membuka profilmu
                {per1000("Follow") ? <> dan <b>{per1000("Follow")}</b> jadi followers</> : null}.
              </Insight>
            </Card>
          )}

          {showAsal && cocok && (
            <Card>
              <CardHead title={t("Dari mana views-mu")} sub={`Instagram · ${rentangPendek(cocok)}`} />
              {fv !== undefined && nfv !== undefined && fv + nfv > 0 && (
                <div>
                  <div className="flex h-7 overflow-hidden rounded-lg" role="img" aria-label={`Followers ${pct(fv / (fv + nfv), 0)}, belum follow ${pct(nfv / (fv + nfv), 0)}`}>
                    <motion.div key={`f${k}`} initial={{ width: 0 }} animate={{ width: `${(fv / (fv + nfv)) * 100}%` }} className="h-full bg-[var(--c1)]" />
                    <div className="h-full flex-1 bg-[var(--c3)]" />
                  </div>
                  <div className="mt-1 flex justify-between gap-2 text-[12px]">
                    <span><b>{pct(fv / (fv + nfv), 0)}</b> dari followers ({num(fv)})</span>
                    <span className="text-right"><b>{pct(nfv / (fv + nfv), 0)}</b> dari yang belum follow ({num(nfv)})</span>
                  </div>
                </div>
              )}
              {tipe.length >= 2 && (
                <ul className="mt-3 space-y-1.5">
                  {tipe.map((t) => (
                    <li key={t.label}>
                      <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                        <span className="font-medium">{t.label}</span>
                        <span className="tnum">
                          <b>{singkat(t.v)}</b> views{t.i !== undefined && <span className="text-ink-2"> · {num(t.i)} interaksi</span>}
                        </span>
                      </div>
                      <div className="mt-0.5 h-1.5 rounded-full bg-line/60">
                        <motion.div key={`${t.label}${k}`} className="h-full rounded-full bg-[var(--seq)]" initial={{ width: 0 }} animate={{ width: `${(t.v / tipeMaks) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <Insight>
                {fv !== undefined && nfv !== undefined && fv + nfv > 0 && (
                  <>{nfv / (fv + nfv) < 0.3 ? "Kebanyakan views datang dari followers. Supaya ditemukan orang baru, perbanyak Reels." : "Banyak views datang dari orang yang belum follow, artinya kontenmu sedang menjangkau penonton baru."} </>
                )}
                {tipeTerbaik && <>Yang paling banyak direspons: <b>{tipeTerbaik.label}</b>, {num(Math.round((tipeTerbaik.i! / tipeTerbaik.v) * 1000))} interaksi tiap 1.000 views.</>}
              </Insight>
            </Card>
          )}

          {showShare && !showAsal && (
            <Card>
              <CardHead title={t("Platform mana yang menghasilkan?")} sub={`Porsi tiap platform, ${hari} terakhir`} />
              <Ribbon animKey={k} cols={kolomShare.map((c) => ({ label: c.label, parts: c.parts }))} names={PLATFORM_LABEL} colors={PLATFORM_COLOR} />
              {shareTop && (
                <Insight>
                  <b>{PLATFORM_LABEL[shareTop.key as Platform]}</b> memberi {pct(shareTop.pct, 0)} dari semua views di periode ini.
                </Insight>
              )}
            </Card>
          )}

          {showBt && (
            <ChartCard
              title={t("Jam unggah terbaik")}
              sub={`Rata-rata views per hari dan jam unggah, dari ${D.posts.length} postingan di ${hari} terakhir`}
              table={{ columns: ["Hari", ...D.bt.blocks], rows: D.bt.grid.map((r, i) => [HARI[i], ...r.map((v) => ({ v, t: v ? compact(v) : "–" }))]), mode: "heat" }}
            >
              <Heatmap animKey={k} rows={HARI} cols={D.bt.blocks} values={D.bt.grid} format={(v) => (v ? `${compact(v)} views` : "belum ada post")} caption={(r, c, v) => `${r} ${c}: ${v}`} />
              <Insight>
                Postingan yang diunggah <b>{HARI_PANJANG[D.bt.best.d]} jam {D.bt.blocks[D.bt.best.b]}</b> dapat {x1(D.btTimes)} views dari rata-rata postinganmu di periode ini.
              </Insight>
            </ChartCard>
          )}
        </div>
      )}

      {/* ---------- Respons penonton, postingan vs biasanya ---------- */}
      {D.vs.length >= 3 && (
        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
          {D.respon.rows.length >= 2 && <Respon r={D.respon} animKey={k} />}
          <Card className={D.respon.rows.length >= 2 ? "lg:col-span-5" : "lg:col-span-12"}>
            <CardHead title={`${D.vs.length} postingan terakhir di periode ini`} sub="Garis tengah = views biasanya di platformnya. Kanan = lebih tinggi." />
            <Lollipop
              animKey={k}
              items={D.vs.map((v) => {
                const t = dateOf(v.post.day);
                return { id: v.post.id, label: v.post.title, sub: `${PLATFORM_LABEL[v.post.platform]} · ${dateY(t)}`, ratio: v.ratio, tag: `${t.getUTCDate()}/${t.getUTCMonth() + 1}` };
              })}
            />
            {D.vs.length >= 3 && (
              <Insight>
                {(() => {
                  const top = [...D.vs].sort((x, y) => y.ratio - x.ratio)[0];
                  return (
                    <>
                      <b>{D.above} dari {D.vs.length}</b> postingan dapat views di atas biasanya. Tertinggi: “{top.post.title.slice(0, 50)}” ({kali(top.ratio)} dari biasanya).
                    </>
                  );
                })()}
              </Insight>
            )}
          </Card>
        </div>
      )}

      {/* ---------- Postingan teratas + kalender ---------- */}
      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHead
            title={t("Postingan teratas")}
            sub={`Diunggah dalam ${hari} terakhir`}
            right={
              <Link href="/postingan" className="flex items-center gap-1 text-[12.5px] font-semibold text-link">
                Semua <Icon name="arrow" className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {!D.top.length && <p className="rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Tidak ada postingan yang diunggah dalam {hari} terakhir{D.lastPost >= 0 ? `. Postingan terakhir yang diimpor: ${dateY(dateOf(D.lastPost))}` : ""}.</p>}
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
                      <motion.div className="h-full rounded-full" style={{ background: PLATFORM_COLOR[p.platform] }} initial={{ width: 0 }} animate={{ width: `${(p.views / Math.max(1, mx)) * 100}%` }} transition={{ delay: 0.2 + i * 0.05, type: "spring", stiffness: 100, damping: 18 }} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-2">
                      {PLATFORM_LABEL[p.platform]} · {p.format} · engagement {pct(engagement(p))} · {kali(p.views / Math.max(1, D.medPf[p.platform]))} dari biasanya
                    </p>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </Card>

        <Card className="min-w-0 lg:col-span-5">
          <CardHead title={t("Kalender posting")} sub={`${hari} terakhir · warna lebih gelap = views lebih banyak`} />
          <CalendarHeat animKey={k} days={D.cal} />
          <Insight>
            Kamu posting di <b>{D.postDays} dari {D.cal.length} hari</b>
            {D.cal.length >= 14 ? <>, rata-rata {(D.cal.reduce((acc, c) => acc + c.posts, 0) / (D.cal.length / 7)).toFixed(1).replace(".", ",")} postingan per minggu (target {D.target})</> : null}.
          </Insight>
        </Card>
      </div>
    </>
  );
}
