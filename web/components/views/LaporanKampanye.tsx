"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Card } from "../ui/Card";
import { Dok, GayaPicker, type Gaya } from "../ui/Gaya";
import { Field, inputCls } from "../ui/Modal";
import { Sampul } from "../ui/Sampul";
import { kali } from "../charts/Lollipop";
import { DEALS, subtotal, TODAY, tgl, type Deal } from "@/lib/cuan";
import { engagement, sum } from "@/lib/data";
import { dateOf, DS } from "@/lib/dataset";
import { useAuth } from "@/lib/auth";
import { useLocal } from "@/lib/store";
import { PROFILE } from "@/lib/demo";
import { compact, duration, num, pct, rupiah, shortDate } from "@/lib/format";
import { kandidatKampanye, medianPlatform, rasio } from "@/lib/rapor";
import { PLATFORM_LABEL } from "@/lib/platforms";

interface KP {
  deal: string;
  pilih: Record<string, string[]>;
  catatan: Record<string, string>;
}

export function LaporanKampanye() {
  const { demo } = useAuth();
  const [deals] = useLocal<Deal[]>("deals", demo ? DEALS : []);
  const [profil] = useLocal("profil", { nama: demo ? PROFILE.name : "", email: "" });
  const [mk] = useLocal("mediakit", { nama: demo ? "Sarita Dewi" : "", user: demo ? "@sarita" : "", kontak: demo ? "sarita@email.com · 0812 0000 7788" : "" } as { nama: string; user: string; kontak: string });
  const [gaya, setGaya] = useLocal<Gaya>("gaya-kampanye", "minimalis");
  const [kp, setKp] = useLocal<KP>("kampanye", { deal: "", pilih: {}, catatan: {} });

  const urut = useMemo(() => [...deals].sort((a, b) => b.postDate.localeCompare(a.postDate)), [deals]);
  const deal = urut.find((d) => d.id === kp.deal) ?? urut.find((d) => d.konten === "Posted" && !kandidatKampanye(d).diLuar) ?? urut[0];
  const K = useMemo(() => (deal ? kandidatKampanye(deal) : null), [deal]);
  const med = useMemo(() => medianPlatform(), []);

  if (!deal || !K)
    return (
      <Card>
        <h3 className="text-[15px] font-semibold">Belum ada kerja sama</h3>
        <p className="mt-1 text-[13px] text-ink-2">
          Catat kerja sama brand di <Link href="/cuan" className="font-semibold text-link">menu Cuan</Link>. Setelah kontennya tayang, laporan hasil untuk brand dibuat otomatis di sini: views, interaksi, biaya per 1.000 views, dan perbandingan dengan performa biasamu.
        </p>
      </Card>
    );

  const pilihIds = kp.pilih[deal.id] ?? K.tebak;
  const posts = DS.posts.filter((p) => pilihIds.includes(p.id)).sort((a, b) => a.day - b.day || a.hour - b.hour);
  const toggle = (id: string) =>
    setKp((s) => {
      const cur = s.pilih[deal.id] ?? K.tebak;
      return { ...s, pilih: { ...s.pilih, [deal.id]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] } };
    });
  const fee = subtotal(deal.items);
  const t = {
    views: sum(posts, (p) => p.views),
    reach: sum(posts, (p) => p.reach),
    likes: sum(posts, (p) => p.likes),
    comments: sum(posts, (p) => p.comments),
    saves: sum(posts, (p) => p.saves),
    shares: sum(posts, (p) => p.shares),
    visits: sum(posts, (p) => p.profileVisits),
    newf: sum(posts, (p) => p.newFollowers),
  };
  const inter = t.likes + t.comments + t.saves + t.shares;
  const er = t.views ? inter / t.views : 0;
  const lift = posts.length ? sum(posts, (p) => rasio(p, med)) / posts.length : 0;
  const cpm = t.views ? (fee / t.views) * 1000 : 0;
  const nama = mk.nama || profil.nama || "Kreator";
  const isi = deal.items.map((i) => `${i.qty}× ${i.desc}`).join(" + ");
  const catatan = kp.catatan[deal.id] ?? "";

  return (
    <div className="grid gap-3 lg:grid-cols-12">
      <Card className="lg:col-span-4 lg:self-start">
        <div className="space-y-4">
          <Field label="Kerja sama">
            <select className={inputCls} value={deal.id} onChange={(e) => setKp((s) => ({ ...s, deal: e.target.value }))}>
              {urut.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.brand} · {tgl(d.postDate)} · {d.konten === "Posted" ? "tayang" : "belum tayang"}
                </option>
              ))}
            </select>
          </Field>
          <div>
            <h3 className="mb-2 text-[13px] font-semibold">Gaya</h3>
            <GayaPicker value={gaya} onChange={setGaya} label="Gaya laporan kampanye" />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold">Postingan kampanye</h3>
            <p className="mb-2 text-[12px] text-ink-2">
              {K.diLuar ? "Tanggal tayang di luar rentang datamu. Pilih manual dari postingan terdekat:" : "Ditebak dari tanggal tayang dan platform. Centang yang benar:"}
            </p>
            <ul className="max-h-[340px] space-y-1 overflow-y-auto pr-1">
              {K.kandidat.map((p) => {
                const on = pilihIds.includes(p.id);
                return (
                  <li key={p.id}>
                    <label className={`flex cursor-pointer items-center gap-2 rounded-xl border p-1.5 ${on ? "border-accent bg-accent-soft" : "border-transparent hover:bg-hl-soft"}`}>
                      <input type="checkbox" className="accent-[var(--accent)]" checked={on} onChange={() => toggle(p.id)} />
                      <Sampul p={p} teks={false} className="aspect-[4/5] w-9 shrink-0 rounded-md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium">{p.title}</span>
                        <span className="block text-[11px] text-ink-2">{PLATFORM_LABEL[p.platform]} · {shortDate(dateOf(p.day))} · {compact(p.views)} views</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
          <Field label="Catatan untuk brand (opsional)">
            <textarea className={`${inputCls} min-h-20`} value={catatan} placeholder="Misal: komentar paling banyak menanyakan harga dan tempat beli." onChange={(e) => setKp((s) => ({ ...s, catatan: { ...s.catatan, [deal.id]: e.target.value } }))} />
          </Field>
        </div>
      </Card>

      <div className="lg:col-span-8">
        <Dok gaya={gaya}>
          <div className="dok-kop">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="dok-lbl">Laporan kampanye</p>
                <h2 className="dok-h mt-1 text-[30px] sm:text-[38px]">{deal.brand}</h2>
                <p className="dok-tx mt-1 text-[13.5px] font-semibold">{isi}</p>
                <p className="dok-mut text-[12.5px]">Tayang {tgl(deal.postDate)} · oleh {nama}{mk.user ? ` (${mk.user})` : ""}</p>
              </div>
              <span className="dok-pill">{posts.length} konten</span>
            </div>
          </div>

          <div className="dok-isi space-y-3">
            {!posts.length ? (
              <p className="dok-blok">Centang postingan kampanye di panel kiri, angka laporan akan terisi otomatis.</p>
            ) : (
              <>
                <p className="dok-h text-[19px] leading-snug sm:text-[22px]">
                  Konten untuk {deal.brand} ditonton <span className="dok-tx">{num(t.views)} kali</span>
                  {lift >= 1.05 ? `, ${kali(lift)} dari performa biasa ${nama.split(" ")[0]},` : lift >= 0.9 ? ", setara performa biasanya," : ""} dengan {num(inter)} interaksi dan {num(t.saves + t.shares)} simpan atau bagikan.
                </p>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    [compact(t.views), "Views"],
                    [compact(t.reach), "Jangkauan"],
                    [pct(er), "Engagement"],
                    [compact(t.saves + t.shares), "Simpan + bagikan"],
                  ].map(([v, l]) => (
                    <div key={l} className="dok-blok">
                      <p className="dok-h text-[24px] sm:text-[28px]">{v}</p>
                      <p className="dok-lbl mt-1">{l}</p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-[1.1fr_1fr]">
                  <div className="dok-blok">
                    <p className="dok-lbl mb-2">Nilai untuk brand</p>
                    <ul className="space-y-1.5">
                      {[
                        ["Nilai kerja sama", rupiah(fee)],
                        ["Biaya per 1.000 views", t.views ? rupiah(cpm) : "–"],
                        ["Biaya per interaksi", inter ? rupiah(fee / inter) : "–"],
                        ...(lift >= 1 ? [["Performa vs biasanya", `${kali(lift)} median`]] : [["Kunjungan profil", num(t.visits)]]),
                      ].map(([a, b]) => (
                        <li key={a} className="dok-garis flex justify-between gap-2 border-b pb-1.5 last:border-0">
                          <span className="dok-mut">{a}</span>
                          <span className="tnum font-semibold">{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="dok-blok">
                    <p className="dok-lbl mb-2">Rincian interaksi</p>
                    <ul className="grid grid-cols-2 gap-2">
                      {[
                        ["Suka", t.likes],
                        ["Komentar", t.comments],
                        ["Simpan", t.saves],
                        ["Bagikan", t.shares],
                        ["Kunjungan profil", t.visits],
                        ["Followers baru", t.newf],
                      ].map(([a, b]) => (
                        <li key={a as string} className="dok-sel">
                          <p className="tnum text-[15px] font-bold">{num(b as number)}</p>
                          <p className="dok-mut text-[11px]">{a}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <p className="dok-lbl mb-2">Per konten</p>
                  <ul className="space-y-2">
                    {posts.map((p) => (
                      <li key={p.id} className="dok-blok flex gap-3">
                        <Sampul p={p} teks={false} className="dok-foto aspect-[4/5] w-16 shrink-0 sm:w-20" />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold leading-snug">{p.title}</p>
                          <p className="dok-mut text-[11.5px]">{PLATFORM_LABEL[p.platform]} · {p.format} · {shortDate(dateOf(p.day))}, {String(p.hour).padStart(2, "0")}.00</p>
                          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
                            <span><b className="tnum">{compact(p.views)}</b> views</span>
                            <span>ER <b className="tnum">{pct(engagement(p))}</b></span>
                            <span><b className="tnum">{kali(rasio(p, med))}</b> median</span>
                            {p.completion != null && <span>Ditonton habis <b className="tnum">{pct(p.completion, 0)}</b></span>}
                            {p.avgWatchSec != null && <span>Rata-rata tonton <b className="tnum">{duration(p.avgWatchSec)}</b></span>}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}

            {catatan && (
              <div className="dok-blok">
                <p className="dok-lbl mb-1">Catatan</p>
                <p className="whitespace-pre-line">{catatan}</p>
              </div>
            )}

            <div className="dok-garis flex flex-wrap items-end justify-between gap-2 border-t pt-3 text-[12px]">
              <div>
                <p className="dok-lbl">Disiapkan oleh</p>
                <p className="font-semibold">{nama}{mk.kontak ? ` · ${mk.kontak}` : ""}</p>
              </div>
              <p className="dok-mut text-[11px]">Angka dari analitik platform per {tgl(TODAY)}{DS.demo ? " · data contoh" : ""}</p>
            </div>
          </div>
        </Dok>
      </div>
    </div>
  );
}
