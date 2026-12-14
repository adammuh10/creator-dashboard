import { ConnErr, bearer, fetchData, fresh, igAkun, igHarian, igMediaBagian, igTotalBagian, isProv, loadConn, saveConn, seal, unseal, userFrom, type Secret } from "@/lib/connect-server";
import { POTONG, type Potong } from "@/lib/ig-pure";

type Ctx = { params: Promise<{ platform: string }> };

export const maxDuration = 60;

/**
 * Tarik data terbaru dari akun yang terhubung. Data dikembalikan ke browser untuk digabung ke dashboard.
 * Instagram bisa ditarik per bagian (?bagian=akun|media|total|harian|selesai) supaya tiap panggilan
 * tetap di bawah batas 50 permintaan keluar per proses di Cloudflare paket gratis.
 */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const { platform } = await params;
    if (!isProv(platform)) throw new ConnErr("Platform tidak dikenal.", 404);
    const u = await userFrom(bearer(req));
    if (!u) throw new ConnErr("Masuk dulu ke akun Kreatorku.", 401);
    const c = await loadConn(u, platform);
    const s0 = unseal<Secret>(c?.secret);
    if (!c || !s0) throw new ConnErr("Akun belum terhubung.", 404);
    const q = new URL(req.url).searchParams;
    // zona waktu browser, supaya "30 hari terakhir" berakhir di tanggal yang sama dengan Insight di HP
    const tz = Math.max(-840, Math.min(840, Number(q.get("tz")) || 0));
    const bagian = q.get("bagian");
    const s = bagian === "selesai" ? s0 : await fresh(platform, s0);
    const sealed = s === s0 ? c.secret : seal(s);
    const kirim = (data: unknown) => Response.json(data, { headers: { "Cache-Control": "no-store" } });

    if (platform === "instagram" && bagian) {
      // token yang baru diperpanjang langsung disimpan, supaya bagian lain memakai token yang sama
      if (s !== s0) await saveConn(u, platform, { ...c, secret: sealed });
      if (bagian === "akun") return kirim(await igAkun(s, !c.syncedAt, tz));
      if (bagian === "media") {
        const body = (await req.json().catch(() => ({}))) as { items?: { id: string; product?: string }[] };
        const items = (body.items ?? []).filter((x) => /^\d+$/.test(String(x?.id))).slice(0, 60);
        return kirim(await igMediaBagian(s, items));
      }
      if (bagian === "total") {
        const d = Number(q.get("potong")) as Potong;
        if (!POTONG.includes(d)) throw new ConnErr("Rentang tidak dikenal.");
        return kirim(await igTotalBagian(s, tz, d));
      }
      if (bagian === "harian") {
        const dari = Math.max(0, Math.min(29, Number(q.get("dari")) || 0));
        const n = Math.max(1, Math.min(30 - dari, Number(q.get("n")) || 15));
        return kirim(await igHarian(s, tz, dari, n));
      }
      if (bagian === "selesai") {
        const username = (q.get("username") || "").slice(0, 60);
        await saveConn(u, platform, { ...c, username: username || c.username, syncedAt: new Date().toISOString() });
        return kirim({ ok: true });
      }
      throw new ConnErr("Bagian tidak dikenal.");
    }

    const data = await fetchData(platform, s, !c.syncedAt, tz);
    await saveConn(u, platform, { ...c, username: data.profile.username || c.username, syncedAt: data.at, secret: sealed });
    return kirim(data);
  } catch (e) {
    return Response.json({ error: e instanceof ConnErr ? e.message : "Data tidak bisa diambil. Coba lagi nanti." }, { status: e instanceof ConnErr ? e.status : 500 });
  }
}
