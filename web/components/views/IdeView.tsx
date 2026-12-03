"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { BarList } from "../charts/BarList";
import { Card, CardHead } from "../ui/Card";
import { Insight } from "../ui/Insight";
import { Pill, Toast, btnCls, inputCls } from "../ui/Modal";
import { Segmented } from "../ui/Segmented";
import { PageHeader } from "./PageHeader";
import { addDays, TODAY } from "@/lib/cuan";
import { engagement, sum } from "@/lib/data";
import { DS } from "@/lib/dataset";
import { useAuth } from "@/lib/auth";
import { useData } from "@/lib/data-context";
import { compact, num, pct } from "@/lib/format";
import { PLATFORM_COLOR, PLATFORM_LABEL, PLATFORMS } from "@/lib/platforms";
import { uid, useLocal } from "@/lib/store";
import { KONTEN, type Konten } from "@/lib/tugas";
import type { Platform } from "@/lib/types";

interface Ide {
  id: string;
  text: string;
  platform: Platform;
  prioritas: "Tinggi" | "Sedang" | "Rendah";
  sumber: string;
}
const IDE_AWAL: Ide[] = [
  { id: "i1", text: "Hair oil untuk rambut keriting", platform: "tiktok", prioritas: "Tinggi", sumber: "Dari postingan yang berhasil" },
  { id: "i2", text: "5 kesalahan pakai sunscreen", platform: "instagram", prioritas: "Sedang", sumber: "Saran AI" },
  { id: "i3", text: "Rutinitas keramas 5 menit sebelum kampus", platform: "tiktok", prioritas: "Tinggi", sumber: "Saran AI" },
  { id: "i4", text: "Belanja skincare di bawah 100 ribu", platform: "youtube", prioritas: "Rendah", sumber: "Manual" },
];
const HASHTAG: Record<string, string> = {
  "Hair oil": "#hairoil",
  "Rambut rontok": "#rambutrontok",
  Skincare: "#skincarerutin",
  OOTD: "#ootdhijab",
  Review: "#reviewjujur",
  "Day in my life": "#dayinmylife",
};

