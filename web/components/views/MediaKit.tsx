"use client";

import { useMemo } from "react";
import { Card } from "../ui/Card";
import { Dok, GayaPicker, type Gaya } from "../ui/Gaya";
import { Field, inputCls } from "../ui/Modal";
import { Sampul } from "../ui/Sampul";
import { kali } from "../charts/Lollipop";
import { useRateCard } from "./CuanParts";
import { BULAN_PANJANG, DEALS, DEFAULT_PENAGIH, TODAY, tgl, type Deal, type Penagih } from "@/lib/cuan";
import { audienceOf, engagement, followersNow, median, postsIn, sum } from "@/lib/data";
import { DS } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth";
import { useLocal } from "@/lib/store";
import { PROFILE } from "@/lib/demo";
import { compact, pct, rupiah } from "@/lib/format";
import { medianPlatform, rasio } from "@/lib/rapor";
import { PLATFORM_LABEL } from "@/lib/platforms";

interface MK {
  nama: string;
  user: string;
  niche: string;
  bio: string;
  kontak: string;
  show: { audiens: boolean; konten: boolean; rate: boolean; brand: boolean };
}

const SHOW_LBL: [keyof MK["show"], string][] = [
  ["audiens", "Audiens"],
  ["konten", "Konten terbaik"],
  ["rate", "Rate card"],
  ["brand", "Brand partner"],
];

