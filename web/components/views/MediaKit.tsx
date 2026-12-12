"use client";

import { useMemo } from "react";
import { Card } from "../ui/Card";
import { Dok, GayaWarnaPicker, useGayaDok } from "../ui/Gaya";
import { Field, inputCls } from "../ui/Modal";
import { FotoProfil, useFoto } from "../ui/FotoProfil";
import Link from "next/link";
import { Sampul } from "../ui/Sampul";
import { useRateCard } from "./CuanParts";
import { BULAN_PANJANG, DEALS, DEFAULT_PENAGIH, TODAY, tgl, type Deal, type Penagih } from "@/lib/cuan";
import { followersNow, postsIn } from "@/lib/data";
import { DS } from "@/lib/dataset";
import { useData } from "@/lib/data-context";
import { useAuth } from "@/lib/auth";
import { useLocal } from "@/lib/store";
import { PROFILE } from "@/lib/demo";
import { num, pctSmart, rupiah, singkat } from "@/lib/format";
import { rentangPendek, type Periode } from "@/lib/periode";
import { angkaPlatform, jendelaPlatform, tulisNilai } from "@/lib/ringkas";
import type { Platform, Post } from "@/lib/types";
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

/** Followers terbaru: dari screenshot (seperti tertulis di aplikasi) atau dari sinkron/file. */
function followersDari(list: Periode[], p: Platform): { teks: string; v: number } | null {
  const x = [...list].filter((y) => y.platform === p && y.akun.followers !== undefined).sort((a, b) => (a.end < b.end ? 1 : -1))[0];
  if (x) return { v: x.akun.followers!, teks: x.bulat?.includes("followers") ? singkat(x.akun.followers!) : num(x.akun.followers!) };
  const f = followersNow(p);
  return f > 0 ? { v: f, teks: num(f) } : null;
}

