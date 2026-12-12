/**
 * Tren live untuk menu Ide & Tren.
 *   GET /api/tren          -> pencarian yang sedang naik di Google Indonesia (RSS Google Trends)
 *   GET /api/tren?q=kata   -> apa yang orang ketik di Google dan YouTube seputar kata itu
 *   GET /api/tren?berita=a|b -> berita 3 hari terakhir di Google News Indonesia untuk kata kunci niche
 *   GET /api/tren?niche=a|b  -> yang sedang diketik orang di Google & YouTube untuk tiap kata kunci niche
 * Tanpa kunci API. Hasil disimpan di CDN (Cloudflare/Vercel) supaya tidak memanggil Google di setiap kunjungan.
 */

import { denganCacheTepi } from "@/lib/cache-tepi";

export interface TrenItem {
  judul: string;
  trafik: string; // "1000+"
  angka: number; // perkiraan penelusuran
  waktu: string; // ISO
  gambar?: string;
  berita: { judul: string; url: string; sumber: string }[];
}
export interface Berita {
  judul: string;
  url: string;
  sumber: string;
  waktu: string; // ISO
}
export interface Saran {
  teks: string;
  sumber: "Google" | "YouTube";
}

const UA = "Mozilla/5.0 (compatible; CreatorDashboard/1.0)";

const entitas = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();
const tag = (xml: string, t: string) => {
  const m = xml.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`));
  return m ? entitas(m[1]) : "";
};

async function harian(): Promise<TrenItem[]> {
  const r = await fetch("https://trends.google.com/trending/rss?geo=ID", { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(7000), cache: "no-store" });
  if (!r.ok) throw new Error(`trends ${r.status}`);
  const xml = await r.text();
  const items = xml.split("<item>").slice(1).map((x) => x.split("</item>")[0]);
  return items
    .map((it) => {
      const trafik = tag(it, "ht:approx_traffic");
      const berita = it
        .split("<ht:news_item>")
        .slice(1)
        .map((n) => ({ judul: tag(n, "ht:news_item_title"), url: tag(n, "ht:news_item_url"), sumber: tag(n, "ht:news_item_source") }))
        .filter((n) => n.judul && /^https?:\/\//.test(n.url))
        .slice(0, 3);
      const pub = Date.parse(tag(it, "pubDate"));
      const gambar = tag(it, "ht:picture");
      return {
        judul: tag(it, "title"),
        trafik,
        angka: Number(trafik.replace(/\D/g, "")) || 0,
        waktu: Number.isFinite(pub) ? new Date(pub).toISOString() : new Date().toISOString(),
        gambar: /^https:\/\//.test(gambar) ? gambar : undefined,
        berita,
      };
    })
    .filter((x) => x.judul);
}

async function saranDari(q: string, yt: boolean): Promise<string[]> {
  const u = new URL("https://suggestqueries.google.com/complete/search");
  u.searchParams.set("client", "firefox");
  u.searchParams.set("hl", "id");
  u.searchParams.set("gl", "id");
  if (yt) u.searchParams.set("ds", "yt");
  u.searchParams.set("q", q);
  const r = await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(5000), cache: "no-store" });
  if (!r.ok) return [];
  // Google kadang menjawab dengan charset non-UTF-8: baca sesuai header.
  const cs = r.headers.get("content-type")?.match(/charset=([\w-]+)/i)?.[1] ?? "utf-8";
  let teks: string;
  try {
    teks = new TextDecoder(cs).decode(await r.arrayBuffer());
  } catch {
    teks = "[]";
  }
  const j = JSON.parse(teks) as [string, string[]];
  return Array.isArray(j?.[1]) ? j[1].filter((s) => typeof s === "string") : [];
}

async function saran(q: string): Promise<Saran[]> {
  // kata kunci panjang jarang punya saran: ikut cari versi 2 kata pertamanya
  const kata = q.split(/\s+/);
  const pendek = kata.length > 2 ? kata.slice(0, 2).join(" ") : "";
  const [g1, g2, g3, y1, y2, g4, y3] = await Promise.all([
    saranDari(q, false),
    saranDari(`cara ${q}`, false),
    saranDari(`${q} untuk`, false),
    saranDari(q, true),
    saranDari(`${q} tips`, true),
    pendek ? saranDari(pendek, false) : Promise.resolve([]),
    pendek ? saranDari(pendek, true) : Promise.resolve([]),
  ]);
  const lihat = new Set<string>([q.toLowerCase()]);
  const out: Saran[] = [];
  const masuk = (l: string[], sumber: Saran["sumber"]) => {
    for (const s of l) {
      const k = s.toLowerCase().trim();
      if (!k || lihat.has(k)) continue;
      lihat.add(k);
      out.push({ teks: s.trim(), sumber });
    }
  };
  masuk([...g1, ...g2, ...g3, ...g4], "Google");
  masuk([...y1, ...y2, ...y3], "YouTube");
  return out.slice(0, 40);
}

async function berita(kata: string[]): Promise<Berita[]> {
  const q = kata.map((k) => (k.includes(" ") ? `"${k}"` : k)).join(" OR ");
  const u = `https://news.google.com/rss/search?q=${encodeURIComponent(`${q} when:3d`)}&hl=id&gl=ID&ceid=ID:id`;
  const r = await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(7000), cache: "no-store" });
  if (!r.ok) throw new Error(`news ${r.status}`);
  const xml = await r.text();
  const lihat = new Set<string>();
  return xml
    .split("<item>")
    .slice(1)
    .map((x) => x.split("</item>")[0])
    .map((it) => {
      const sumber = entitas(it.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ?? "");
      const judul = tag(it, "title").replace(new RegExp(`\\s+-\\s+${sumber.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`), "");
      const pub = Date.parse(tag(it, "pubDate"));
      return { judul, url: tag(it, "link"), sumber, waktu: Number.isFinite(pub) ? new Date(pub).toISOString() : "" };
    })
    .filter((b) => b.judul && /^https:\/\//.test(b.url) && b.waktu && !lihat.has(b.judul.toLowerCase()) && lihat.add(b.judul.toLowerCase()))
    .sort((a, b) => b.waktu.localeCompare(a.waktu))
    .slice(0, 12);
}

