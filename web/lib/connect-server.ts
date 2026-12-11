// Hanya dipakai di server (route handler /api/connect/*).
/* eslint-disable @typescript-eslint/no-explicit-any */
// Menyambungkan akun TikTok dan Instagram lewat login resmi (OAuth), menyimpan
// token terenkripsi di tabel user_state milik pengguna, lalu menarik datanya.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type Prov = "tiktok" | "instagram";
export const PROVS: Prov[] = ["tiktok", "instagram"];
export const isProv = (p: string): p is Prov => (PROVS as string[]).includes(p);

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const IG_V = process.env.INSTAGRAM_GRAPH_VERSION || "v24.0";
// Trim spaces, newlines and quotes that sneak in when keys are pasted into the dashboard.
const env = (k: string) => (process.env[k] ?? "").trim().replace(/^["']|["']$/g, "").trim();
/** Aplikasi Meta baru wajib pakai login Terpadu; aktif kalau INSTAGRAM_CONFIG_ID diisi. */
const TERPADU = () => Boolean(env("INSTAGRAM_CONFIG_ID"));

/** Platform aktif kalau kunci aplikasinya sudah diisi di environment. */
export function enabled(p: Prov) {
  if (!process.env.CONNECT_SECRET || !SB_URL) return false;
  return p === "tiktok"
    ? Boolean(env("TIKTOK_CLIENT_KEY") && env("TIKTOK_CLIENT_SECRET"))
    : Boolean(env("INSTAGRAM_APP_ID") && env("INSTAGRAM_APP_SECRET"));
}

export class ConnErr extends Error {
  constructor(msg: string, public status = 400) {
    super(msg);
  }
}

/* ---------- Enkripsi (AES-256-GCM, kunci dari CONNECT_SECRET) ---------- */
const key = () => createHash("sha256").update(process.env.CONNECT_SECRET ?? "").digest();
export function seal(obj: unknown) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(JSON.stringify(obj), "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64url")).join(".");
}
export function unseal<T>(s: string | undefined | null): T | null {
  if (!s) return null;
  try {
    const [iv, tag, enc] = s.split(".").map((x) => Buffer.from(x, "base64url"));
    const d = createDecipheriv("aes-256-gcm", key(), iv);
    d.setAuthTag(tag);
    return JSON.parse(Buffer.concat([d.update(enc), d.final()]).toString("utf8")) as T;
  } catch {
    return null;
  }
}
export const nonce = () => randomBytes(16).toString("base64url");

/* ---------- Pengguna (Supabase, memakai token login pengguna sendiri) ---------- */
export const bearer = (req: Request) => req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || null;
export async function userFrom(jwt: string | null): Promise<{ id: string; sb: SupabaseClient } | null> {
  if (!jwt || !SB_URL) return null;
  const authc = createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await authc.auth.getUser(jwt);
  // accessToken makes every database request carry the user's JWT, so RLS sees auth.uid().
  const sb = createClient(SB_URL, SB_KEY, { accessToken: async () => jwt });
  if (error || !data.user) return null;
  return { id: data.user.id, sb };
}

/* ---------- Sambungan yang tersimpan (user_state, kunci "conn:<platform>") ---------- */
export interface Secret {
  token: string;
  refresh?: string;
  expiresAt: number;
  refreshExpiresAt?: number;
  accountId: string;
  issuedAt: number;
  /** true = login Terpadu Meta (graph.facebook.com), untuk aplikasi Meta yang dibuat sejak akhir 2026. */
  fb?: boolean;
}
export interface ConnValue {
  username: string;
  avatar?: string;
  connectedAt: string;
  syncedAt?: string;
  secret: string; // terenkripsi
}
export const connKey = (p: Prov) => `conn:${p}`;
export async function loadConn(u: { id: string; sb: SupabaseClient }, p: Prov) {
  const { data } = await u.sb.from("user_state").select("value").eq("key", connKey(p)).maybeSingle();
  return (data?.value as ConnValue | undefined) ?? null;
}
export async function saveConn(u: { id: string; sb: SupabaseClient }, p: Prov, value: ConnValue) {
  const { error } = await u.sb.from("user_state").upsert({ user_id: u.id, key: connKey(p), value, updated_at: new Date().toISOString() });
  if (error) {
    console.error("saveConn", p, error.code, error.message, error.details, error.hint);
    throw new ConnErr(`Sambungan tidak bisa disimpan (kode ${error.code || "?"}). Coba lagi.`, 500);
  }
}
export async function dropConn(u: { id: string; sb: SupabaseClient }, p: Prov) {
  await u.sb.from("user_state").delete().eq("key", connKey(p));
}