export function MediaKit() {
  const { demo, session } = useAuth();
  const { ds } = useData();
  const [profil] = useLocal("profil", { nama: demo ? PROFILE.name : "", email: "" });
  const [penagih] = useLocal<Partial<Penagih>>("penagih", demo ? DEFAULT_PENAGIH : {});
  const [deals] = useLocal<Deal[]>("deals", demo ? DEALS : []);
  const [gaya, setGaya] = useLocal<Gaya>("gaya-mediakit", "tema");
  const [mk, setMk] = useLocal<MK>("mediakit", {
    nama: demo ? "Sarita Dewi" : "",
    user: demo ? "@sarita" : "",
    niche: demo ? PROFILE.niche : "",
    bio: demo ? "Review jujur skincare dan haircare untuk kulit sawo matang. Tips praktis tanpa gimik, dari kamar mandi sendiri." : "",
    kontak: demo ? "sarita@email.com · 0812 0000 7788" : "",
    show: { audiens: true, konten: true, rate: true, brand: true },
  });
  const rc = useRateCard();
  const set = (patch: Partial<MK>) => setMk((m) => ({ ...m, ...patch }));
  const nama = mk.nama || profil.nama || penagih.nama || session?.user.email?.split("@")[0] || "Nama kamu";
  const inisial = nama.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

  const D = useMemo(() => {
    const posts = postsIn(90, "all");
    const med = medianPlatform();
    const per = ds.platforms.map((p) => {
      const ps = posts.filter((x) => x.platform === p);
      return { p, fol: followersNow(p), med: median(ps.map((x) => x.views)), er: median(ps.map(engagement)), views: sum(ps, (x) => x.views) };
    });
    const totalV = sum(per, (x) => x.views) || 1;
    const topik = new Map<string, number[]>();
    for (const p of posts) if (p.topic) topik.set(p.topic, [...(topik.get(p.topic) ?? []), p.views]);
    return {
      n: posts.length,
      fol: followersNow("all"),
      med: median(posts.map((x) => x.views)),
      er: median(posts.map(engagement)),
      perMinggu: postsIn(28, "all").length / 4,
      per: per.map((x) => ({ ...x, share: x.views / totalV })),
      top: [...posts].sort((a, b) => b.views - a.views).slice(0, 3).map((p) => ({ p, r: rasio(p, med) })),
      pilar: [...topik].map(([t, v]) => ({ t, n: v.length, med: median(v) })).sort((a, b) => b.n - a.n).slice(0, 4),
      aud: audienceOf("all"),
    };
  }, [ds]);
  const brands = [...new Set(deals.filter((d) => d.konten === "Posted").map((d) => d.brand))];
  const harga = rc.rows.filter((r) => r.harga > 0).slice(0, 5);
  const bulan = `${BULAN_PANJANG[Number(TODAY.slice(5, 7)) - 1]} ${TODAY.slice(0, 4)}`;
  const wanita = D.aud?.gender.find((g) => g.label === "Perempuan")?.pct;
  const lokasi = (D.aud?.cities.length ? D.aud.cities : (D.aud?.countries ?? [])).slice(0, 4);

  return (
    <div className="grid gap-3 lg:grid-cols-12">
      <Card className="lg:col-span-4 lg:self-start">
        <div className="space-y-4">
          <div>
            <h3 className="mb-2 text-[13px] font-semibold">Gaya</h3>
            <GayaPicker value={gaya} onChange={setGaya} label="Gaya media kit" />
          </div>
          <Field label="Nama tampilan">
            <input className={inputCls} value={mk.nama} placeholder={profil.nama || "Nama kamu"} onChange={(e) => set({ nama: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Username">
              <input className={inputCls} value={mk.user} placeholder="@username" onChange={(e) => set({ user: e.target.value })} />
            </Field>
            <Field label="Niche">
              <input className={inputCls} value={mk.niche} placeholder="Beauty, kuliner…" onChange={(e) => set({ niche: e.target.value })} />
            </Field>
          </div>
          <Field label="Bio singkat">
            <textarea className={`${inputCls} min-h-20`} maxLength={180} value={mk.bio} placeholder="Siapa kamu dan kenapa audiensmu percaya" onChange={(e) => set({ bio: e.target.value })} />
          </Field>
          <Field label="Kontak kerja sama">
            <input className={inputCls} value={mk.kontak} placeholder="email · nomor WhatsApp" onChange={(e) => set({ kontak: e.target.value })} />
          </Field>
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-semibold">Tampilkan</legend>
            <div className="flex flex-wrap gap-1.5">
              {SHOW_LBL.map(([k, l]) => (
                <label key={k} className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] ${mk.show[k] ? "border-accent bg-accent-soft" : "border-line text-ink-2"}`}>
                  <input type="checkbox" className="accent-[var(--accent)]" checked={mk.show[k]} onChange={(e) => set({ show: { ...mk.show, [k]: e.target.checked } })} />
                  {l}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="text-[12px] text-ink-2">Angka selalu terbaru dari data impormu. Unduh PDF lalu kirim ke brand bersama penawaranmu.</p>
        </div>
      </Card>

      <div className="lg:col-span-8">
        <Dok gaya={gaya}>
          <div className="dok-kop">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="dok-lbl">Media kit · {bulan}</p>
                <h2 className="dok-h mt-1 text-[30px] sm:text-[40px]">{nama}</h2>
                {(mk.user || mk.niche) && <p className="dok-tx mt-1 text-[14px] font-semibold">{[mk.user, mk.niche].filter(Boolean).join(" · ")}</p>}
                {mk.bio && <p className="dok-mut mt-2 max-w-md text-[13px]">{mk.bio}</p>}
              </div>
              <span className="dok-acc dok-h grid h-16 w-16 shrink-0 place-items-center rounded-full text-[24px] sm:h-20 sm:w-20 sm:text-[30px]">{inisial}</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {D.per.map((x) => (
                <span key={x.p} className="dok-pill">
                  {PLATFORM_LABEL[x.p]} · {compact(x.fol)}
                </span>
              ))}
            </div>
          </div>

          <div className="dok-isi space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                [compact(D.fol), "Total followers", `${D.per.length} platform`],
                [compact(D.med), "Median views", "per postingan, 90 hari"],
                [pct(D.er), "Engagement", "median per postingan"],
                [D.perMinggu.toLocaleString("id-ID", { maximumFractionDigits: 1 }), "Post per minggu", "rata-rata 4 minggu"],
              ].map(([v, l, k]) => (
                <div key={l} className="dok-blok">
                  <p className="dok-h text-[24px] sm:text-[28px]">{v}</p>
                  <p className="dok-lbl mt-1">{l}</p>
                  <p className="dok-mut text-[11.5px]">{k}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="dok-blok">
                <p className="dok-lbl mb-2">Per platform</p>
                <ul className="space-y-2.5">
                  {D.per.map((x) => (
                    <li key={x.p}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold">{PLATFORM_LABEL[x.p]}</span>
                        <span className="dok-mut tnum text-[12px]">{compact(x.med)} median · ER {pct(x.er)}</span>
                      </div>
                      <div className="dok-track mt-1 h-2">
                        <div className="dok-bar h-2" style={{ width: `${Math.max(3, x.share * 100)}%` }} />
                      </div>
                      <p className="dok-mut mt-0.5 text-[11px]">{pct(x.share, 0)} dari total views</p>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="dok-blok">
                <p className="dok-lbl mb-2">Pilar konten</p>
                {D.pilar.length ? (
                  <ul className="space-y-2">
                    {D.pilar.map((t) => (
                      <li key={t.t} className="dok-sel flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate font-semibold">{t.t}</span>
                        <span className="dok-mut tnum shrink-0 text-[12px]">{t.n} post · {compact(t.med)} median</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="dok-mut">Topik muncul setelah postingan diberi topik.</p>
                )}
              </div>
            </div>

            {mk.show.audiens && D.aud && (
              <div className="dok-blok">
                <p className="dok-lbl mb-2">Audiens</p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <p className="dok-h text-[28px]">{wanita != null ? pct(wanita, 0) : "–"}</p>
                    <p className="dok-mut text-[12px]">audiens perempuan</p>
                    <div className="dok-track mt-2 h-2.5">
                      <div className="dok-bar h-2.5" style={{ width: `${(wanita ?? 0) * 100}%` }} />
                    </div>
                  </div>
                  <MiniBars title="Umur" rows={[...D.aud.age].sort((a, b) => b.pct - a.pct).slice(0, 3)} />
                  <MiniBars title={D.aud.cities.length ? "Kota teratas" : "Negara teratas"} rows={lokasi} />
                </div>
              </div>
            )}

            {mk.show.konten && D.top.length > 0 && (
              <div>
                <p className="dok-lbl mb-2">Konten terbaik</p>
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {D.top.map(({ p, r }) => (
                    <div key={p.id} className="min-w-0">
                      <Sampul p={p} className="dok-foto aspect-[4/5] w-full" fs={10.5} />
                      <p className="mt-1.5 line-clamp-2 text-[12px] font-semibold leading-snug">{p.title}</p>
                      <p className="dok-mut tnum text-[11px]">{compact(p.views)} views · {kali(r)} median</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(mk.show.rate && harga.length > 0) || (mk.show.brand && brands.length > 0) ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {mk.show.rate && harga.length > 0 && (
                  <div className="dok-blok">
                    <p className="dok-lbl mb-2">Rate card</p>
                    <ul>
                      {harga.map((r) => (
                        <li key={r.id} className="dok-garis flex justify-between gap-2 border-b py-1.5 last:border-0">
                          <span>{r.label}</span>
                          <span className="tnum font-semibold">{rupiah(r.harga)}</span>
                        </li>
                      ))}
                    </ul>
                    {rc.paket[0] && (
                      <p className="dok-sel mt-2 flex justify-between gap-2 text-[12.5px]">
                        <span className="font-semibold">{rc.paket[0].nama}</span>
                        <span className="tnum font-semibold">{rupiah(rc.paketHarga(rc.paket[0]).harga)}</span>
                      </p>
                    )}
                  </div>
                )}
                {mk.show.brand && brands.length > 0 && (
                  <div className="dok-blok">
                    <p className="dok-lbl mb-2">Pernah bekerja sama dengan</p>
                    <div className="flex flex-wrap gap-1.5">
                      {brands.map((b) => (
                        <span key={b} className="dok-sel dok-h text-[14px]">{b}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            <div className="dok-garis flex flex-wrap items-end justify-between gap-2 border-t pt-3 text-[12px]">
              <div>
                <p className="dok-lbl">Kerja sama</p>
                <p className="font-semibold">{mk.kontak || penagih.hp || "Isi kontak di panel kiri"}</p>
              </div>
              <p className="dok-mut text-[11px]">Data per {tgl(TODAY)} · dari {D.n} postingan 90 hari terakhir{DS.demo ? " · data contoh" : ""}</p>
            </div>
          </div>
        </Dok>
      </div>
    </div>
  );
}

function MiniBars({ title, rows }: { title: string; rows: { label: string; pct: number }[] }) {
  const max = Math.max(...rows.map((r) => r.pct), 0.01);
  return (
    <div>
      <p className="mb-1 text-[12px] font-semibold">{title}</p>
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.label} className="grid grid-cols-[minmax(0,1fr)_38px] items-center gap-x-2 text-[12px]">
            <span className="truncate">{r.label}</span>
            <span className="tnum text-right font-semibold">{pct(r.pct, 0)}</span>
            <span className="dok-track col-span-2 h-1.5">
              <span className="dok-bar block h-1.5" style={{ width: `${(r.pct / max) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
