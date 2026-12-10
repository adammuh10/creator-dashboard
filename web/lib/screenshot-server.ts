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
const AUD = ["gender", "age", "countries", "cities", "newViewersPct", "activeHours"] as const;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["kind", "platform", "video", "audience", "reason"],
  properties: {
    kind: { type: "string", enum: ["video", "followers", "viewers", "other"] },
    platform: { type: "string", enum: ["tiktok", "instagram", "youtube", "facebook", "unknown"] },
    video: {
      type: "object",
      additionalProperties: false,
      required: [...VIDEO],
      properties: Object.fromEntries(VIDEO.map((k) => [k, k === "caption" || k === "postedDate" ? s : n])),
    },
    audience: {
      type: "object",
      additionalProperties: false,
      required: [...AUD],
      properties: { gender: shares, age: shares, countries: shares, cities: shares, newViewersPct: n, activeHours: { type: "array", items: { type: "number" } } },
    },
    reason: { type: "string" },
  },
};



export type Ekstrak = {
  kind: "video" | "followers" | "viewers" | "other";
  platform: "tiktok" | "instagram" | "youtube" | "facebook" | "unknown";
  video: Record<(typeof VIDEO)[number], number | string | null>;
  audience: { gender: { label: string; pct: number }[]; age: { label: string; pct: number }[]; countries: { label: string; pct: number }[]; cities: { label: string; pct: number }[]; newViewersPct: number | null; activeHours: number[] };
  reason: string;
};

const MEDIA = ["image/jpeg", "image/png", "image/webp"] as const;
type Media = (typeof MEDIA)[number];
export const isMedia = (m: unknown): m is Media => MEDIA.includes(m as Media);

export async function bacaScreenshot(data: string, mediaType: Media, today: string): Promise<Ekstrak> {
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
    return JSON.parse(text) as Ekstrak;
  } catch {
    throw new ConnErr("Screenshot belum bisa dibaca. Coba lagi.", 502);
  }
}