/* ---------- URL ---------- */
export const site = (req: Request) => process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || new URL(req.url).origin;
export const redirectUri = (req: Request, p: Prov) => `${site(req)}/api/connect/${p}/callback`;

export function authUrl(p: Prov, req: Request, state: string) {
  if (p === "tiktok") {
    const u = new URL("https://www.tiktok.com/v2/auth/authorize/");
    u.search = new URLSearchParams({
      client_key: env("TIKTOK_CLIENT_KEY"),
      scope: "user.info.basic,user.info.profile,user.info.stats,video.list",
      response_type: "code",
      redirect_uri: redirectUri(req, p),
      state,
    }).toString();
    return u.toString();
  }
  if (TERPADU()) {
    // Login Terpadu: izin diatur di konfigurasi Meta (config_id), bukan lewat scope.
    const f = new URL(`https://www.facebook.com/${IG_V}/dialog/oauth`);
    f.search = new URLSearchParams({
      client_id: env("INSTAGRAM_APP_ID"),
      redirect_uri: redirectUri(req, p),
      response_type: "code",
      config_id: env("INSTAGRAM_CONFIG_ID"),
      override_default_response_type: "true",
      state,
    }).toString();
    return f.toString();
  }
  const u = new URL("https://www.instagram.com/oauth/authorize");
  u.search = new URLSearchParams({
    client_id: env("INSTAGRAM_APP_ID"),
    redirect_uri: redirectUri(req, p),
    response_type: "code",
    scope: "instagram_business_basic,instagram_business_manage_insights",
    state,
  }).toString();
  return u.toString();
}

const json = async (r: Response) => {
  try {
    return (await r.json()) as Record<string, any>;
  } catch {
    return {};
  }
};

/* =====================================================================
 * TikTok: Login Kit + Display API v2
 * ===================================================================== */
