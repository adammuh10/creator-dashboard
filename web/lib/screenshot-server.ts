// Hanya dipakai di server (route handler /api/screenshot).
import Anthropic from "@anthropic-ai/sdk";
import { ConnErr } from "./connect-server";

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

const SYSTEM = `You read screenshots of creator analytics apps (mostly TikTok Studio, sometimes Instagram, YouTube or Facebook insights) for an Indonesian creator dashboard. Classify the screenshot and copy the numbers that are visible. Never guess a number that is not on screen: use null, or an empty array.

kind:
- "video": analytics of ONE post or video (its views, likes, watch time, etc.).
- "followers": the account's Followers / Pengikut tab (gender, age, top territories, follower activity by hour).
- "viewers": the account's Viewers / Penonton tab (new vs returning viewers, viewer gender, age, locations).
- "other": anything else (account overview totals, a feed, a non-analytics screen). Say why in "reason".

Number rules: screens are often in Indonesian. "1,2rb" or "1.2K" = 1200; "3,4jt" or "3.4M" = 3400000; a comma can be the decimal separator ("12,5" = 12.5) and a dot the thousands separator ("12.345" = 12345); decide from context. Durations go to seconds ("1m 5s" or "1 mnt 5 dtk" = 65). Percentages stay 0-100 for completionPct and newViewersPct.

video fields: caption = the first words of the caption or title shown, as written; postedDate = the posted date as YYYY-MM-DD (the user message gives today's date; when the year is missing pick the most recent date not after today); reach = total viewers / penonton unik / accounts reached; saves = favorit / disimpan / simpan; profileVisits = profile views / kunjungan profil; newFollowers = new followers / followers baru from this video; avgWatchSec = average watch time; completionPct = watched full video / ditonton sampai habis; durationSec = video length if shown.

audience fields: shares are 0-100 as shown. gender labels: "Perempuan", "Laki-laki", "Lainnya". age labels like "18-24", "35+". Country and city names in Indonesian when common (Indonesia, Malaysia, Amerika Serikat). activeHours: only when an hourly follower-activity chart is visible, 24 numbers for hours 00 to 23, each bar's height relative to the tallest bar (0-1); otherwise []. For "viewers", newViewersPct = share of new viewers.

platform: from the app's look and labels; "unknown" when unsure.`;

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
