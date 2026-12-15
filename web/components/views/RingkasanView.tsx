"use client";
// Ringkasan: SEMUA bagian mengikuti platform dan periode yang dipilih di atas.
// Hanya angka yang ditampilkan TikTok Studio / Instagram Insights (atau dari sinkron & file ekspor), dalam bentuk yang sama.
// Angka akun (views, followers baru, suka/interaksi, kunjungan profil) diambil dari lib/ringkas.ts,
// sumber yang sama dengan tabel "Data per periode" di Impor. Angka yang belum ada bisa langsung diisi di kotaknya.
import { bacaAngkaKetik } from "@/lib/lokal";
import { motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { IlTren } from "../ui/Ilustrasi";
import { RingkasanRangkai } from "./RingkasanRangkai";
import { KelengkapanBanner } from "./Kelengkapan";
import { CalendarHeat } from "../charts/CalendarHeat";
import { ChartCard } from "../charts/ChartCard";
import { TargetBar } from "../charts/TargetBar";
import { StackedArea } from "../charts/StackedArea";
import { Card, CardHead } from "../ui/Card";
import { CountUp } from "../ui/CountUp";
import { Delta } from "../ui/Delta";
import { Icon } from "../ui/Icon";
import { Insight } from "../ui/Insight";
import { Modal, Field, inputCls, btnCls, btnGhost } from "../ui/Modal";
import { Filters, PageHeader } from "./PageHeader";
import { cakupan, calendarDays, goalTargets, platformsOf, postsIn, seriesByDay, sum } from "@/lib/data";
import { PROFILE } from "@/lib/demo";
import { DS, dateOf, hasData, type Target } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth";
import { useLocal } from "@/lib/store";
import { EmptyData } from "./EmptyData";
import { compact, num, pct, dateY, plus, plusNum, singkat } from "@/lib/format";
import { saranMingguIni } from "@/lib/insights";
import { PLATFORM_COLOR, PLATFORM_LABEL } from "@/lib/platforms";
import { usePrefs } from "@/lib/prefs";
import { hariDalam, useBahasa, useT } from "@/lib/i18n";
import type { Platform } from "@/lib/types";
import { rentangPendek, type AkunKey } from "@/lib/periode";
import { ASAL_LABEL, angkaGabungan, angkaPlatform, angkaSebelum, isiManual, jendelaPlatform, labelHari, periodeCocok, tulisNilai, type Angka, type JendelaHari, type Nilai } from "@/lib/ringkas";
import { Pas } from "../ui/Pas";

// Nama jenis konten. Kunci mentah Instagram dari sinkron lama (CAROUSEL_ITEM, dll.) ikut dipetakan; yang bukan jenis konten (DEFAULT_DO_NOT_USE) dibuang.
const JENIS: Record<string, string> = {
  Posts: "Foto & carousel", POST: "Foto & carousel", CAROUSEL_CONTAINER: "Foto & carousel", CAROUSEL_ITEM: "Foto & carousel",
  Reels: "Reels", REEL: "Reels", Stories: "Story", STORY: "Story", "Live videos": "Live", Live: "Live", LIVE: "Live",
  Videos: "Video", Iklan: "Iklan", AD: "Iklan",
};
/** warna garis interaksi: oranye, kontras dengan warna platform di semua tema */
const GARIS_INTER = "#ef7d22";
function perJenis(views: Record<string, number>, inter?: Record<string, number>) {
  const m = new Map<string, { label: string; v: number; i?: number }>();
  for (const [k, v] of Object.entries(views)) {
    // label buatan manusia (dari impor) tetap tampil; konstanta mentah API yang tak dikenal dibuang
    const label = JENIS[k] ?? (/^[A-Z0-9_]+$/.test(k) ? null : k);
    if (!label || !(v > 0)) continue;
    const x = m.get(label) ?? { label, v: 0 };
    x.v += v;
    if (inter?.[k] !== undefined) x.i = (x.i ?? 0) + inter[k];
    m.set(label, x);
  }
  return [...m.values()].sort((a, b) => b.v - a.v);
}

/** Ubah "12.345" / "-69" / "1,2 rb" sederhana jadi angka bulat. */
const bacaAngka = (s: string) => {
  const t = s.trim().replace(/−/g, "-").replace(/\s/g, "");
  if (!/^-?[\d.,]+$/.test(t)) return null;
  const n = bacaAngkaKetik(t);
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
        <Pas className="font-bold tnum text-[18px] sm:text-[22px]"><CountUp value={v} format={f} /></Pas>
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
          <button className={btnCls} type="submit" form="form-target"><Icon name="save" className="h-4 w-4 shrink-0" />Simpan</button>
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
  const meta = session?.user.user_metadata ?? {};
  // akun undangan belum punya nama: pakai bagian depan email yang dirapikan (tanpa angka, huruf depan kapital)
  const dariEmail = (session?.user.email?.split("@")[0] ?? "").split(/[._\-+]/)[0].replace(/\d+/g, "");
  const nama = profil.nama || (meta.nama as string | undefined) || (meta.name as string | undefined) || (meta.full_name as string | undefined) || (dariEmail ? dariEmail[0].toUpperCase() + dariEmail.slice(1) : "") || "kreator";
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
    // rentang utama = rentang angka views (atau angka pertama yang ada), supaya tanggal di judul sama dengan angkanya
    const acuan = a.views ?? Object.values(a)[0];
    const utama = acuan && satu ? { start: acuan.start, end: acuan.end } : { start: w.start, end: w.end };
    const cocok = satu ? periodeCocok(periode, satu, w) : undefined;
    // grafik per hari: berakhir di hari terakhir yang punya views per hari
    const akhirHarian = Math.max(-1, ...ps.map((p) => DS.sumber?.[p]?.views).map((sb) => (sb?.jenis === "harian" && sb.hari.size ? Math.max(...sb.hari) : -1)));
    return { w, ws, per, a, prev, utama, cocok, akhirGrafik: !DS.sumber ? ds.days - 1 : Math.min(ds.days - 1, akhirHarian) };
  }, [period, platform, periode, ds]);
  const akhir = A.w.e;

  // ---------- postingan di periode ini ----------
  const D = useMemo(() => {
    const posts = postsIn(period, platform, 0, akhir);
    const prevPosts = postsIn(period, platform, 1, akhir);
    const cal = calendarDays(platform, period, akhir);
    const lastPost = Math.max(-1, ...DS.posts.filter((p) => ps.includes(p.platform)).map((p) => p.day));
    return {
      posts,
      prevPosts,
      cal,
      postDays: cal.filter((c) => c.posts > 0).length,
      top: [...posts].sort((a, b) => b.views - a.views).slice(0, 6),
      lastPost,
      saran: saranMingguIni(platform),
      covViews: cakupan("views", period, platform, 0, A.akhirGrafik),
      covInter: cakupan("interactions", period, platform, 0, A.akhirGrafik),
    };
  }, [period, platform, ds, akhir, A.akhirGrafik]);

  const harianViews = D.covViews.status === "penuh" || D.covViews.status === "sebagian";
  const harianInter = D.covInter.status === "penuh" || D.covInter.status === "sebagian";
  const line = useMemo(() => seriesByDay(period, platform, "views", A.akhirGrafik), [period, platform, ds, A.akhirGrafik]);
  // interaksi per hari digabung ke grafik views sebagai garis bersumbu kanan
  const interHari = useMemo(() => {
    if (!harianInter) return null;
    const li = seriesByDay(period, platform, "interactions", A.akhirGrafik);
    const v = line.labels.map((_, i) => li.series.reduce((a, s) => a + (s.values[i] ?? 0), 0));
    return v.some((x) => x > 0) ? v : null;
  }, [period, platform, ds, A.akhirGrafik, harianInter, line]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!hasData(ps))
    return (
      <>
        <PageHeader title={t("Halo, {nama}", { nama })} sub="Dashboard-mu masih kosong. Mulai dengan impor data." />
        <Filters ringkasan />
        <EmptyData platformName={satu ? PLATFORM_LABEL[satu] : undefined} />
      </>
    );

  const { a, prev, utama, w, cocok } = A;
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
  const judul = a.views ? t("{v} views dalam {h} terakhir", { v: tulisNilai(a.views), h: hariT }) : t("Views {h} terakhir belum ada", { h: hariT });
  const subJudul = a.views
    ? [
        dViews !== undefined ? `${dViews >= 0 ? "Naik" : "Turun"} ${pct(Math.abs(dViews), 0)} dari ${hari} sebelumnya (${rentangSebelum}).` : null,
        a.views.ket?.startsWith("hanya") ? `Views ${a.views.ket}; platform lain belum punya angka ${hari} ini.` : null,
        D.posts.length ? `${D.posts.length} postingan diunggah di periode ini.` : "Tidak ada postingan baru di periode ini, views datang dari konten lama.",
      ]
        .filter(Boolean)
        .join(" ")
    : satu
      ? satu === "instagram"
        ? `Kalau Instagram sudah terhubung, tekan Sinkronkan di menu Impor. Bisa juga isi angkanya di kotak Views di bawah, atau upload screenshot Insight ${hari}.`
        : `Isi angkanya di kotak Views di bawah, atau upload screenshot TikTok Studio ${hari} di menu Impor.`
      : "Pilih TikTok atau Instagram di atas untuk mengisi angkanya.";

  // ---------- kotak hero ----------
  // tanpa angka bersih (Instagram hanya mengirim followers baru per hari): tampilkan followers baru, dan katakan begitu
  const hanyaFollow = !a.netFollowers && !!a.follows;
  const net = a.netFollowers ?? a.follows;
  const netPrev = hanyaFollow ? prev.follows : prev.netFollowers;
  const subNet = a.follows && a.unfollows ? `${num(a.follows.v)} follow, ${num(a.unfollows.v)} unfollow` : hanyaFollow ? "follow baru, unfollow belum ada" : cocok?.akun.followers ? `Total followers sekarang ${num(cocok.akun.followers)}` : undefined;
  // kotak ke-3: Instagram menampilkan Interaksi (total), TikTok menampilkan Suka, Komentar, Bagikan terpisah
  const ig = satu === "instagram";
  // TikTok: kalau suka per hari belum tersimpan (file Overview lama) tapi interaksinya ada, tampilkan Interaksi, bukan kotak kosong
  const k3: AkunKey = ig || (!a.likes && a.interactions) ? "interactions" : "likes";
  const n3 = a[k3];
  const subK3 = !ig && k3 === "interactions" ? "suka + komentar + bagikan" : [ig && a.likes ? `${tulisNilai(a.likes)} suka` : null, a.comments ? `${tulisNilai(a.comments)} komentar` : null, a.shares ? `${tulisNilai(a.shares)} ${ig ? "dibagikan" : "bagikan"}` : null, ig && a.saves ? `${tulisNilai(a.saves)} disimpan` : null].filter(Boolean).join(" · ") || undefined;
  const subPv = a.linkTaps ? `${num(a.linkTaps.v)} klik link bio` : undefined;
  const subPost = D.posts.length
    ? "diunggah di periode ini"
    : D.lastPost >= 0 && D.lastPost < w.s
      ? `postingan terakhir yang diimpor: ${dateY(dateOf(D.lastPost))}`
      : "belum ada yang diunggah";

  // ---------- dari mana views (Instagram: followers vs bukan, per jenis konten) ----------
  const fv = cocok?.akun.followerViews;
  const nfv = cocok?.akun.nonFollowerViews;
  const tipe = cocok?.viewsByType ? perJenis(cocok.viewsByType, cocok.interactionsByType) : [];
  const showAsal = !!cocok && ((fv !== undefined && nfv !== undefined && fv + nfv > 0) || tipe.length >= 2);
  const tipeMaks = Math.max(1, ...tipe.map((t) => t.v));

  // ---------- target: target bulanan disesuaikan ke panjang periode, dibanding angka yang SAMA dengan kotak di kiri ----------
  const skala = period === 365 ? 12 : period / 30;
  const tViews = Math.max(1, Math.round(tgt.views * skala));
  const tFol = Math.max(1, Math.round(tgt.followers * skala));
  const tPost = Math.max(1, Math.round(tgt.posts * skala));
  const kalimatTarget = [
    a.views ? (a.views.v >= tViews ? `Target views ${hari} tercapai.` : `Views ${hari} ini ${pct(a.views.v / tViews, 0)} dari target.`) : `Isi angka views ${hari} supaya target bisa dihitung.`,
    net && net.v < 0 ? "Followers masih minus, jadi progresnya dihitung 0 sampai kembali positif." : null,
    D.posts.length < tPost ? `Kurang ${tPost - D.posts.length} postingan dari target.` : "Target postingan tercapai.",
  ]
    .filter(Boolean)
    .join(" ");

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
              delta={netPrev && net && sebanding(net, netPrev) ? <span className="block text-[10.5px] text-ink-2">{hari} sebelumnya {plusNum(netPrev.v)}</span> : undefined}
              isi={isi("netFollowers", "Followers bersih (follow − unfollow), boleh minus", true)}
              kosong={kosongTeks}
            />
            <Ubin
              key={`e${k}`}
              label={k3 === "interactions" ? "Interaksi" : "Suka"}
              v={n3?.v}
              f={n3?.bulat ? singkat : num}
              sub={subK3}
              delta={naik(k3)}
              asal={sumberTeks(n3, utama)}
              isi={isi(k3, ig ? `Total interaksi ${hari} terakhir, seperti di Insights` : k3 === "interactions" ? `Total interaksi ${hari} terakhir` : `Total suka ${hari} terakhir`)}
              kosong={kosongTeks}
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
                <span className="block [overflow-wrap:anywhere] text-[14px] font-semibold">{D.saran[0].judul}</span>
              </span>
              <Icon name="arrow" className="h-4 w-4 shrink-0" />
            </Link>
          )}
        </motion.section>

        <Card className="flex flex-col lg:col-span-4">
          <CardHead
            title={t("Target {h}", { h: hariT })}
            sub={`Target bulanan${tgt.auto ? " otomatis" : "-mu"}, disesuaikan ke ${hari}`}
            right={<button onClick={() => setEditTarget(true)} className="rounded-lg border border-line px-2.5 py-1 text-[12px] font-semibold hover:bg-hl-soft">Ubah</button>}
          />
          <TargetEditor open={editTarget} onClose={() => setEditTarget(false)} />
          <div className="flex flex-1 flex-col justify-center py-1">
          <TargetBar
            animKey={k}
            goals={[
              { label: "Views", value: a.views?.v ?? 0, target: tViews, nilai: a.views ? tulisNilai(a.views) : "belum ada", sasaran: compact(tViews), sisa: compact(Math.max(0, tViews - (a.views?.v ?? 0))), color: "var(--d-blue)", kosong: !a.views },
              { label: "Followers baru", value: net?.v ?? 0, target: tFol, nilai: net ? plus(net.v) : "belum ada", sasaran: num(tFol), sisa: num(Math.max(0, tFol - Math.max(0, net?.v ?? 0))), color: "var(--d-soft)", kosong: !net },
              { label: "Postingan", value: D.posts.length, target: tPost, nilai: `${D.posts.length} post`, sasaran: `${tPost} post`, sisa: `${Math.max(0, tPost - D.posts.length)} post`, color: "var(--d-ink)" },
            ]}
          />
          </div>
          <Insight>{kalimatTarget}</Insight>
        </Card>
      </div>

      {/* ---------- Views per hari: hanya kalau angka per harinya memang ada ---------- */}
      {harianViews && line.series.length > 0 && (
        <div className="mt-3">
          <ChartCard
            title={interHari ? t("Views & interaksi per hari") : t("Views per hari")}
            sub={`${line.labels[0]} – ${line.labels.at(-1)}${D.covViews.status === "sebagian" ? ` · ${D.covViews.singkat ?? "sebagian hari belum ada datanya"}` : line.series.length > 1 ? " · views ditumpuk per platform" : ""}`}
            table={{
              columns: ["Tanggal", ...line.series.map((s) => (line.series.length > 1 ? `Views ${PLATFORM_LABEL[s.platform]}` : "Views")), ...(interHari ? ["Interaksi"] : [])],
              rows: line.labels.map((l, i) => [l, ...line.series.map((s) => ({ v: s.values[i], t: num(s.values[i]) })), ...(interHari ? [{ v: interHari[i], t: num(interHari[i]) }] : [])]),
              total: true,
              warna: [undefined, ...line.series.map((s) => PLATFORM_COLOR[s.platform]), ...(interHari ? [GARIS_INTER] : [])],
            }}
          >
            <StackedArea
              animKey={k}
              ariaLabel={interHari ? "Grafik views dan interaksi per hari" : "Grafik views per hari"}
              labels={line.labels}
              format={num}
              yFormat={compact}
              series={line.series.map((s) => ({ key: s.platform, label: line.series.length > 1 ? `Views ${PLATFORM_LABEL[s.platform]}` : "Views", color: PLATFORM_COLOR[s.platform], values: s.values }))}
              garis={interHari ? { label: "Interaksi", color: GARIS_INTER, values: interHari } : undefined}
            />
            <Insight>
              {(() => {
                const tv = line.series.reduce((acc, x) => acc + sum(x.values, (v) => v), 0);
                const ti = interHari ? sum(interHari, (v) => v) : 0;
                return interHari
                  ? `Total ${num(tv)} views dan ${num(ti)} interaksi dalam ${hari}. Rata-rata ${pct(tv ? ti / tv : 0, 1)} penonton berinteraksi. Kalau garis interaksi naik tapi area views datar, kontennya makin mengena.`
                  : `Total ${num(tv)} views dalam ${hari}, dari file ekspor atau sinkron akun.`;
              })()}
            </Insight>
          </ChartCard>
        </div>
      )}

      {/* ---------- Asal views (Instagram Insights) ---------- */}
          {showAsal && cocok && (
            <Card className="mt-3">
              <CardHead title={t("Dari mana views-mu")} sub={`Instagram · ${rentangPendek(cocok)}`} />
              {fv !== undefined && nfv !== undefined && fv + nfv > 0 && (
                <div>
                  <div className="flex h-7 overflow-hidden rounded-lg" role="img" aria-label={`Views dari followers ${num(fv)}, dari bukan followers ${num(nfv)}`}>
                    <motion.div key={`f${k}`} initial={{ width: 0 }} animate={{ width: `${(fv / (fv + nfv)) * 100}%` }} className="h-full bg-[var(--c1)]" />
                    <div className="h-full flex-1 bg-[var(--c3)]" />
                  </div>
                  <div className="mt-1 flex justify-between gap-2 text-[12px]">
                    <span>Followers <b className="tnum">{num(fv)}</b></span>
                    <span className="text-right">Bukan followers <b className="tnum">{num(nfv)}</b></span>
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
              <p className="mt-3 text-[11.5px] text-ink-2">Angka persis dari Insights. Seperti di Instagram, views dari followers dan bukan followers tidak selalu berjumlah sama dengan total views.</p>
            </Card>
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
                      <p className="[overflow-wrap:anywhere] text-[13px] font-medium">{p.title}</p>
                      <p className="tnum shrink-0 text-[13px] font-semibold">{num(p.views)}</p>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-line/60">
                      <motion.div className="h-full rounded-full" style={{ background: PLATFORM_COLOR[p.platform] }} initial={{ width: 0 }} animate={{ width: `${(p.views / Math.max(1, mx)) * 100}%` }} transition={{ delay: 0.2 + i * 0.05, type: "spring", stiffness: 100, damping: 18 }} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-2">
                      {PLATFORM_LABEL[p.platform]} · {p.format} · {dateY(dateOf(p.day))} · {num(p.likes)} suka · {num(p.comments)} komentar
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
            Kamu posting di <b>{D.postDays} dari {D.cal.length} hari</b>.
          </Insight>
        </Card>
      </div>
      <RingkasanRangkai satu={satu} ps={ps} a={a} cocok={cocok} periode={periode} period={period} w={w} posts={D.posts} k={k} akhirGrafik={A.akhirGrafik} />
    </>
  );
}
