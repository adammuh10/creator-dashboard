import { ConnErr, bearer, userFrom } from "@/lib/connect-server";
import { bacaScreenshot, isMedia, ssEnabled } from "@/lib/screenshot-server";

export const maxDuration = 60;

const BATAS_HARIAN = 40;
const MAKS_BASE64 = 3_500_000; // di bawah batas body 4,5 MB Vercel

/** Apakah fitur baca screenshot aktif. */
export function GET() {
  return Response.json({ enabled: ssEnabled() }, { headers: { "Cache-Control": "no-store" } });
}

/** Baca satu screenshot insight. Body: { image: base64 tanpa prefix, mediaType, today: YYYY-MM-DD }. */
export async function POST(req: Request) {
  try {
    if (!ssEnabled()) throw new ConnErr("Fitur screenshot belum aktif.", 503);
    const u = await userFrom(bearer(req));
    if (!u) throw new ConnErr("Masuk dulu ke akun Creator Dashboard.", 401);
    const body = (await req.json().catch(() => null)) as { image?: unknown; mediaType?: unknown; today?: unknown } | null;
    const image = typeof body?.image === "string" ? body.image : "";
    if (!image || image.length > MAKS_BASE64 || !isMedia(body?.mediaType)) throw new ConnErr("Gambar tidak valid atau terlalu besar.", 400);
    const today = typeof body?.today === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.today) ? body.today : new Date().toISOString().slice(0, 10);

    // Batas harian per pengguna supaya biaya terkendali.
    const { data: q } = await u.sb.from("user_state").select("value").eq("key", "ss-kuota").maybeSingle();
    const kuota = (q?.value as { d?: string; n?: number } | null) ?? {};
    const n = kuota.d === today ? (kuota.n ?? 0) : 0;
    if (n >= BATAS_HARIAN) throw new ConnErr(`Batas ${BATAS_HARIAN} screenshot per hari sudah tercapai. Lanjutkan besok.`, 429);
    await u.sb.from("user_state").upsert({ user_id: u.id, key: "ss-kuota", value: { d: today, n: n + 1 }, updated_at: new Date().toISOString() });

    const hasil = await bacaScreenshot(image, body!.mediaType as Parameters<typeof bacaScreenshot>[1], today);
    return Response.json(hasil, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: e instanceof ConnErr ? e.message : "Screenshot belum bisa dibaca. Coba lagi." }, { status: e instanceof ConnErr ? e.status : 500 });
  }
}
