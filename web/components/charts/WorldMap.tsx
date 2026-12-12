"use client";
// Peta penonton: negara diwarnai sesuai porsi (choropleth), kota jadi gelembung.
// Zoom Dunia / Asia Tenggara / Indonesia, lalu bisa diperbesar (tombol, cubit, Ctrl+scroll, ketuk dua kali) dan digeser.
// Zoom diterapkan ke proyeksi, jadi gelembung dan label tetap berukuran sama, hanya letaknya yang melebar.
import { geoMercator, geoNaturalEarth1, geoPath, type GeoPermissibleObjects } from "d3-geo";
import type { Feature, Geometry } from "geojson";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { ASIA_TENGGARA, TITIK_NEGARA, kodeNegara, posisiKota } from "@/lib/geo";
import { pctSmart } from "@/lib/format";
import type { Share } from "@/lib/types";
import { Segmented } from "../ui/Segmented";
import { Icon } from "../ui/Icon";

type Negara = { id: string; name: string; f: Feature<Geometry, { name: string }> };
let muat: Promise<Negara[]> | null = null;
function muatPeta() {
  muat ??= import("world-atlas/countries-110m.json").then((m) => {
    const topo = ((m as { default?: unknown }).default ?? m) as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
    const fc = feature(topo, topo.objects.countries);
    return fc.features.filter((f) => f.id !== "010").map((f) => ({ id: String(f.id ?? ""), name: f.properties.name, f }));
  });
  return muat;
}

const W = 800;
const H = 430;
type View = "dunia" | "sea" | "id";
const BOX: Record<Exclude<View, "dunia">, [[number, number], [number, number]]> = {
  sea: [[92, -12], [141, 21]],
  id: [[94.5, -11.2], [141.2, 6.2]],
};
const LAINNYA = /^(lainnya|others?|other|unknown)$/i;
type Zoom = { z: number; x: number; y: number };
const Z0: Zoom = { z: 1, x: 0, y: 0 };
const ZMAKS = 8;
const batas = (z: number, x: number, y: number): Zoom => ({ z, x: Math.min(0, Math.max(W - W * z, x)), y: Math.min(0, Math.max(H - H * z, y)) });

