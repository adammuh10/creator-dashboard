import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ConnErr, exchange, isProv, saveConn, seal, site, unseal, userFrom } from "@/lib/connect-server";

type Ctx = { params: Promise<{ platform: string }> };
type State = { state: string; platform: string; jwt: string; exp: number };

/** TikTok/Instagram mengarahkan kembali ke sini setelah pengguna memberi izin. */
export async function GET(req: Request, { params }: Ctx) {
  const { platform } = await params;
  const url = new URL(req.url);
  const back = (q: Record<string, string>) => {
    const res = NextResponse.redirect(`${site(req)}/impor?${new URLSearchParams(q)}`, 303);
    res.cookies.set("cd_oauth", "", { path: "/api/connect", maxAge: 0 });
    return res;
  };
  try {
    if (!isProv(platform)) throw new ConnErr("Platform tidak dikenal.");
    if (url.searchParams.get("error")) throw new ConnErr("Izin tidak diberikan. Coba hubungkan lagi kalau berubah pikiran.");
    const st = unseal<State>((await cookies()).get("cd_oauth")?.value);
    const code = url.searchParams.get("code");
    if (!st || st.platform !== platform || st.state !== url.searchParams.get("state") || st.exp < Date.now() || !code)
      throw new ConnErr("Sesi menghubungkan akun sudah kedaluwarsa. Coba lagi dari halaman Impor.");
    const u = await userFrom(st.jwt);
    if (!u) throw new ConnErr("Sesi login Creator Dashboard habis. Masuk lagi, lalu hubungkan ulang.");
    const r = await exchange(platform, code, req);
    await saveConn(u, platform, { username: r.username, avatar: r.avatar, connectedAt: new Date().toISOString(), secret: seal(r.secret) });
    return back({ hubung: platform });
  } catch (e) {
    return back({ hubung_gagal: isProv(platform) ? platform : "akun", alasan: e instanceof ConnErr ? e.message : "Terjadi kesalahan saat menghubungkan akun." });
  }
}
