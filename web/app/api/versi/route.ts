// Versi kode yang sedang berjalan di server. Tab yang dibuka sebelum versi baru terpasang masih memakai kode lama;
// VersiBaru membandingkan angka ini dengan versi di browser lalu menawarkan muat ulang.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ v: process.env.NEXT_PUBLIC_VERSI ?? "dev" }, { headers: { "Cache-Control": "no-store" } });
}