export function WorldMap({ countries, cities }: { countries: Share[]; cities: Share[] }) {
  const [peta, setPeta] = useState<Negara[] | null>(null);
  const [gagal, setGagal] = useState(false);
  useEffect(() => {
    muatPeta().then(setPeta, () => setGagal(true));
  }, []);

  const atlas = useMemo(() => new Map((peta ?? []).map((n) => [n.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(), n.id])), [peta]);
  const neg = useMemo(
    () => countries.filter((c) => !LAINNYA.test(c.label)).map((c) => ({ ...c, id: kodeNegara(c.label, atlas) })),
    [countries, atlas],
  );
  const kota = useMemo(() => cities.filter((c) => !LAINNYA.test(c.label)).map((c) => ({ ...c, at: posisiKota(c.label) })), [cities]);

  const awal: View = neg.length && neg[0].id && !ASIA_TENGGARA.has(neg[0].id) ? "dunia" : kota.some((k) => k.at) && (!neg.length || neg[0].id === "360") ? "id" : "sea";
  const [view, setViewAsli] = useState<View>(awal);
  const [zoom, setZoom] = useState<Zoom>(Z0);
  const setView = (v: View) => {
    setViewAsli(v);
    setZoom(Z0);
  };
  const zoomDi = (f: number, px = W / 2, py = H / 2) =>
    setZoom((o) => {
      const z = Math.min(ZMAKS, Math.max(1, o.z * f));
      const k = z / o.z;
      return z === 1 ? Z0 : batas(z, px - (px - o.x) * k, py - (py - o.y) * k);
    });
  const svgRef = useRef<SVGSVGElement>(null);
  const jari = useRef(new Map<number, { x: number; y: number; x0: number; y0: number }>());
  const digeser = useRef(false);
  const keVB = (cx: number, cy: number): [number, number] => {
    const r = svgRef.current?.getBoundingClientRect();
    return r ? [((cx - r.left) * W) / r.width, ((cy - r.top) * H) / r.height] : [W / 2, H / 2];
  };
  // Ctrl/Cmd + scroll (dan cubit di trackpad) = zoom; scroll biasa tetap menggulir halaman
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const roda = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const [px, py] = keVB(e.clientX, e.clientY);
      zoomDi(Math.exp(-e.deltaY * 0.01), px, py);
    };
    el.addEventListener("wheel", roda, { passive: false });
    return () => el.removeEventListener("wheel", roda);
  });
  const tekan = (e: React.PointerEvent<SVGSVGElement>) => {
    jari.current.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
    if (jari.current.size === 1) digeser.current = false;
  };
  const gerak = (e: React.PointerEvent<SVGSVGElement>) => {
    const j = jari.current.get(e.pointerId);
    if (!j) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (jari.current.size >= 2) {
      const [a, b] = [...jari.current.values()];
      const d0 = Math.hypot(a.x - b.x, a.y - b.y);
      j.x = e.clientX;
      j.y = e.clientY;
      const d1 = Math.hypot(a.x - b.x, a.y - b.y);
      digeser.current = true;
      if (d0 > 0) {
        const [px, py] = keVB((a.x + b.x) / 2, (a.y + b.y) / 2);
        zoomDi(d1 / d0, px, py);
      }
      return;
    }
    const dx = e.clientX - j.x;
    const dy = e.clientY - j.y;
    j.x = e.clientX;
    j.y = e.clientY;
    if (!digeser.current && Math.hypot(e.clientX - j.x0, e.clientY - j.y0) < 5) return;
    if (zoom.z <= 1) return;
    if (!digeser.current) e.currentTarget.setPointerCapture(e.pointerId);
    digeser.current = true;
    setZoom((o) => batas(o.z, o.x + (dx * W) / r.width, o.y + (dy * H) / r.height));
  };
  const lepas = (e: React.PointerEvent<SVGSVGElement>) => {
    jari.current.delete(e.pointerId);
  };
  const [daftar, setDaftar] = useState<"n" | "k">(neg.length ? "n" : "k");
  const [hov, setHov] = useState<string | null>(null);
  // Skala teks: viewBox 800 px dikecilkan ke lebar layar, jadi label dibesarkan di layar sempit.
  const box = useRef<HTMLDivElement>(null);
  const [lebar, setLebar] = useState(800);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setLebar(e.contentRect.width || 800));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fs = Math.min(34, Math.max(13, (12 * W) / lebar)); // tampil minimal 12 px di layar

  const proj = useMemo(() => {
    let p;
    if (view === "dunia") p = geoNaturalEarth1().fitExtent([[6, 6], [W - 6, H - 6]], { type: "Sphere" });
    else {
      const [[x0, y0], [x1, y1]] = BOX[view];
      p = geoMercator().fitExtent([[14, 14], [W - 14, H - 14]], { type: "MultiPoint", coordinates: [[x0, y0], [x1, y1]] } as GeoPermissibleObjects);
    }
    if (zoom.z === 1 && !zoom.x && !zoom.y) return p;
    const [tx, ty] = p.translate();
    return p.scale(p.scale() * zoom.z).translate([tx * zoom.z + zoom.x, ty * zoom.z + zoom.y]);
  }, [view, zoom]);
  const path = useMemo(() => geoPath(proj), [proj]);

  const maxN = Math.max(0.0001, ...neg.map((n) => n.pct));
  const maxK = Math.max(0.0001, ...kota.map((k) => k.pct));
  const byId = new Map(neg.filter((n) => n.id).map((n) => [n.id!, n]));
  const isi = (p: number) => {
    const t = Math.log1p(p * 300) / Math.log1p(maxN * 300);
    // saat zoom ke kota, negara dibuat lebih muda supaya gelembung kota menonjol
    return `color-mix(in oklab, var(--c1) ${Math.round(ringan ? 8 + 30 * t : 22 + 78 * t)}%, var(--map-0))`;
  };
  const rSkala = view === "dunia" ? 9 : 24;
  const diam = useReducedMotionConfig();
  // Warna gelembung kota ikut skala sedikit–banyak (sama dengan legenda).
  const isiK = (p: number) => `color-mix(in oklab, var(--c1) ${Math.round(22 + 78 * Math.sqrt(p / maxK))}%, var(--map-0))`;

  // Posisi gelembung: mulai dari titik kota, lalu didorong sedikit supaya tidak saling menimpa.
  const titik = useMemo(() => {
    const t = kota.flatMap((k, i) => {
      const xy = k.at && proj(k.at);
      if (!xy) return [];
      return [{ k, i, x0: xy[0], y0: xy[1], x: xy[0], y: xy[1], r: 3 + rSkala * Math.sqrt(k.pct / maxK) }];
    });
    for (let it = 0; it < 160; it++) {
      let geser = false;
      for (let a = 0; a < t.length; a++)
        for (let b = a + 1; b < t.length; b++) {
          const A = t[a], B = t[b];
          let dx = B.x - A.x, dy = B.y - A.y;
          let d = Math.hypot(dx, dy);
          if (d < 0.01) { dx = Math.cos(b * 2.4); dy = Math.sin(b * 2.4); d = 1; }
          const min = A.r + B.r + 1.5;
          if (d >= min) continue;
          const dorong = min - d;
          const wA = B.r / (A.r + B.r); // yang besar bergeser lebih sedikit
          A.x -= (dx / d) * dorong * wA; A.y -= (dy / d) * dorong * wA;
          B.x += (dx / d) * dorong * (1 - wA); B.y += (dy / d) * dorong * (1 - wA);
          geser = true;
        }
      for (const p of t) { p.x += (p.x0 - p.x) * 0.02; p.y += (p.y0 - p.y) * 0.02; }
      if (!geser) break;
    }
    return t;
  }, [kota, proj, rSkala, maxK]);
  const posK = new Map(titik.map((p) => [p.k.label, p]));
  const ringan = view !== "dunia" && titik.length > 0;

  // Label 3 kota teratas; geser ke bawah atau lewati kalau bertabrakan.
  const label = new Map<string, [number, number]>();
  if (view !== "dunia") {
    const kotak: [number, number, number, number][] = titik.map((p) => [p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r]);
    for (const k of kota) {
      if (label.size >= 3) break;
      const p = posK.get(k.label);
      if (!p) continue;
      const xy: [number, number] = [p.x, p.y];
      const r = p.r;
      const w = k.label.length * fs * 0.58;
      const [x, y] = xy;
      const calon: [number, number][] = [
        [x + r + 4, y + fs * 0.35], // kanan
        [x - r - 4 - w, y + fs * 0.35], // kiri
        [x - w / 2, y - r - 5], // atas
        [x - w / 2, y + r + fs], // bawah
      ];
      for (const [bx, by] of calon) {
        const b: [number, number, number, number] = [bx, by - fs, bx + w, by + 3];
        if (b[0] < 2 || b[2] > W - 2 || b[1] < 2 || b[3] > H - 2) continue;
        if (!kotak.some((o, j) => titik[j]?.k.label !== k.label && b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) {
          kotak.push(b);
          label.set(k.label, [bx, by]);
          break;
        }
      }
    }
  }

  const aktif = hov ? (neg.find((n) => `n:${n.label}` === hov) ?? kota.find((k) => `k:${k.label}` === hov)) : null;
  const rank = (l: Share[], x: Share) => l.findIndex((y) => y.label === x.label) + 1;
  const baca = aktif
    ? `${aktif.label} · ${pctSmart(aktif.pct)} penonton · peringkat ${"id" in aktif ? rank(neg, aktif) : rank(kota, aktif)}`
    : neg[0]
      ? `${neg[0].label} terbesar: ${pctSmart(neg[0].pct)}. Ketuk wilayah untuk detail.`
      : "Ketuk gelembung kota untuk detail.";

  const tak = (daftar === "n" ? neg.filter((n) => !n.id) : kota.filter((k) => !k.at)).length;
  const items = daftar === "n" ? neg : kota;
  const sisa = (daftar === "n" ? countries : cities).find((c) => LAINNYA.test(c.label));
  const maxL = daftar === "n" ? maxN : maxK;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <Segmented
            size="sm"
            label="Zoom peta"
            value={view}
            onChange={setView}
            options={[
              { value: "dunia", label: "Dunia" },
              { value: "sea", label: "Asia Tenggara" },
              { value: "id", label: "Indonesia" },
            ]}
          />
          <span className="flex items-center gap-1.5 text-[11.5px] text-ink-2">
            sedikit
            <span className="h-2 w-16 rounded-full" style={{ background: "linear-gradient(90deg, color-mix(in oklab, var(--c1) 22%, var(--map-0)), var(--c1))" }} />
            banyak
          </span>
        </div>
        <div ref={box} className="relative overflow-hidden rounded-2xl border border-line" style={{ background: "color-mix(in oklab, var(--c1) 4%, var(--card))" }}>
          <p aria-live="polite" className="hidden sm:absolute sm:left-2 sm:top-2 sm:z-10 sm:block sm:max-w-[85%] sm:rounded-lg sm:border sm:border-line sm:bg-card/95 sm:px-2 sm:py-1 sm:text-[11.5px] sm:font-medium sm:text-ink sm:shadow-sm">
            {baca}
          </p>
          {gagal ? (
            <p className="grid aspect-[800/430] place-items-center text-[13px] text-ink-2">Peta tidak termuat. Ranking di samping tetap lengkap.</p>
          ) : !peta ? (
            <div className="aspect-[800/430] animate-pulse" style={{ background: "var(--map-0)" }} />
          ) : (
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              className={`block h-auto w-full select-none ${zoom.z > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
              style={{ touchAction: zoom.z > 1 ? "none" : "pan-y" }}
              role="img"
              aria-label={`Peta penonton. ${baca}`}
              onMouseLeave={() => setHov(null)}
              onPointerDown={tekan}
              onPointerMove={gerak}
              onPointerUp={lepas}
              onPointerCancel={lepas}
              onClickCapture={(e) => {
                if (digeser.current) {
                  e.stopPropagation();
                  digeser.current = false;
                }
              }}
              onDoubleClick={(e) => {
                const [px, py] = keVB(e.clientX, e.clientY);
                zoomDi(2, px, py);
              }}
            >
              <AnimatePresence mode="wait">
                <motion.g key={view} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} style={{ originX: "50%", originY: "50%" }}>
                  {peta.map((n) => {
                    const d = byId.get(n.id);
                    const on = d && hov === `n:${d.label}`;
                    return (
                      <path
                        key={n.id + n.name}
                        d={path(n.f) ?? ""}
                        fill={d ? isi(d.pct) : "var(--map-0)"}
                        stroke={on ? "var(--c2)" : "var(--card)"}
                        strokeWidth={on ? 2 : 0.7}
                        vectorEffect="non-scaling-stroke"
                        className={d ? "cursor-pointer transition-[stroke-width]" : ""}
                        onMouseEnter={d ? () => setHov(`n:${d.label}`) : undefined}
                        onClick={d ? () => setHov(`n:${d.label}`) : () => setHov(null)}
                      />
                    );
                  })}
                  {neg.map((d) => {
                    const ll = d.id ? TITIK_NEGARA[d.id] : undefined;
                    const xy = ll && proj(ll);
                    if (!xy) return null;
                    return (
                      <circle key={d.label} cx={xy[0]} cy={xy[1]} r={view === "dunia" ? 3.5 : 6} fill={isi(d.pct)} stroke="var(--c2)" strokeWidth={hov === `n:${d.label}` ? 2 : 1} className="cursor-pointer" onMouseEnter={() => setHov(`n:${d.label}`)} onClick={() => setHov(`n:${d.label}`)} />
                    );
                  })}
                  {titik.map((p) => (p.x !== p.x0 || p.y !== p.y0) && Math.hypot(p.x - p.x0, p.y - p.y0) > p.r * 0.6 && (
                    <g key={`garis-${p.k.label}`} className="pointer-events-none">
                      <line x1={p.x0} y1={p.y0} x2={p.x} y2={p.y} stroke="var(--ink-2)" strokeOpacity={0.45} strokeWidth={1} vectorEffect="non-scaling-stroke" />
                      <circle cx={p.x0} cy={p.y0} r={1.8} fill="var(--ink-2)" />
                    </g>
                  ))}
                  {[...titik].sort((a, b) => b.r - a.r).map((p) => {
                    const { k, i, x, y, r } = p;
                    const on = hov === `k:${k.label}`;
                    const kuat = Math.sqrt(k.pct / maxK);
                    return (
                      <g key={k.label} className="cursor-pointer" onMouseEnter={() => setHov(`k:${k.label}`)} onClick={(e) => { e.stopPropagation(); setHov(`k:${k.label}`); }}>
                        {!diam && (
                          <motion.circle
                            cx={x}
                            cy={y}
                            fill="none"
                            stroke="var(--c1)"
                            strokeWidth={1.5}
                            className="pointer-events-none"
                            initial={{ r, opacity: 0 }}
                            animate={{ r: [r, r + 6 + r * 0.7], opacity: [0.55 * (0.4 + kuat * 0.6), 0] }}
                            transition={{ duration: 2.4, ease: "easeOut", repeat: Infinity, delay: 0.8 + (i % 6) * 0.4, repeatDelay: 0.6 }}
                          />
                        )}
                        <motion.circle
                          cx={x}
                          cy={y}
                          initial={{ r: 0 }}
                          animate={{ r }}
                          transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.15 + i * 0.05 }}
                          fill={isiK(k.pct)}
                          fillOpacity={0.82}
                          stroke={on ? "var(--c2)" : "var(--card)"}
                          strokeWidth={on ? 2.5 : 1.2}
                        />
                        {label.get(k.label) && (
                          <text x={label.get(k.label)![0]} y={label.get(k.label)![1]} fontSize={fs} fontWeight={700} fill="var(--ink)" stroke="var(--card)" strokeWidth={fs / 4} paintOrder="stroke" className="pointer-events-none">
                            {k.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </motion.g>
              </AnimatePresence>
            </svg>
          )}
          {peta && !gagal && (
            <div className="absolute bottom-2 right-2 z-10 flex flex-col overflow-hidden rounded-xl border border-line bg-card/95 shadow-sm">
              <button type="button" aria-label="Perbesar peta" disabled={zoom.z >= ZMAKS} onClick={() => zoomDi(1.6)} className="grid h-9 w-9 place-items-center text-[18px] font-bold hover:bg-hl-soft disabled:opacity-40">
                +
              </button>
              <button type="button" aria-label="Perkecil peta" disabled={zoom.z <= 1} onClick={() => zoomDi(1 / 1.6)} className="grid h-9 w-9 place-items-center border-t border-line text-[18px] font-bold hover:bg-hl-soft disabled:opacity-40">
                −
              </button>
              {zoom.z > 1 && (
                <button type="button" aria-label="Kembalikan peta" onClick={() => setZoom(Z0)} className="grid h-9 w-9 place-items-center border-t border-line hover:bg-hl-soft">
                  <Icon name="refresh" className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>
        <p className="mt-1.5 text-[11.5px] text-ink-2">Perbesar dengan tombol +, cubit dua jari, Ctrl + scroll, atau ketuk dua kali. Setelah diperbesar, seret peta untuk menjelajah.</p>
        <p className="mt-2 rounded-lg bg-hl-soft px-2.5 py-1.5 text-[12.5px] font-medium sm:hidden">{baca}</p>
        {kota.some((k) => k.at) && <p className="mt-1.5 text-[11.5px] text-ink-2">Gelembung = kota. Makin besar dan pekat, makin banyak penontonnya. Kota yang berdekatan digeser sedikit, garis tipis menunjuk letak aslinya.</p>}
      </div>

      <div className="min-w-0">
        {neg.length > 0 && kota.length > 0 && (
          <Segmented
            size="sm"
            label="Ranking"
            value={daftar}
            onChange={setDaftar}
            options={[
              { value: "n", label: "Negara" },
              { value: "k", label: "Kota" },
            ]}
          />
        )}
        <ol className="mt-2 space-y-1">
          {items.slice(0, 8).map((x, i) => {
            const key = `${daftar}:${x.label}`;
            const on = hov === key;
            return (
              <li key={x.label}>
                <button
                  onMouseEnter={() => setHov(key)}
                  onFocus={() => setHov(key)}
                  onClick={() => setHov(on ? null : key)}
                  className={`flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-[13px] transition-colors ${on ? "bg-accent-soft" : "hover:bg-accent-soft"}`}
                >
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${i === 0 ? "bg-[var(--c1)] text-[var(--on-c1)]" : "bg-hl-soft text-ink"}`}>{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-2">
                      <span className="[overflow-wrap:anywhere] font-medium">{x.label}</span>
                      <span className="tnum shrink-0 font-semibold">{pctSmart(x.pct)}</span>
                    </span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-hl-soft">
                      <motion.span className="block h-full rounded-full" style={{ background: "var(--c1)" }} initial={{ width: 0 }} animate={{ width: `${(x.pct / maxL) * 100}%` }} transition={{ duration: 0.6, delay: i * 0.04 }} />
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        {sisa && <p className="mt-1 px-2 text-[12px] text-ink-2">Lainnya: {pctSmart(sisa.pct)}</p>}
        {tak > 0 && <p className="mt-1 px-2 text-[11.5px] text-ink-2">{tak} {daftar === "n" ? "negara" : "kota"} belum ada titiknya di peta, tapi tetap dihitung di ranking.</p>}
      </div>
    </div>
  );
}
