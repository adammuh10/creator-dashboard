/**
 * Kotak saran, laporan bug, dan ulasan dari menu Pengaturan.
 *   POST /api/masukan  { jenis: "Saran" | "Bug" | "Ulasan" | "Lainnya", pesan, bintang?, halaman?, perangkat?, balasKe? }
 * Diteruskan lewat email (FormSubmit) dari server, jadi alamat email tujuan tidak pernah sampai ke browser.
 * Kiriman pertama memicu email aktivasi dari FormSubmit ke alamat tujuan; klik sekali, setelah itu semua masuk.
 */

const TUJUAN = process.env.MASUKAN_EMAIL || "gamagerplis@gmail.com";
const SITUS = "https://creator-dashboard-web.vercel.app";
const JENIS = ["Saran", "Bug", "Ulasan", "Lainnya"] as const;

// batas sederhana per IP (per instance server): 8 kiriman per 10 menit
const jejak = new Map<string, number[]>();
function kebanyakan(ip: string) {
  const now = Date.now();
  const l = (jejak.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  l.push(now);
  jejak.set(ip, l);
  return l.length > 8;
}

const potong = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export async function POST(req: Request) {
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
  if (kebanyakan(ip)) return Response.json({ ok: false, pesan: "Terlalu banyak kiriman. Coba lagi beberapa menit lagi." }, { status: 429 });

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return Response.json({ ok: false, pesan: "Isian tidak terbaca." }, { status: 400 });
  }
  const jenis = JENIS.includes(b.jenis as (typeof JENIS)[number]) ? (b.jenis as string) : "Lainnya";
  const pesan = potong(b.pesan, 4000);
  const bintang = jenis === "Ulasan" ? Math.min(5, Math.max(1, Math.round(Number(b.bintang) || 0))) : 0;
  if (jenis === "Ulasan" ? !bintang : pesan.length < 3) return Response.json({ ok: false, pesan: "Tulis pesannya dulu." }, { status: 400 });
  const balasKe = potong(b.balasKe, 200);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(balasKe);

  const isi: Record<string, string> = {
    _subject: jenis === "Ulasan" ? `Ulasan ${"★".repeat(bintang)}${"☆".repeat(5 - bintang)} · Creator Dashboard` : `${jenis} · Creator Dashboard`,
    _template: "table",
    _captcha: "false",
    Jenis: jenis,
    ...(bintang ? { Bintang: `${bintang} dari 5` } : {}),
    Pesan: pesan || "(tanpa komentar)",
    Halaman: potong(b.halaman, 200) || "-",
    Perangkat: potong(b.perangkat, 300) || "-",
    "Boleh dibalas ke": emailValid ? balasKe : "tidak minta dibalas",
    Waktu: new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB",
  };
  if (emailValid) isi._replyto = balasKe;

  try {
    const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(TUJUAN)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", Origin: SITUS, Referer: `${SITUS}/pengaturan` },
      body: JSON.stringify(isi),
      signal: AbortSignal.timeout(12_000),
    });
    const j = (await r.json().catch(() => ({}))) as { success?: string | boolean; message?: string };
    const ok = r.ok && String(j.success) === "true";
    if (!ok) {
      console.error("masukan gagal", r.status, j.message);
      return Response.json({ ok: false, pesan: "Belum terkirim. Coba lagi sebentar lagi." }, { status: 502 });
    }
    return Response.json({ ok: true });
  } catch (e) {
    console.error("masukan error", e);
    return Response.json({ ok: false, pesan: "Belum terkirim. Periksa koneksi lalu coba lagi." }, { status: 502 });
  }
}
