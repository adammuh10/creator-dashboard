/**
 * Catatan error dari browser pengguna. Tidak disimpan di database: ditulis ke log Worker
 * (Cloudflare → Workers & Pages → creator-dashboard → Observability, cari "galat").
 * Tidak memuat data pribadi: hanya pesan error, halaman, browser, dan versi.
 */
const jejak = new Map<string, number[]>();
function kebanyakan(ip: string) {
  const now = Date.now();
  const l = (jejak.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  l.push(now);
  jejak.set(ip, l);
  return l.length > 20;
}
const potong = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");

export async function POST(req: Request) {
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "?";
  if (kebanyakan(ip)) return new Response(null, { status: 204 });
  let b: Record<string, unknown> = {};
  try {
    b = JSON.parse((await req.text()).slice(0, 8000));
  } catch {
    return new Response(null, { status: 204 });
  }
  console.error(
    JSON.stringify({
      galat: potong(b.pesan, 500),
      jenis: potong(b.jenis, 30),
      stack: potong(b.stack, 1500),
      halaman: potong(b.halaman, 200).replace(/[?#].*$/, ""),
      versi: potong(b.versi, 20),
      browser: (req.headers.get("user-agent") || "").slice(0, 200),
    }),
  );
  return new Response(null, { status: 204 });
}
