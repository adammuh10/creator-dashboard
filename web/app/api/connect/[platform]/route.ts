import { NextResponse } from "next/server";
import { ConnErr, authUrl, bearer, dropConn, enabled, isProv, loadConn, nonce, revoke, seal, unseal, userFrom, type Secret } from "@/lib/connect-server";

type Ctx = { params: Promise<{ platform: string }> };
const err = (e: unknown) => Response.json({ error: e instanceof ConnErr ? e.message : "Terjadi kesalahan. Coba lagi." }, { status: e instanceof ConnErr ? e.status : 500 });

/** Mulai login: kembalikan URL halaman izin TikTok/Instagram dan simpan state di cookie. */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const { platform } = await params;
    if (!isProv(platform) || !enabled(platform)) throw new ConnErr("Platform ini belum bisa dihubungkan.", 404);
    const jwt = bearer(req);
    const u = await userFrom(jwt);
    if (!u) throw new ConnErr("Masuk dulu ke akun Creator Dashboard.", 401);
    const state = nonce();
    const res = NextResponse.json({ url: authUrl(platform, req, state) });
    res.cookies.set("cd_oauth", seal({ state, platform, jwt, exp: Date.now() + 10 * 60 * 1000 }), {
      httpOnly: true,
      secure: new URL(req.url).protocol === "https:",
      sameSite: "lax",
      path: "/api/connect",
      maxAge: 600,
    });
    return res;
  } catch (e) {
    return err(e);
  }
}

/** Putuskan sambungan: cabut izin (TikTok) dan hapus token yang tersimpan. */
export async function DELETE(req: Request, { params }: Ctx) {
  try {
    const { platform } = await params;
    if (!isProv(platform)) throw new ConnErr("Platform tidak dikenal.", 404);
    const u = await userFrom(bearer(req));
    if (!u) throw new ConnErr("Masuk dulu ke akun Creator Dashboard.", 401);
    const c = await loadConn(u, platform);
    const s = unseal<Secret>(c?.secret);
    if (s) await revoke(platform, s);
    await dropConn(u, platform);
    return Response.json({ ok: true });
  } catch (e) {
    return err(e);
  }
}
