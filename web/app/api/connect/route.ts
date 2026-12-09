import { PROVS, bearer, connKey, enabled, userFrom, type ConnValue } from "@/lib/connect-server";

/** Platform mana yang bisa dihubungkan, dan akun mana yang sudah terhubung. */
export async function GET(req: Request) {
  const on = Object.fromEntries(PROVS.map((p) => [p, enabled(p)]));
  const u = await userFrom(bearer(req));
  const connections: Record<string, Omit<ConnValue, "secret">> = {};
  if (u) {
    const { data } = await u.sb.from("user_state").select("key,value").in("key", PROVS.map(connKey));
    for (const r of data ?? []) {
      const v = r.value as ConnValue;
      connections[String(r.key).slice(5)] = { username: v.username, avatar: v.avatar, connectedAt: v.connectedAt, syncedAt: v.syncedAt };
    }
  }
  return Response.json({ enabled: on, connections }, { headers: { "Cache-Control": "no-store" } });
}
