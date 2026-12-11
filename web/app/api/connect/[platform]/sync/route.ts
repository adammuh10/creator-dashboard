import { ConnErr, bearer, fetchData, fresh, isProv, loadConn, saveConn, seal, unseal, userFrom, type Secret } from "@/lib/connect-server";

type Ctx = { params: Promise<{ platform: string }> };

export const maxDuration = 60;

/** Tarik data terbaru dari akun yang terhubung. Data dikembalikan ke browser untuk digabung ke dashboard. */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const { platform } = await params;
    if (!isProv(platform)) throw new ConnErr("Platform tidak dikenal.", 404);
    const u = await userFrom(bearer(req));
    if (!u) throw new ConnErr("Masuk dulu ke akun Creator Dashboard.", 401);
    const c = await loadConn(u, platform);
    const s0 = unseal<Secret>(c?.secret);
    if (!c || !s0) throw new ConnErr("Akun belum terhubung.", 404);
    const s = await fresh(platform, s0);
    // zona waktu browser, supaya "30 hari terakhir" berakhir di tanggal yang sama dengan Insight di HP
    const tz = Math.max(-840, Math.min(840, Number(new URL(req.url).searchParams.get("tz")) || 0));
    const data = await fetchData(platform, s, !c.syncedAt, tz);
    await saveConn(u, platform, { ...c, username: data.profile.username || c.username, syncedAt: data.at, secret: s === s0 ? c.secret : seal(s) });
    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: e instanceof ConnErr ? e.message : "Data tidak bisa diambil. Coba lagi nanti." }, { status: e instanceof ConnErr ? e.status : 500 });
  }
}
