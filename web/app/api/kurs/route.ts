/**
 * Kurs untuk pilihan mata uang di Pengaturan.
 *   GET /api/kurs -> { tanggal, sumber, idrPer: { USD, MYR } }  (rupiah per 1 dolar AS / 1 ringgit)
 * Sumber utama Frankfurter (kurs acuan Bank Sentral Eropa), cadangan open.er-api.com. Disimpan di CDN 12 jam.
 */
import { denganCacheTepi } from "@/lib/cache-tepi";
import { KURS_CADANGAN, type Kurs } from "@/lib/uang";

const SIMPAN = { "Cache-Control": "public, s-maxage=43200, stale-while-revalidate=86400" };

async function ambil(url: string) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000), next: { revalidate: 43200 } });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

export const GET = (req: Request) => denganCacheTepi(req, ambilKurs);

async function ambilKurs() {
  try {
    const j = (await ambil("https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR,MYR")) as { date: string; rates: { IDR: number; MYR: number } };
    if (j.rates?.IDR && j.rates?.MYR) {
      const kurs: Kurs = { tanggal: j.date, sumber: "Bank Sentral Eropa", idrPer: { USD: Math.round(j.rates.IDR), MYR: Math.round(j.rates.IDR / j.rates.MYR) } };
      return Response.json(kurs, { headers: SIMPAN });
    }
  } catch {}
  try {
    const j = (await ambil("https://open.er-api.com/v6/latest/USD")) as { time_last_update_unix: number; rates: { IDR: number; MYR: number } };
    if (j.rates?.IDR && j.rates?.MYR) {
      const kurs: Kurs = { tanggal: new Date(j.time_last_update_unix * 1000).toISOString().slice(0, 10), sumber: "ExchangeRate-API", idrPer: { USD: Math.round(j.rates.IDR), MYR: Math.round(j.rates.IDR / j.rates.MYR) } };
      return Response.json(kurs, { headers: SIMPAN });
    }
  } catch {}
  const kurs: Kurs = { tanggal: "", sumber: "perkiraan", idrPer: KURS_CADANGAN };
  return Response.json(kurs, { headers: { "Cache-Control": "public, s-maxage=600" } });
}
