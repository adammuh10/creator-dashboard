"use client";
// Peta penonton: negara diwarnai sesuai porsi (choropleth), kota jadi gelembung.
// Zoom Dunia / Asia Tenggara / Indonesia; ranking di samping terhubung dengan peta.
import { geoMercator, geoNaturalEarth1, geoPath, type GeoPermissibleObjects } from "d3-geo";
import type { Feature, Geometry } from "geojson";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { ASIA_TENGGARA, TITIK_NEGARA, kodeNegara, posisiKota } from "@/lib/geo";
import { pctSmart } from "@/lib/format";
import type { Share } from "@/lib/types";
import { Segmented } from "../ui/Segmented";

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
  const [view, setView] = useState<View>(awal);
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
  const fs = Math.min(30, Math.max(13, (13 * W) / lebar / 1.25));

  const proj = useMemo(() => {
    if (view === "dunia") return geoNaturalEarth1().fitExtent([[6, 6], [W - 6, H - 6]], { type: "Sphere" });
    const [[x0, y0], [x1, y1]] = BOX[view];
    return geoMercator().fitExtent([[14, 14], [W - 14, H - 14]], { type: "MultiPoint", coordinates: [[x0, y0], [x1, y1]] } as GeoPermissibleObjects);
  }, [view]);
  const path = useMemo(() => geoPath(proj), [proj]);

  const maxN = Math.max(0.0001, ...neg.map((n) => n.pct));
  const maxK = Math.max(0.0001, ...kota.map((k) => k.pct));
  const byId = new Map(neg.filter((n) => n.id).map((n) => [n.id!, n]));
  const isi = (p: number) => {
    const t = Math.log1p(p * 300) / Math.log1p(maxN * 300);
    return `color-mix(in oklab, var(--c1) ${Math.round(22 + 78 * t)}%, var(--map-0))`;
  };
  const rSkala = view === "dunia" ? 9 : 26;

  // Label 3 kota teratas; geser ke bawah atau lewati kalau bertabrakan.
  const label = new Map<string, [number, number]>();
  if (view !== "dunia") {
    const kotak: [number, number, number, number][] = [];
    for (const k of kota) {
      if (label.size >= 3) break;
      const xy = k.at && proj(k.at);
      if (!xy) continue;
      const r = 3 + rSkala * Math.sqrt(k.pct / maxK);
      const w = k.label.length * fs * 0.58;
      for (const dy of [4, 20, -12]) {
        const b: [number, number, number, number] = [xy[0] + r + 4, xy[1] + dy * (fs / 13) - fs, xy[0] + r + 4 + w, xy[1] + dy * (fs / 13) + 3];
        if (!kotak.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) {
          kotak.push(b);
          label.set(k.label, [b[0], xy[1] + dy * (fs / 13)]);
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
            <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-manipulation" role="img" aria-label={`Peta penonton. ${baca}`} onMouseLeave={() => setHov(null)}>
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
                  {kota.map((k, i) => {
                    const xy = k.at && proj(k.at);
                    if (!xy) return null;
                    const r = 3 + rSkala * Math.sqrt(k.pct / maxK);
                    const on = hov === `k:${k.label}`;
                    return (
                      <g key={k.label} className="cursor-pointer" onMouseEnter={() => setHov(`k:${k.label}`)} onClick={(e) => { e.stopPropagation(); setHov(`k:${k.label}`); }}>
                        <motion.circle
                          cx={xy[0]}
                          cy={xy[1]}
                          initial={{ r: 0 }}
                          animate={{ r }}
                          transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.15 + i * 0.05 }}
                          fill="var(--bubble)"
                          fillOpacity={0.9}
                          stroke="var(--c2)"
                          strokeWidth={on ? 2.5 : 1.4}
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
        </div>
        <p className="mt-2 rounded-lg bg-hl-soft px-2.5 py-1.5 text-[12.5px] font-medium sm:hidden">{baca}</p>
        {kota.some((k) => k.at) && <p className="mt-1.5 text-[11.5px] text-ink-2">Gelembung = kota. Makin besar, makin banyak penontonnya.</p>}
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
                      <span className="truncate font-medium">{x.label}</span>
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