const TT = "https://open.tiktokapis.com/v2";
async function ttToken(body: Record<string, string>): Promise<Secret> {
  const r = await fetch(`${TT}/oauth/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "Cache-Control": "no-cache" },
    body: new URLSearchParams({ client_key: env("TIKTOK_CLIENT_KEY"), client_secret: env("TIKTOK_CLIENT_SECRET"), ...body }),
    cache: "no-store",
  });
  const j = await json(r);
  if (!r.ok || !j.access_token) throw new ConnErr(`TikTok menolak login (${j.error_description || j.error || r.status}).`, 401);
  const now = Date.now();
  return {
    token: j.access_token,
    refresh: j.refresh_token,
    expiresAt: now + (Number(j.expires_in) || 86400) * 1000,
    refreshExpiresAt: j.refresh_expires_in ? now + Number(j.refresh_expires_in) * 1000 : undefined,
    accountId: j.open_id,
    issuedAt: now,
  };
}
async function tt(path: string, s: Secret, init?: RequestInit) {
  const r = await fetch(`${TT}${path}`, { ...init, headers: { Authorization: `Bearer ${s.token}`, "Content-Type": "application/json", ...init?.headers }, cache: "no-store" });
  const j = await json(r);
  const code = j.error?.code;
  if (r.status === 401 || code === "access_token_invalid" || code === "scope_not_authorized") throw new ConnErr("Izin TikTok sudah tidak berlaku. Hubungkan ulang akunmu.", 401);
  if (!r.ok || (code && code !== "ok")) throw new ConnErr(`TikTok: ${j.error?.message || r.status}`, 502);
  return j.data ?? {};
}
const TT_USER = "open_id,avatar_url,display_name,username,bio_description,is_verified,profile_deep_link,follower_count,following_count,likes_count,video_count";
const TT_VIDEO = "id,title,video_description,create_time,cover_image_url,share_url,duration,view_count,like_count,comment_count,share_count";

async function ttProfile(s: Secret) {
  const d = await tt(`/user/info/?fields=${TT_USER}`, s);
  const u = d.user ?? {};
  return { username: u.username || u.display_name || "akun TikTok", avatar: u.avatar_url as string | undefined, raw: u };
}

export interface TikTokData {
  platform: "tiktok";
  at: string;
  profile: { username: string; name?: string; bio?: string; avatar?: string; verified?: boolean; link?: string; followers?: number; following?: number; likes?: number; videos?: number };
  videos: { id: string; caption: string; createTime: number; duration?: number; views: number; likes: number; comments: number; shares: number; url?: string; cover?: string }[];
}
async function ttFetch(s: Secret, first: boolean): Promise<TikTokData> {
  const p = await ttProfile(s);
  const videos: TikTokData["videos"] = [];
  let cursor: number | undefined;
  // ambil semua video (20 per halaman) supaya angka video lama ikut diperbarui; berhenti sebelum batas waktu fungsi
  const mulai = Date.now();
  for (let page = 0; page < (first ? 100 : 50) && Date.now() - mulai < 45_000; page++) {
    const d = await tt(`/video/list/?fields=${TT_VIDEO}`, s, { method: "POST", body: JSON.stringify(cursor ? { max_count: 20, cursor } : { max_count: 20 }) });
    for (const v of d.videos ?? [])
      videos.push({
        id: String(v.id),
        caption: v.title || v.video_description || "",
        createTime: Number(v.create_time) || 0,
        duration: v.duration,
        views: Number(v.view_count) || 0,
        likes: Number(v.like_count) || 0,
        comments: Number(v.comment_count) || 0,
        shares: Number(v.share_count) || 0,
        url: v.share_url,
        cover: v.cover_image_url,
      });
    if (!d.has_more || !d.cursor) break;
    cursor = d.cursor;
  }
  return {
    platform: "tiktok",
    at: new Date().toISOString(),
    profile: {
      username: p.username,
      name: p.raw.display_name,
      bio: p.raw.bio_description,
      avatar: p.raw.avatar_url,
      verified: p.raw.is_verified,
      link: p.raw.profile_deep_link,
      followers: p.raw.follower_count,
      following: p.raw.following_count,
      likes: p.raw.likes_count,
      videos: p.raw.video_count,
    },
    videos,
  };
}

/* =====================================================================
 * Instagram: API with Instagram Login (akun Kreator/Bisnis)
 * ===================================================================== */
async function ig(path: string, s: Secret, params: Record<string, string> = {}) {
  const host = s.fb ? "graph.facebook.com" : "graph.instagram.com";
  // "me" di API lama = akun Instagram; di login Terpadu harus pakai ID akun Instagram-nya
  const p = s.fb ? path.replace(/^me(?=\/|$)/, s.accountId) : path;
  const u = new URL(p.startsWith("http") ? p : `https://${host}/${IG_V}/${p}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  if (!path.startsWith("http")) u.searchParams.set("access_token", s.token);
  const r = await fetch(u, { cache: "no-store" });
  const j = await json(r);
  if (j.error) {
    if (j.error.code === 190) throw new ConnErr("Izin Instagram sudah tidak berlaku. Hubungkan ulang akunmu.", 401);
    throw new ConnErr(`Instagram: ${j.error.message ?? r.status}`, 502);
  }
  if (!r.ok) throw new ConnErr(`Instagram: ${r.status}`, 502);
  return j;
}
/** Coba satu permintaan; kalau ditolak (metrik tidak tersedia untuk akun ini), kembalikan null. */
const soft = async <T>(f: () => Promise<T>) => {
  try {
    return await f();
  } catch (e) {
    if (e instanceof ConnErr && e.status === 401) throw e;
    return null;
  }
};
/** Seperti soft, tapi alasan penolakannya dicatat (ditampilkan setelah sinkron, supaya jelas data mana yang tidak dikirim dan kenapa). */
const coba = async <T>(log: string[], label: string, f: () => Promise<T>) => {
  try {
    return await f();
  } catch (e) {
    if (e instanceof ConnErr && e.status === 401) throw e;
    if (log.length < 10 && !log.some((x) => x.startsWith(label + ":"))) log.push(`${label}: ${(e instanceof Error ? e.message : "ditolak").replace(/^Instagram:\s*/, "")}`.slice(0, 220));
    return null;
  }
};

async function fbToken(code: string, req: Request): Promise<Secret> {
  const G = `https://graph.facebook.com/${IG_V}`;
  const u = new URL(`${G}/oauth/access_token`);
  u.search = new URLSearchParams({ client_id: env("INSTAGRAM_APP_ID"), client_secret: env("INSTAGRAM_APP_SECRET"), redirect_uri: redirectUri(req, "instagram"), code }).toString();
  const r = await fetch(u, { cache: "no-store" });
  const j = await json(r);
  if (!j.access_token) throw new ConnErr(`Meta menolak login (${j.error?.message || r.status}).`, 401);
  const token = String(j.access_token);
  // masa berlaku: 0 = tidak kedaluwarsa (token pengguna sistem)
  const d = new URL(`${G}/debug_token`);
  d.search = new URLSearchParams({ input_token: token, access_token: `${env("INSTAGRAM_APP_ID")}|${env("INSTAGRAM_APP_SECRET")}` }).toString();
  const dj = await json(await fetch(d, { cache: "no-store" }));
  const exp = Number(dj.data?.expires_at) || 0;
  const now = Date.now();
  const s: Secret = { token, expiresAt: exp ? exp * 1000 : now + 10 * 365 * 86400 * 1000, accountId: "", issuedAt: now, fb: true };
  // akun Instagram yang dipilih di jendela izin Meta
  const a = await soft(() => ig(`${G}/me/assigned_instagram_accounts?fields=id,username&access_token=${encodeURIComponent(token)}`, s));
  let id = a?.data?.[0]?.id;
  if (!id) {
    const pg = await soft(() => ig(`${G}/me/accounts?fields=instagram_business_account&access_token=${encodeURIComponent(token)}`, s));
    id = (pg?.data ?? []).map((x: any) => x.instagram_business_account?.id).find(Boolean);
  }
  if (!id) throw new ConnErr("Tidak ada akun Instagram yang dipilih. Hubungkan lagi dan centang akun Instagram-mu di jendela izin Meta.");
  s.accountId = String(id);
  return s;
}

async function igToken(code: string, req: Request): Promise<Secret> {
  if (TERPADU()) return fbToken(code, req);
  const r = await fetch("https://api.instagram.com/oauth/access_token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: env("INSTAGRAM_APP_ID"),
      client_secret: env("INSTAGRAM_APP_SECRET"),
      grant_type: "authorization_code",
      redirect_uri: redirectUri(req, "instagram"),
      code,
    }),
    cache: "no-store",
  });
  const j = await json(r);
  const d = (Array.isArray(j.data) ? j.data[0] : j) ?? {};
  if (!d.access_token) throw new ConnErr(`Instagram menolak login (${j.error_message || j.error?.message || r.status}).`, 401);
  // tukar ke token jangka panjang (sekitar 60 hari)
  const u = new URL("https://graph.instagram.com/access_token");
  u.search = new URLSearchParams({ grant_type: "ig_exchange_token", client_secret: env("INSTAGRAM_APP_SECRET"), access_token: d.access_token }).toString();
  const r2 = await fetch(u, { cache: "no-store" });
  const j2 = await json(r2);
  const now = Date.now();
  return {
    token: j2.access_token || d.access_token,
    expiresAt: now + (Number(j2.expires_in) || 3600) * 1000,
    accountId: String(d.user_id ?? ""),
    issuedAt: now,
  };
}
async function igRefresh(s: Secret): Promise<Secret> {
  const u = new URL("https://graph.instagram.com/refresh_access_token");
  u.search = new URLSearchParams({ grant_type: "ig_refresh_token", access_token: s.token }).toString();
  const r = await fetch(u, { cache: "no-store" });
  const j = await json(r);
  if (!j.access_token) return s;
  return { ...s, token: j.access_token, expiresAt: Date.now() + (Number(j.expires_in) || 5184000) * 1000, issuedAt: Date.now() };
}
async function igProfile(s: Secret) {
  const me = await ig("me", s, { fields: s.fb ? "id,username,name,profile_picture_url,followers_count,media_count" : "user_id,username,name,profile_picture_url,followers_count,media_count,account_type" });
  return { username: me.username || me.name || "akun Instagram", avatar: me.profile_picture_url as string | undefined, raw: me };
}

