"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Card } from "../ui/Card";
import { Dok, GayaWarnaPicker, useGayaDok } from "../ui/Gaya";
import { Field, inputCls } from "../ui/Modal";
import { Sampul } from "../ui/Sampul";
import { DEALS, isBarter, nilaiDeal, TODAY, tgl, type Deal } from "@/lib/cuan";
import { sum } from "@/lib/data";
import { dateOf, DS } from "@/lib/dataset";
import { useAuth } from "@/lib/auth";
import { useLocal } from "@/lib/store";
import { PROFILE } from "@/lib/demo";
import { compact, num, pct, rupiah, shortDate } from "@/lib/format";
import { kandidatKampanye } from "@/lib/rapor";
import { PLATFORM_LABEL } from "@/lib/platforms";
import { KONTEN, postDariLink, type Konten } from "@/lib/tugas";
import { Icon } from "../ui/Icon";

interface KP {
  deal: string;
  pilih: Record<string, string[]>;
  catatan: Record<string, string>;
}

export function LaporanKampanye() {
  const { demo } = useAuth();
  const [deals] = useLocal<Deal[]>("deals", demo ? DEALS : []);
  const [profil] = useLocal("profil", { nama: demo ? PROFILE.name : "", email: "" });
  const [mk] = useLocal("mediakit", { nama: demo ? PROFILE.full : "", user: demo ? PROFILE.handle : "", kontak: demo ? `${PROFILE.email} · 0812 0000 7788` : "" } as { nama: string; user: string; kontak: string });
  const tg = useGayaDok("kampanye", "minimalis");
  const [kp, setKp] = useLocal<KP>("kampanye", { deal: "", pilih: {}, catatan: {} });
  const [konten, setKonten] = useLocal<Konten[]>("konten", demo ? KONTEN : []);
  const [tempel, setTempel] = useState("");
  const [pesan, setPesan] = useState<{ ok: boolean; t: string } | null>(null);

  const urut = useMemo(() => [...deals].sort((a, b) => (b.postDate || "9999").localeCompare(a.postDate || "9999")), [deals]);
  const deal = urut.find((d) => d.id === kp.deal) ?? urut.find((d) => d.konten === "Posted" && !kandidatKampanye(d).diLuar) ?? urut[0];
  const K = useMemo(() => (deal ? kandidatKampanye(deal) : null), [deal]);

  if (!deal || !K)
    return (
      <Card>
        <h3 className="text-[15px] font-semibold">Belum ada kerja sama</h3>
        <p className="mt-1 text-[13px] text-ink-2">
          Catat kerja sama brand di <Link href="/cuan" className="font-semibold text-link">menu Endorsement</Link>. Setelah kontennya tayang, laporan hasil untuk brand dibuat otomatis di sini: views, interaksi, biaya per 1.000 views, dan rincian tiap konten.
        </p>
      </Card>
    );

  // 1) link postingan di tugas To-do kerja sama ini, 2) tebakan dari tanggal + nama brand
  const tugasDeal = konten.filter((k) => k.dealId === deal.id);
  const dariTugas = [...new Set(tugasDeal.flatMap((k) => [k.link, k.link2]).map((l) => postDariLink(DS.posts, l)?.id).filter((x): x is string => !!x))];
  const awal = dariTugas.length ? dariTugas : K.tebak;
  const pilihIds = kp.pilih[deal.id] ?? awal;
  const posts = DS.posts.filter((p) => pilihIds.includes(p.id)).sort((a, b) => a.day - b.day || a.hour - b.hour);
  const daftar = [...posts.filter((p) => !K.kandidat.some((k) => k.id === p.id)), ...K.kandidat];
  const toggle = (id: string) =>
    setKp((s) => {
      const cur = s.pilih[deal.id] ?? awal;
      return { ...s, pilih: { ...s.pilih, [deal.id]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] } };
    });
  const sambung = () => {
    const l = tempel.trim();
    if (!l) return;
    if (!/tiktok\.com|instagram\.com|instagr\.am/i.test(l)) {
      setPesan({ ok: false, t: "Tempel link postingan TikTok (…/video/…) atau Instagram (…/p/… atau …/reel/…)." });
      return;
    }
    const p = postDariLink(DS.posts, l);
    if (!p) {
      setPesan({ ok: false, t: "Postingan ini belum ada di datamu. Impor atau sinkron data postingan dulu di menu Impor, lalu tempel lagi linknya." });
      return;
    }
    setKp((s) => {
      const cur = s.pilih[deal.id] ?? awal;
      return { ...s, pilih: { ...s.pilih, [deal.id]: cur.includes(p.id) ? cur : [...cur, p.id] } };
    });
    // simpan juga ke tugas To-do kerja sama ini kalau link-nya masih kosong
    const t = tugasDeal.find((k) => (!k.link && k.platform === p.platform) || (k.tayang === "mirror" && p.platform === "instagram" && !k.link2));
    if (t) setKonten((ks) => ks.map((k) => (k.id !== t.id ? k : !k.link && k.platform === p.platform ? { ...k, link: l } : { ...k, link2: l })));
    setTempel("");
    setPesan({ ok: true, t: `Tersambung: "${p.title.slice(0, 60)}"${t ? ". Link juga disimpan ke tugasnya di To-do list." : "."}` });
  };
  // barter: nilai kerja sama = perkiraan nilai barang
  const fee = nilaiDeal(deal);
  const t = {
    views: sum(posts, (p) => p.views),
    likes: sum(posts, (p) => p.likes),
    comments: sum(posts, (p) => p.comments),
    saves: sum(posts, (p) => (p.platform === "instagram" ? p.saves : 0)), // simpan hanya dari Instagram
    shares: sum(posts, (p) => p.shares),
    visits: sum(posts, (p) => p.profileVisits),
  };
  const ig = posts.some((p) => p.platform === "instagram");
  const sebar = ig ? "Bagikan + simpan" : "Dibagikan";
  const inter = t.likes + t.comments + t.saves + t.shares;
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
                  {d.brand} · {d.postDate ? tgl(d.postDate) : "tanggal belum diisi"} · {d.konten === "Posted" ? "tayang" : "belum tayang"}
                </option>
              ))}
            </select>
          </Field>
          <div>
            <GayaWarnaPicker t={tg} label="laporan kampanye" />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold">Postingan kampanye</h3>
            <p className="mb-2 text-[12px] text-ink-2">
              Angka laporan diambil dari postingan yang sudah ada di datamu (hasil impor atau sinkron). Tempel link postingannya, nanti views, suka, komentar, dan simpan langsung terisi.
            </p>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                sambung();
              }}
            >
              <input className={`${inputCls} min-w-0 flex-1`} value={tempel} onChange={(e) => { setTempel(e.target.value); setPesan(null); }} placeholder="https://www.tiktok.com/@kamu/video/…" aria-label="Link postingan kampanye" />
              <button type="submit" disabled={!tempel.trim()} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--btn)] px-3 text-[13px] font-semibold text-[var(--on-btn)] disabled:opacity-50">
                <Icon name="link" className="h-4 w-4" /> Sambungkan
              </button>
            </form>
            {pesan && <p className={`mt-1.5 rounded-lg px-2.5 py-1.5 text-[12px] ${pesan.ok ? "bg-accent-soft text-ink" : "bg-hl-soft text-ink"}`}>{pesan.t}</p>}
            <p className="mb-2 mt-3 text-[12px] text-ink-2">
              {dariTugas.length
                ? "Sudah tersambung otomatis dari link postingan di To-do list. Centang lain kalau ada konten tambahan:"
                : K.diLuar
                  ? "Atau pilih dari postingan terdekat (tanggal tayang di luar rentang datamu):"
                  : "Atau centang dari postingan sekitar tanggal tayang:"}
            </p>
            <ul className="max-h-[340px] space-y-1 overflow-y-auto pr-1">
              {daftar.map((p) => {
                const on = pilihIds.includes(p.id);
                return (
                  <li key={p.id}>
                    <label className={`flex cursor-pointer items-center gap-2 rounded-xl border p-1.5 ${on ? "border-accent bg-accent-soft" : "border-transparent hover:bg-hl-soft"}`}>
                      <input type="checkbox" className="accent-[var(--accent)]" checked={on} onChange={() => toggle(p.id)} />
                      <Sampul p={p} teks={false} className="aspect-[4/5] w-9 shrink-0 rounded-md" />
                      <span className="min-w-0 flex-1">
                        <span className="block [overflow-wrap:anywhere] text-[12.5px] font-medium">{p.title}</span>
                        <span className="block text-[11px] text-ink-2">{PLATFORM_LABEL[p.platform]} · {shortDate(dateOf(p.day))} · {compact(p.views)} views{dariTugas.includes(p.id) ? " · dari To-do" : ""}</span>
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
        <Dok gaya={tg.gaya} warna={tg.warna}>
          <div className="dok-kop">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="dok-lbl">Laporan kampanye</p>
                <h2 className="dok-h mt-1 text-[30px] sm:text-[38px]">{deal.brand}</h2>
                <p className="dok-tx mt-1 text-[13.5px] font-semibold">{isi}</p>
                <p className="dok-mut text-[12.5px]">{deal.postDate ? `Tayang ${tgl(deal.postDate)}` : "Belum tayang"} · oleh {nama}{mk.user ? ` (${mk.user})` : ""}</p>
              </div>
              <span className="dok-pill">{posts.length} konten</span>
            </div>
          </div>

          <div className="dok-isi space-y-3">
            {!posts.length ? (
              <p className="dok-blok">Belum ada postingan yang tersambung. Tempel link postingan {deal.brand} di panel kiri (atau isi link postingan di tugasnya di To-do list), angka laporan langsung terisi.</p>
            ) : (
              <>
                <p className="dok-h text-[19px] leading-snug sm:text-[22px]">
                  Konten untuk {deal.brand} ditonton <span className="dok-tx">{num(t.views)} kali</span>
                  {" "}dengan {num(inter)} interaksi dan {num(t.saves + t.shares)} {ig ? "simpan atau bagikan" : "kali dibagikan"}.
                </p>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    [num(t.views), "Views"],
                    [num(inter), "Interaksi"],
                    [num(t.comments), "Komentar"],
                    [num(t.saves + t.shares), sebar],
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
                        [isBarter(deal) ? "Nilai barter (perkiraan)" : "Nilai kerja sama", fee ? rupiah(fee) : "–"],
                        ["Biaya per 1.000 views", t.views && fee ? rupiah(cpm) : "–"],
                        ["Biaya per interaksi", inter && fee ? rupiah(fee / inter) : "–"],
                        ...(t.visits ? [["Kunjungan profil", num(t.visits)]] : []),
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
                        ["Bagikan", t.shares],
                        ...(ig ? [["Simpan", t.saves]] : []),
                        ...(t.visits ? [["Kunjungan profil", t.visits]] : []),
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
                            <span><b className="tnum">{num(p.views)}</b> views</span>
                            <span><b className="tnum">{num(p.likes)}</b> suka</span>
                            <span><b className="tnum">{num(p.comments)}</b> komentar</span>
                            <span><b className="tnum">{num(p.shares)}</b> dibagikan</span>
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