/** Saran pencarian per kata kunci niche: apa yang orang ketik sekarang di Google dan YouTube. */
async function dicariNiche(kata: string[]) {
  return Promise.all(
    kata.map(async (k) => {
      const [g, y] = await Promise.all([saranDari(k, false), saranDari(k, true)]);
      const lihat = new Set<string>([k.toLowerCase()]);
      const saran: Saran[] = [];
      for (const [l, sumber] of [[g, "Google"], [y, "YouTube"]] as const)
        for (const s of l.slice(0, 7)) {
          const t = s.trim();
          if (!t || lihat.has(t.toLowerCase())) continue;
          lihat.add(t.toLowerCase());
          saran.push({ teks: t, sumber });
        }
      return { k, saran };
    }),
  );
}

const jawab = (data: unknown, detik: number) =>
  Response.json(data, { headers: { "Cache-Control": `public, s-maxage=${detik}, stale-while-revalidate=${detik * 2}` } });

export const GET = (req: Request) => denganCacheTepi(req, () => tren(req));

async function tren(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q")?.replace(/\s+/g, " ").trim().slice(0, 60) ?? "";
  const kata = (sp.get("berita") ?? "").split("|").map((k) => k.replace(/["\s]+/g, " ").trim().slice(0, 40)).filter(Boolean).slice(0, 8);
  const niche = (sp.get("niche") ?? "").split("|").map((k) => k.replace(/["\s]+/g, " ").trim().slice(0, 40)).filter(Boolean).slice(0, 6);
  try {
    if (niche.length) return jawab({ kata: await dicariNiche(niche) }, 3600);
    if (kata.length) return jawab({ berita: await berita(kata) }, 1800);
    if (q) return jawab({ q, saran: await saran(q) }, 3600);
    return jawab({ tren: await harian(), diambil: new Date().toISOString() }, 1800);
  } catch {
    return Response.json({ error: "Sumber tren sedang tidak bisa dihubungi. Coba lagi sebentar." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