type Num = Record<string, number>;
export interface InstagramData {
  platform: "instagram";
  at: string;
  profile: { username: string; followers?: number; posts?: number };
  media: { id: string; caption: string; permalink: string; timestamp: string; mediaType: string; productType?: string; likes: number; comments: number; cover?: string; m: Num }[];
  series: Record<"reach" | "follower_count", { end: string; value: number }[]>;
  demographics: Partial<Record<"age" | "gender" | "country" | "city", { label: string; value: number }[]>>;
  online: { end: string; hours: Num }[];
  /** total akun untuk rentang persis (sama dengan "7/30 hari terakhir" di Insight), tanggal lokal pengguna */
  totals: { days: number; start: string; end: string; m: Num; follow: Num; viewsFollow: Num; viewsType: Num; interType: Num }[];
  /** views dan interaksi per hari (tanggal lokal pengguna) */
  harian: { date: string; views?: number; interactions?: number }[];
  /** permintaan yang ditolak Instagram beserta alasannya */
  galat: string[];
}

const REELS_METRICS = ["views", "reach", "saved", "shares", "total_interactions", "ig_reels_avg_watch_time"];
const FEED_METRICS = ["views", "reach", "saved", "shares", "total_interactions", "profile_visits", "follows"];
const valueOf = (x: any) => Number(x?.values?.[0]?.value ?? x?.total_value?.value ?? 0) || 0;