export function IdeView() {
  const [tab, setTab] = useState<"bank" | "tren">("bank");
  const { demo } = useAuth();
  const { ds } = useData();
  const [ide, setIde] = useLocal<Ide[]>("ide", demo ? IDE_AWAL : []);
  const [, setKonten] = useLocal<Konten[]>("konten", demo ? KONTEN : []);
  const [text, setText] = useState("");
  const [platform, setPlatform] = useState<Platform>(DS.platforms[0] ?? "tiktok");
  const [prio, setPrio] = useState<Ide["prioritas"]>("Sedang");
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2200);
  };

  const topics = useMemo(() => {
    const m = new Map<string, typeof DS.posts>();
    for (const p of DS.posts) m.set(p.topic, [...(m.get(p.topic) ?? []), p]);
    return [...m.entries()]
      .map(([t, ps]) => ({ t, tag: HASHTAG[t] ?? (t.startsWith("#") ? t : `#${t.toLowerCase().replace(/\s/g, "")}`), n: ps.length, v: sum(ps, (p) => p.views) / ps.length, er: sum(ps, engagement) / ps.length, sv: sum(ps, (p) => p.saves + p.shares) / Math.max(1, sum(ps, (p) => p.views)) }))
      .sort((a, b) => b.v - a.v);
  }, [ds]);
  const named = topics.filter((t) => t.t !== "Tanpa hashtag");
  const lastLive = DS.lives.at(-1);
  const saranTopik = named.length < 2 ? [] : [
    { judul: `${named[0].t} untuk pemula`, alasan: `${named[0].tag} rata-rata ${compact(named[0].v)} views, tertinggi di akunmu.` },
    { judul: `${named[0].t} vs ${named[1].t.toLowerCase()}: mana dulu?`, alasan: `Gabungan dua topik terbaikmu (${named[0].tag}, ${named[1].tag}).` },
    { judul: `3 langkah ${named[1].t.toLowerCase()} yang sering salah`, alasan: `${named[1].tag} rata-rata ${compact(named[1].v)} views; format langkah demi langkah mudah disimpan.` },
    ...(lastLive ? [{ judul: `Tanya jawab ${named[0].t.toLowerCase()} lewat LIVE`, alasan: `LIVE terakhir dapat ${num(lastLive.newFollowers)} followers baru.` }] : []),
  ];
  const add = (t: string, p: Platform, pr: Ide["prioritas"], s: string) => setIde((l) => [{ id: uid(), text: t, platform: p, prioritas: pr, sumber: s }, ...l]);
  const jadwalkan = (i: Ide) => {
    setKonten((l) => [...l, { id: uid(), title: i.text, platform: i.platform, date: addDays(TODAY, 5), stage: 0 }]);
    setIde((l) => l.filter((x) => x.id !== i.id));
    flash("Masuk ke Tugas, terbit 5 hari lagi");
  };

  return (
    <>
      <PageHeader title="Ide & Tren" sub="Simpan ide, lihat topik yang paling jalan di akunmu, lalu jadwalkan dengan satu klik." />
      <div className="mb-4">
        <Segmented label="Tampilan ide" value={tab} onChange={setTab} options={[{ value: "bank", label: `Bank ide (${ide.length})` }, { value: "tren", label: "Tren" }]} />
      </div>

      {tab === "bank" && (
        <div className="grid gap-3 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <form
              className="mb-4 flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!text.trim()) return;
                add(text.trim(), platform, prio, "Manual");
                setText("");
              }}
            >
              <input id="ide-baru" className={`${inputCls} min-w-[200px] flex-1`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Tulis ide konten…" />
              <select id="ide-platform" className={`${inputCls} w-auto`} value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>
                ))}
              </select>
              <select id="ide-prioritas" className={`${inputCls} w-auto`} value={prio} onChange={(e) => setPrio(e.target.value as Ide["prioritas"])}>
                {(["Tinggi", "Sedang", "Rendah"] as const).map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
              <button className={btnCls} disabled={!text.trim()}>Tambah</button>
            </form>
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {ide.map((i) => (
                  <motion.li layout key={i.id} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 60 }} className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-3">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PLATFORM_COLOR[i.platform] }} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-medium">{i.text}</p>
                      <p className="text-[12px] text-ink-2">{PLATFORM_LABEL[i.platform]} · {i.sumber}</p>
                    </div>
                    <Pill tone={i.prioritas === "Tinggi" ? "solid" : i.prioritas === "Sedang" ? "soft" : "line"}>{i.prioritas}</Pill>
                    <button onClick={() => jadwalkan(i)} className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold text-accent hover:bg-accent-soft">Jadwalkan</button>
                    <button onClick={() => setIde((l) => l.filter((x) => x.id !== i.id))} className="rounded-lg px-2 py-1.5 text-[12.5px] text-ink-2 hover:bg-hl-soft" aria-label={`Hapus ide ${i.text}`}>Hapus</button>
                  </motion.li>
                ))}
              </AnimatePresence>
              {!ide.length && <p className="rounded-xl bg-hl-soft p-4 text-center text-[13.5px] text-ink-2">Bank ide kosong. Ambil dari tab Tren atau tulis sendiri.</p>}
            </ul>
          </Card>
          <Card className="lg:col-span-4">
            <CardHead title="Saran topik" sub="Saran AI dari datamu, bukan tren real-time" />
            {!saranTopik.length && <p className="text-[13px] text-ink-2">Saran topik muncul setelah ada data postingan dari beberapa topik. Impor data dulu di menu Impor.</p>}
            <ul className="space-y-2">
              {saranTopik.map((s, k) => (
                <motion.li key={s.judul} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.08 }} className="rounded-xl border border-line p-3">
                  <p className="text-[13.5px] font-semibold leading-snug">{s.judul}</p>
                  <p className="mt-0.5 text-[12px] text-ink-2">{s.alasan}</p>
                  <button
                    onClick={() => {
                      add(s.judul, "tiktok", "Tinggi", "Saran AI");
                      flash("Ditambahkan ke Bank ide");
                    }}
                    className="mt-1.5 text-[12.5px] font-semibold text-accent"
                  >
                    + Bank ide
                  </button>
                </motion.li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {tab === "tren" && (
        <div className="grid gap-3 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHead title="Topik yang dipantau" sub="Dihitung dari postinganmu sendiri, 90 hari" />
            {topics.length < 2 && <p className="mb-3 rounded-xl bg-hl-soft p-3 text-[13px] text-ink-2">Belum cukup data. Impor data postingan dulu; topik dikelompokkan dari postinganmu.</p>}
            <BarList items={topics.map((t) => ({ label: `${t.tag} (${t.n})`, value: t.v, display: compact(t.v), hint: `${t.tag}: ${t.n} post, ER ${pct(t.er)}` }))} />
            <div className="scroll-x mt-4">
              <table className="w-full min-w-[420px] text-[12.5px]">
                <thead>
                  <tr className="border-b border-line text-ink-2">
                    <th className="py-1.5 text-left font-medium">Hashtag</th>
                    <th className="py-1.5 text-right font-medium">Post</th>
                    <th className="py-1.5 text-right font-medium">Rata-rata views</th>
                    <th className="py-1.5 text-right font-medium">ER</th>
                    <th className="py-1.5 text-right font-medium">Simpan+bagikan</th>
                  </tr>
                </thead>
                <tbody>
                  {topics.map((t) => (
                    <tr key={t.tag} className="border-b border-line/60">
                      <td className="py-1.5 font-medium">{t.tag}</td>
                      <td className="tnum py-1.5 text-right">{t.n}</td>
                      <td className="tnum py-1.5 text-right">{compact(t.v)}</td>
                      <td className="tnum py-1.5 text-right">{pct(t.er)}</td>
                      <td className="tnum py-1.5 text-right">{pct(t.sv)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {topics.length >= 2 && <Insight>
              <b>{topics[0].tag}</b> rata-rata {(topics[0].v / topics.at(-1)!.v).toFixed(1).replace(".", ",")}× {topics.at(-1)!.tag}. Prioritaskan topik di atas.
            </Insight>}
          </Card>
          <Card className="lg:col-span-5">
            <CardHead title="Cek tren di luar akunmu" sub="Buka di tab baru, lalu simpan idenya di sini" />
            <div className="space-y-2">
              {[
                { t: "Google Trends", d: "Topik yang sedang dicari di Indonesia", u: "https://trends.google.com/trending?geo=ID" },
                { t: "TikTok Creative Center", d: "Hashtag dan lagu yang naik di TikTok", u: "https://ads.tiktok.com/business/creativecenter/inspiration/popular/hashtag/pc/en" },
                { t: "YouTube Trending", d: "Video yang sedang naik di YouTube", u: "https://www.youtube.com/feed/trending" },
              ].map((x) => (
                <a key={x.t} href={x.u} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-xl border border-line p-3 hover:border-accent">
                  <span>
                    <span className="block text-[14px] font-semibold">{x.t}</span>
                    <span className="block text-[12px] text-ink-2">{x.d}</span>
                  </span>
                  <span className="text-accent">↗</span>
                </a>
              ))}
            </div>
            <Insight>Tren dari luar tidak diambil otomatis karena tidak memakai API platform. Cukup salin idenya ke Bank ide.</Insight>
          </Card>
        </div>
      )}
      <Toast text={toast} />
    </>
  );
}
