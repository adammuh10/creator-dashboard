// Hanya dipakai di server (route handler /api/screenshot).
import Anthropic from "@anthropic-ai/sdk";
import { ConnErr } from "./connect-server";
import { SYSTEM } from "./screenshot-prompt";

/** Aktif kalau kunci Anthropic sudah diisi di environment Vercel. */
export const ssEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY?.trim());

const n = { anyOf: [{ type: "number" }, { type: "null" }] };
const s = { anyOf: [{ type: "string" }, { type: "null" }] };
const shares = {
  type: "array",
  items: { type: "object", properties: { label: { type: "string" }, pct: { type: "number" } }, required: ["label", "pct"], additionalProperties: false },
};
const VIDEO = ["caption", "postedDate", "durationSec", "views", "likes", "comments", "shares", "saves", "reach", "profileVisits", "newFollowers", "avgWatchSec", "completionPct"] as const;
const AUD = ["gender", "age", "countries", "cities", "citiesOf", "newViewersPct", "activeHours", "activeDay", "utcOffset"] as const;

const nn = (keys: readonly string[], strs: string[] = []) => ({
  type: "object",
  additionalProperties: false,
  required: [...keys],
  properties: Object.fromEntries(keys.map((k) => [k, strs.includes(k) ? s : n])),
});
const POST = ["caption", "postedDate", "views", "likes", "comments", "shares", "saves"] as const;
const AKUN = ["followers", "netFollowers", "follows", "unfollows", "views", "viewers", "newViewers", "followerViews", "nonFollowerViews", "interactions", "profileVisits", "linkTaps", "likes", "comments", "shares", "saves", "reposts", "replies"] as const;
const tipe = { type: "array", items: { type: "object", properties: { label: { type: "string" }, value: { type: "number" } }, required: ["label", "value"], additionalProperties: false } };

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["kind", "platform", "uiTexts", "period", "dateTexts", "video", "posts", "account", "audience", "reason"],
  properties: {
    kind: { type: "string", enum: ["video", "posts", "account", "followers", "viewers", "other"] },
    platform: { type: "string", enum: ["tiktok", "instagram", "youtube", "facebook", "unknown"] },
    period: nn(["days", "start", "end"], ["start", "end"]),
    dateTexts: { type: "array", items: { type: "string" } },
    uiTexts: { type: "array", items: { type: "string" } },
    video: nn(VIDEO, ["caption", "postedDate"]),
    posts: { type: "array", items: nn(POST, ["caption", "postedDate"]) },
    account: {
      type: "object",
      additionalProperties: false,
      required: [...AKUN, "viewsByType", "interactionsByType", "trafficSources", "searchQueries", "rounded"],
      properties: { ...Object.fromEntries(AKUN.map((k) => [k, n])), viewsByType: tipe, interactionsByType: tipe, trafficSources: shares, searchQueries: shares, rounded: { type: "array", items: { type: "string" } } },
    },
    audience: {
      type: "object",
      additionalProperties: false,
      required: [...AUD],
      properties: { gender: shares, age: shares, countries: shares, cities: shares, citiesOf: s, newViewersPct: n, activeHours: { type: "array", items: { type: "number" } }, activeDay: s, utcOffset: n },
    },
    reason: { type: "string" },
  },
};

const MEDIA = ["image/jpeg", "image/png", "image/webp"] as const;
type Media = (typeof MEDIA)[number];
export const isMedia = (m: unknown): m is Media => MEDIA.includes(m as Media);

export async function bacaScreenshot(data: string, mediaType: Media, today: string): Promise<unknown> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY!.trim() });
  let res;
  try {
    res = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data } },
            { type: "text", text: `Today is ${today}. Read this screenshot.` },
          ],
        },
      ],
    });
  } catch (e) {
    console.error("screenshot", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    if (e instanceof Anthropic.RateLimitError) throw new ConnErr("Sedang ramai. Coba lagi sebentar lagi.", 429);
    if (e instanceof Anthropic.AuthenticationError) throw new ConnErr("Fitur screenshot belum aktif.", 503);
    if (e instanceof Anthropic.BadRequestError) throw new ConnErr("Gambar ini tidak bisa dibaca. Coba screenshot ulang.", 400);
    throw new ConnErr("Screenshot belum bisa dibaca. Coba lagi.", 502);
  }
  if (res.stop_reason === "refusal") throw new ConnErr("Screenshot ini tidak bisa diproses.", 422);
  const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  try {
    return JSON.parse(text);
  } catch {
    throw new ConnErr("Screenshot belum bisa dibaca. Coba lagi.", 502);
  }
}