async function igMediaInsights(id: string, product: string | undefined, s: Secret): Promise<Num> {
  const list = product === "REELS" ? REELS_METRICS : FEED_METRICS;
  const all = await soft(() => ig(`${id}/insights`, s, { metric: list.join(",") }));
  const out: Num = {};
  if (all) {
    for (const x of all.data ?? []) out[x.name] = valueOf(x);
    return out;
  }
  // sebagian metrik tidak tersedia untuk postingan ini: minta satu per satu
  const each = await Promise.all(list.map((m) => soft(() => ig(`${id}/insights`, s, { metric: m }))));
  each.forEach((j) => j?.data?.forEach((x: any) => (out[x.name] = valueOf(x))));
  return out;
}

async function pool<T, R>(items: T[], n: number, f: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await f(items[k]);
      }
    }),
  );
  return out;
}

/** Tanggal lokal pengguna. tz = getTimezoneOffset() browser (WIB = -420). */
function kalender(tz: number) {
  const DAY = 86400_000;
  const today = new Date(Date.now() - tz * 60_000).toISOString().slice(0, 10);
  const geser = (iso: string, n: number) => new Date(Date.parse(iso + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
  /** tengah malam lokal, detik unix */
  const mid = (iso: string) => Math.floor((Date.parse(iso + "T00:00:00Z") + tz * 60_000) / 1000);
  return { today, geser, mid };
}

const ACC_METRICS = ["views", "reach", "accounts_engaged", "total_interactions", "likes", "comments", "shares", "saves", "replies", "reposts", "profile_views", "profile_links_taps"];
const totalDari = (j: any): Num => {
  const out: Num = {};
  for (const x of j?.data ?? []) if (x?.total_value?.value !== undefined) out[x.name] = Number(x.total_value.value) || 0;
  return out;
};
const pecahDari = (j: any): Num => {
  const out: Num = {};
  for (const r of j?.data?.[0]?.total_value?.breakdowns?.[0]?.results ?? []) out[String(r.dimension_values?.[0] ?? "")] = Number(r.value) || 0;
  return out;
};

/** Total akun antara dua tengah malam (Instagram membatasi rentang maksimal 30 hari). */
async function igTotal(s: Secret, since: number, until: number, log: string[], nama: string) {
  const base = { period: "day", metric_type: "total_value", since: String(since), until: String(until) };
  let m = totalDari(await coba(log, nama, () => ig("me/insights", s, { ...base, metric: ACC_METRICS.join(",") })));
  if (!Object.keys(m).length) {
    // satu metrik tidak tersedia membuat seluruh permintaan ditolak: minta satu per satu
    const each = await Promise.all(ACC_METRICS.map((x) => soft(() => ig("me/insights", s, { ...base, metric: x }))));
    m = Object.assign({}, ...each.map(totalDari));
  }
  const [follow, viewsFollow, viewsType, interType] = await Promise.all([
    coba(log, "follow/unfollow", () => ig("me/insights", s, { ...base, metric: "follows_and_unfollows", breakdown: "follow_type" })),
    soft(() => ig("me/insights", s, { ...base, metric: "views", breakdown: "follow_type" })),
    soft(() => ig("me/insights", s, { ...base, metric: "views", breakdown: "media_product_type" })),
    soft(() => ig("me/insights", s, { ...base, metric: "total_interactions", breakdown: "media_product_type" })),
  ]);
  return { m, follow: pecahDari(follow), viewsFollow: pecahDari(viewsFollow), viewsType: pecahDari(viewsType), interType: pecahDari(interType) };
}

/** Metrik yang boleh dijumlah antar rentang (akun yang dijangkau/berinteraksi itu unik, jadi tidak boleh dijumlah). */
const BISA_DIJUMLAH = ["views", "total_interactions", "likes", "comments", "shares", "saves", "replies", "reposts", "profile_views", "profile_links_taps"];
const isi = (t: { m: Num; follow: Num }) => Object.keys(t.m).length > 0 || Object.keys(t.follow).length > 0;
const jumlah = (xs: Num[], keys?: string[]) => {
  const out: Num = {};
  for (const x of xs) for (const [k, v] of Object.entries(x)) if (!keys || keys.includes(k)) out[k] = (out[k] ?? 0) + v;
  return out;
};

/**
 * Instagram hanya memberi maksimal 30 hari per permintaan. 60 dan 90 hari = beberapa potongan 30 hari yang dijumlah,
 * hanya untuk angka yang memang bisa dijumlah, dan hanya kalau SEMUA potongan ada (kalau tidak, rentang itu dilewati).
 */
async function igTotals(s: Secret, k: ReturnType<typeof kalender>, galat: string[]): Promise<InstagramData["totals"]> {
  const end = k.geser(k.today, -1);
  const potong = (dari: number, sampai: number) => igTotal(s, k.mid(k.geser(k.today, -dari)), k.mid(k.geser(k.today, -sampai)), galat, `total ${dari} hari`);
  const [t7, t14, t30, t60, t90] = await Promise.all([potong(7, 0), potong(14, 0), potong(30, 0), potong(60, 30), potong(90, 60)]);
  const out: InstagramData["totals"] = [];
  for (const [days, t] of [[7, t7], [14, t14], [30, t30]] as const) if (isi(t)) out.push({ days, start: k.geser(k.today, -days), end, ...t });
  const gabung = (days: number, ts: (typeof t7)[]) => {
    if (!ts.every((t) => Object.keys(t.m).length)) return;
    out.push({
      days,
      start: k.geser(k.today, -days),
      end,
      m: jumlah(ts.map((t) => t.m), BISA_DIJUMLAH),
      // follow/unfollow dan pecahan per jenis hanya kalau ada di semua potongan
      follow: ts.every((t) => Object.keys(t.follow).length) ? jumlah(ts.map((t) => t.follow)) : {},
      viewsFollow: ts.every((t) => Object.keys(t.viewsFollow).length) ? jumlah(ts.map((t) => t.viewsFollow)) : {},
      viewsType: ts.every((t) => Object.keys(t.viewsType).length) ? jumlah(ts.map((t) => t.viewsType)) : {},
      interType: ts.every((t) => Object.keys(t.interType).length) ? jumlah(ts.map((t) => t.interType)) : {},
    });
  };
  gabung(60, [t30, t60]);
  gabung(90, [t30, t60, t90]);
  return out;
}

async function igFetch(s: Secret, first: boolean, tz = 0): Promise<InstagramData> {
  const p = await igProfile(s);
  // postingan terbaru (pertama kali: sampai 150, berikutnya: 50)
  const raw: any[] = [];
  let page = await ig("me/media", s, { fields: "id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count,thumbnail_url,media_url", limit: "50" });
  for (let n = 0; ; n++) {
    raw.push(...(page.data ?? []));
    if (n + 1 >= (first ? 3 : 1) || !page.paging?.next) break;
    page = await ig(page.paging.next, s);
  }
  const media = await pool(raw, 6, async (x) => ({
    id: String(x.id),
    caption: x.caption ?? "",
    permalink: x.permalink ?? "",
    timestamp: x.timestamp,
    mediaType: x.media_type,
    productType: x.media_product_type,
    likes: Number(x.like_count) || 0,
    comments: Number(x.comments_count) || 0,
    cover: x.thumbnail_url || (x.media_type === "VIDEO" ? undefined : x.media_url) || undefined,
    m: await igMediaInsights(String(x.id), x.media_product_type, s),
  }));

  // insight akun diminta bersamaan supaya sinkron tetap cepat
  const galat: string[] = [];
  const k = kalender(tz);
  const until = Math.floor(Date.now() / 1000);
  const since = until - 29 * 86400;
  const tgl = Array.from({ length: 30 }, (_, i) => k.geser(k.today, -(i + 1)));
  const [series, demographics, on, totals, harian] = await Promise.all([
    // 30 hari terakhir per hari
    (async () => {
      const out: InstagramData["series"] = { reach: [], follower_count: [] };
      for (const m of ["reach", "follower_count"] as const) {
        const j = await coba(galat, m === "reach" ? "jangkauan per hari" : "followers baru per hari", () => ig("me/insights", s, { metric: m, period: "day", since: String(since), until: String(until) }));
        out[m] = (j?.data?.[0]?.values ?? []).map((v: any) => ({ end: v.end_time, value: Number(v.value) || 0 }));
      }
      return out;
    })(),
    // demografi followers (butuh minimal 100 followers)
    (async () => {
      const out: InstagramData["demographics"] = {};
      for (const b of ["age", "gender", "country", "city"] as const) {
        const base = { metric: "follower_demographics", period: "lifetime", metric_type: "total_value", breakdown: b };
        const j = (await soft(() => ig("me/insights", s, base))) ?? (await coba(galat, "umur/gender/kota", () => ig("me/insights", s, { ...base, timeframe: "this_month" })));
        const res = j?.data?.[0]?.total_value?.breakdowns?.[0]?.results ?? [];
        if (res.length) out[b] = res.map((r: any) => ({ label: String(r.dimension_values?.[0] ?? ""), value: Number(r.value) || 0 }));
      }
      return out;
    })(),
    // jam online followers (sebagian akun hanya menjawab kalau rentangnya disebut)
    (async () =>
      (await soft(() => ig("me/insights", s, { metric: "online_followers", period: "lifetime" }))) ??
      (await coba(galat, "jam aktif followers", () => ig("me/insights", s, { metric: "online_followers", period: "lifetime", since: String(since), until: String(until) }))))(),
    // total akun 7, 14, 30, 60, 90 hari terakhir (sampai kemarin, seperti pilihan di Insight)
    igTotals(s, k, galat),
    // views dan interaksi per hari, 30 hari terakhir
    pool(tgl, 6, async (date) => {
      const m = totalDari(await coba(galat, "views per hari", () => ig("me/insights", s, { metric: "views,total_interactions", period: "day", metric_type: "total_value", since: String(k.mid(date)), until: String(k.mid(k.geser(date, 1))) })));
      return { date, views: m.views, interactions: m.total_interactions };
    }).then((x) => x.filter((h) => h.views !== undefined || h.interactions !== undefined)),
  ]);
  const online = (on?.data?.[0]?.values ?? [])
    .filter((v: any) => v.value && typeof v.value === "object")
    .map((v: any) => ({ end: v.end_time, hours: v.value as Num }));

  return {
    platform: "instagram",
    at: new Date().toISOString(),
    profile: { username: p.username, followers: p.raw.followers_count, posts: p.raw.media_count },
    media,
    series,
    demographics,
    online,
    totals,
    harian,
    galat,
  };
}

/* =====================================================================
 * Antarmuka umum untuk route handler
 * ===================================================================== */
export async function exchange(p: Prov, code: string, req: Request) {
  const s = p === "tiktok" ? await ttToken({ code, grant_type: "authorization_code", redirect_uri: redirectUri(req, p) }) : await igToken(code, req);
  const prof = p === "tiktok" ? await ttProfile(s) : await igProfile(s);
  if (p === "instagram" && !s.accountId) s.accountId = String(prof.raw.user_id ?? prof.raw.id ?? "");
  if (p === "instagram" && prof.raw.account_type && !/BUSINESS|MEDIA_CREATOR|CREATOR/i.test(String(prof.raw.account_type)))
    throw new ConnErr("Akun Instagram ini masih akun pribadi. Ubah ke akun Kreator atau Bisnis di pengaturan Instagram, lalu hubungkan lagi.");
  return { secret: s, username: prof.username, avatar: prof.avatar };
}

/** Perbarui token kalau hampir habis. */
export async function fresh(p: Prov, s: Secret): Promise<Secret> {
  const left = s.expiresAt - Date.now();
  if (p === "tiktok") {
    if (left > 10 * 60 * 1000) return s;
    if (!s.refresh) throw new ConnErr("Izin TikTok sudah habis. Hubungkan ulang akunmu.", 401);
    const n = await ttToken({ grant_type: "refresh_token", refresh_token: s.refresh });
    return { ...n, accountId: n.accountId || s.accountId };
  }
  if (left <= 0) throw new ConnErr("Izin Instagram sudah habis. Hubungkan ulang akunmu.", 401);
  // token Instagram bisa diperpanjang setelah berumur 24 jam; perpanjang kalau sisa < 20 hari
  if (!s.fb && left < 20 * 86400 * 1000 && Date.now() - s.issuedAt > 86400 * 1000) return igRefresh(s);
  return s;
}

export async function fetchData(p: Prov, s: Secret, first: boolean, tz = 0): Promise<TikTokData | InstagramData> {
  return p === "tiktok" ? ttFetch(s, first) : igFetch(s, first, tz);
}

export async function revoke(p: Prov, s: Secret) {
  if (p !== "tiktok") return; // Instagram: pengguna mencabut dari pengaturan Instagram
  await fetch(`${TT}/oauth/revoke/`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_key: env("TIKTOK_CLIENT_KEY"), client_secret: env("TIKTOK_CLIENT_SECRET"), token: s.token }),
    cache: "no-store",
  }).catch(() => {});
}
