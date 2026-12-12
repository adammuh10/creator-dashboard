/** Simpan respons GET di cache tepi Cloudflare (Cache API) selama s-maxage di header-nya,
 *  supaya sumber luar (Google Trends, kurs) tidak dipanggil di setiap kunjungan.
 *  Di Vercel/Node `caches.default` tidak ada, jadi langsung jalan seperti biasa (CDN Vercel yang menyimpan). */
type CacheTepi = { match(r: Request): Promise<Response | undefined>; put(r: Request, res: Response): Promise<void> };

export async function denganCacheTepi(req: Request, buat: () => Promise<Response>): Promise<Response> {
  const tepi = (globalThis as { caches?: { default?: CacheTepi } }).caches?.default;
  if (!tepi || req.method !== "GET") return buat();
  const kunci = new Request(req.url, { method: "GET" });
  const ada = await tepi.match(kunci).catch(() => undefined);
  if (ada) return ada;
  const res = await buat();
  if (res.ok && /s-maxage=\d+/.test(res.headers.get("Cache-Control") ?? "")) await tepi.put(kunci, res.clone()).catch(() => {});
  return res;
}