export function MediaKit() {
  const { demo, session } = useAuth();
  const { ds } = useData();
  const [profil] = useLocal("profil", { nama: demo ? PROFILE.name : "", email: "" });
  const [penagih] = useLocal<Partial<Penagih>>("penagih", demo ? DEFAULT_PENAGIH : {});
  const [deals] = useLocal<Deal[]>("deals", demo ? DEALS : []);
  const t = useGayaDok("mediakit", "tema");
  const [mk, setMk] = useLocal<MK>("mediakit", {
    nama: demo ? PROFILE.full : "",
    user: demo ? PROFILE.handle : "",
    niche: demo ? PROFILE.niche : "",
    bio: demo ? "Review jujur skincare dan haircare untuk kulit sawo matang. Tips praktis tanpa gimik, dari kamar mandi sendiri." : "",
    kontak: demo ? `${PROFILE.email} · 0812 0000 7788` : "",
    show: { audiens: true, konten: true, rate: true, brand: true },
  });
  const rc = useRateCard();
  const set = (patch: Partial<MK>) => setMk((m) => ({ ...m, ...patch }));
  const nama = mk.nama || profil.nama || penagih.nama || (session?.user.user_metadata?.nama as string | undefined) || session?.user.email?.split("@")[0] || "Nama kamu";
  const inisial = nama.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  const [foto] = useFoto();

  const { periode } = useData();
  // Hanya angka yang ditampilkan aplikasinya: followers, views 28 hari (TikTok) / 30 hari (Instagram), demografi followers.
  const D = useMemo(() => {
    const posts = postsIn(90, "all");
    const per = ds.platforms.map((p) => {
      const days = p === "tiktok" ? 28 : 30;
      const w = jendelaPlatform(p, days, periode);
      const a = angkaPlatform(p, periode, w);
      return { p, fol: followersDari(periode, p), views: a.views, days, nPost: postsIn(days, p, 0, w.e).length };
    });
    return {
      n: posts.length,
      per,
      top: kontenTerbaik(posts, DS.posts, 6),
      aud: ds.platforms.filter((p) => DS.audience[p]).map((p) => ({ p, a: DS.audience[p]! })),
    };
  }, [ds, periode]);
  const brands = [...new Set(deals.filter((d) => d.konten === "Posted").map((d) => d.brand))];
  const harga = rc.rows.filter((r) => r.harga > 0);
  const addon = rc.addon.filter((r) => r.harga > 0);
  const paket = rc.paket.map((pk) => ({ pk, h: rc.paketHarga(pk) })).filter((x) => x.h.harga > 0);
  const syarat = rc.syarat.filter((x) => x.trim());
  const adaRate = harga.length + addon.length + paket.length > 0;
  const bulan = `${BULAN_PANJANG[Number(TODAY.slice(5, 7)) - 1]} ${TODAY.slice(0, 4)}`;

  return (
    <div className="grid gap-3 lg:grid-cols-12">
      <Card className="lg:col-span-4 lg:self-start">
        <div className="space-y-4">
          <div>
            <GayaWarnaPicker t={t} label="media kit" />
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
          <p className="text-[12px] text-ink-2">Angka selalu terbaru dari data impormu. Foto profil diatur di <Link href="/akun" className="font-semibold text-link">Akun</Link>. Unduh PDF lalu kirim ke brand bersama penawaranmu.</p>
        </div>
      </Card>

      <div className="lg:col-span-8">
        <Dok gaya={t.gaya} warna={t.warna}>
          <div className="dok-kop">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="dok-lbl">Media kit · {bulan}</p>
                <h2 className="dok-h mt-1 text-[30px] sm:text-[40px]">{nama}</h2>
                {(mk.user || mk.niche) && <p className="dok-tx mt-1 text-[14px] font-semibold">{[mk.user, mk.niche].filter(Boolean).join(" · ")}</p>}
                {mk.bio && <p className="dok-mut mt-2 max-w-md text-[13px]">{mk.bio}</p>}
              </div>
              {foto ? <FotoProfil foto={foto} nama={nama} className="h-16 w-16 sm:h-20 sm:w-20" /> : <span className="dok-acc dok-h grid h-16 w-16 shrink-0 place-items-center rounded-full text-[24px] sm:h-20 sm:w-20 sm:text-[30px]">{inisial}</span>}
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {D.per.map((x) => (
                <span key={x.p} className="dok-pill">
                  {PLATFORM_LABEL[x.p]} · {x.fol?.teks ?? "–"} followers
                </span>
              ))}
            </div>
          </div>

          <div className="dok-isi space-y-3">
            <div className={`grid gap-3 ${D.per.length > 1 ? "sm:grid-cols-2" : ""}`}>
              {D.per.map((x) => (
                <div key={x.p} className="dok-blok">
                  <p className="dok-lbl mb-2">{PLATFORM_LABEL[x.p]}</p>
                  <div className="flex flex-wrap justify-between gap-x-3 gap-y-2">
                    {[
                      [x.fol?.teks ?? "–", "Followers", ""],
                      [x.views ? tulisNilai(x.views) : "–", "Views", x.views ? rentangPendek(x.views) : `${x.days} hari`],
                      [num(x.nPost), "Postingan", `${x.days} hari terakhir`],
                    ].map(([v, l, k]) => (
                      <div key={l}>
                        <p className="dok-h tnum whitespace-nowrap text-[17px] sm:text-[19px]">{v}</p>
                        <p className="dok-lbl mt-0.5">{l}</p>
                        {k && <p className="dok-mut text-[11px]">{k}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {mk.show.audiens && D.aud.length > 0 && (
              <div className="dok-blok">
                <p className="dok-lbl mb-2">Audiens (followers)</p>
                <div className="space-y-4">
                  {D.aud.map(({ p, a }) => (
                    <div key={p}>
                      {D.aud.length > 1 && <p className="mb-1.5 text-[12.5px] font-semibold">{PLATFORM_LABEL[p]}</p>}
                      <div className="grid gap-4 sm:grid-cols-3">
                        <MiniBars title="Gender" rows={a.gender.slice(0, 3)} />
                        <MiniBars title="Umur" rows={[...a.age].sort((x, y) => y.pct - x.pct).slice(0, 3)} />
                        <MiniBars title={a.cities.length ? "Kota teratas" : "Negara teratas"} rows={(a.cities.length ? a.cities : a.countries).slice(0, 4)} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {mk.show.konten && D.top.length > 0 && (
              <div>
                <p className="dok-lbl mb-2">Konten terbaik</p>
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {D.top.map((p) => (
                    <div key={p.id} className="min-w-0">
                      <Sampul p={p} className="dok-foto aspect-[4/5] w-full" fs={10.5} />
                      <p className="mt-1.5 line-clamp-2 text-[12px] font-semibold leading-snug">{p.title}</p>
                      <p className="dok-mut tnum text-[11px]">{PLATFORM_LABEL[p.platform]} · {num(p.views)} views</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {mk.show.rate && adaRate && (
              <div className="dok-blok">
                <p className="dok-lbl mb-2">Rate card</p>
                <div className={`grid gap-x-6 gap-y-4 ${addon.length || paket.length ? "sm:grid-cols-2" : ""}`}>
                  {harga.length > 0 && (
                    <div className="min-w-0">
                      <p className="mb-1 text-[12px] font-semibold">Harga per konten</p>
                      <ul>
                        {harga.map((r) => (
                          <li key={r.id} className="dok-garis flex justify-between gap-2 border-b py-1.5 last:border-0">
                            <span className="min-w-0">{r.label}</span>
                            <span className="tnum shrink-0 font-semibold">{rupiah(r.harga)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {(addon.length > 0 || paket.length > 0) && (
                    <div className="min-w-0 space-y-4">
                      {addon.length > 0 && (
                        <div>
                          <p className="mb-1 text-[12px] font-semibold">Add-on</p>
                          <ul>
                            {addon.map((r) => (
                              <li key={r.id} className="dok-garis flex justify-between gap-2 border-b py-1.5 last:border-0">
                                <span className="min-w-0">{r.label}</span>
                                <span className="tnum shrink-0 font-semibold">+{rupiah(r.harga)}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {paket.length > 0 && (
                        <div>
                          <p className="mb-1.5 text-[12px] font-semibold">Paket bundling</p>
                          <div className="space-y-2">
                            {paket.map(({ pk, h }) => (
                              <div key={pk.id} className="dok-acc rounded-[calc(var(--d-r)+4px)] p-3">
                                <p className="flex justify-between gap-2 font-semibold"><span className="min-w-0">{pk.nama}</span><span className="tnum shrink-0">{rupiah(h.harga)}</span></p>
                                <p className="text-[11.5px] opacity-85">{pk.isi.map((i) => `${i.qty}× ${i.label}`).join(" + ")}{h.full > h.harga ? ` · hemat ${rupiah(h.full - h.harga)}` : ""}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {syarat.length > 0 && (
                  <div className="dok-garis mt-4 border-t pt-3">
                    <p className="mb-1 text-[12px] font-semibold">Syarat & ketentuan</p>
                    <ol className="list-decimal gap-x-8 pl-4 text-[11.5px] leading-snug sm:columns-2">
                      {syarat.map((x, i) => <li key={i} className="mb-0.5 break-inside-avoid">{x}</li>)}
                    </ol>
                  </div>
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

/* ---------- Konten terbaik: video yang sama di TikTok dan Instagram cukup tampil sekali ---------- */
const inti = (t: string) => t.toLowerCase().replace(/#\S+/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const kataDari = (t: string) => new Set(inti(t).split(" ").filter((w) => w.length > 2));
function kembar(a: Post, b: Post) {
  const x = inti(a.title), y = inti(b.title);
  if (!x || !y) return false;
  if (x === y || (x.length >= 12 && y.startsWith(x)) || (y.length >= 12 && x.startsWith(y))) return true;
  const A = kataDari(a.title), B = kataDari(b.title);
  const kecil = Math.min(A.size, B.size);
  return kecil >= 3 && [...A].filter((w) => B.has(w)).length / kecil >= 0.8 && Math.abs(a.day - b.day) <= 14;
}
/** n konten dengan views terbanyak (90 hari dulu, lalu yang lebih lama), tanpa konten kembar lintas platform. */
function kontenTerbaik(baru: Post[], semua: Post[], n: number) {
  const urut = (l: Post[]) => [...l].sort((a, b) => b.views - a.views);
  const out: Post[] = [];
  for (const p of [...urut(baru), ...urut(semua)]) {
    if (out.length >= n) break;
    if (p.views > 0 && !out.some((q) => q.id === p.id || kembar(q, p))) out.push(p);
  }
  return out;
}

function MiniBars({ title, rows }: { title: string; rows: { label: string; pct: number }[] }) {
  const max = Math.max(...rows.map((r) => r.pct), 0.01);
  if (!rows.length) return null;
  return (
    <div>
      <p className="mb-1 text-[12px] font-semibold">{title}</p>
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.label} className="grid grid-cols-[minmax(0,1fr)_46px] items-center gap-x-2 text-[12px]">
            <span className="[overflow-wrap:anywhere]">{r.label}</span>
            <span className="tnum text-right font-semibold">{pctSmart(r.pct)}</span>
            <span className="dok-track col-span-2 h-1.5">
              <span className="dok-bar block h-1.5" style={{ width: `${(r.pct / max) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
