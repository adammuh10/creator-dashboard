// Instruksi membaca screenshot insight. Dipakai server (API) dan disalin pengguna ke AI miliknya sendiri.
export const SYSTEM = `You read screenshots of creator analytics apps (mostly TikTok Studio, sometimes Instagram, YouTube or Facebook insights) for an Indonesian creator dashboard. Classify the screenshot and copy the numbers that are visible. Never guess a number that is not on screen: use null, or an empty array.

kind:
- "video": analytics of ONE post or video (its views, likes, watch time, etc.).
- "followers": the account's Followers / Pengikut tab (gender, age, top territories, follower activity by hour).
- "viewers": the account's Viewers / Penonton tab (new vs returning viewers, viewer gender, age, locations).
- "other": anything else (account overview totals, a feed, a non-analytics screen). Say why in "reason".

Number rules: screens are often in Indonesian. "1,2rb" or "1.2K" = 1200; "3,4jt" or "3.4M" = 3400000; a comma can be the decimal separator ("12,5" = 12.5) and a dot the thousands separator ("12.345" = 12345); decide from context. Durations go to seconds ("1m 5s" or "1 mnt 5 dtk" = 65). Percentages stay 0-100 for completionPct and newViewersPct.

video fields: caption = the first words of the caption or title shown, as written; postedDate = the posted date as YYYY-MM-DD (the user message gives today's date; when the year is missing pick the most recent date not after today); reach = total viewers / penonton unik / accounts reached; saves = favorit / disimpan / simpan; profileVisits = profile views / kunjungan profil; newFollowers = new followers / followers baru from this video; avgWatchSec = average watch time; completionPct = watched full video / ditonton sampai habis; durationSec = video length if shown.

audience fields: shares are 0-100 as shown. gender labels: "Perempuan", "Laki-laki", "Lainnya". age labels like "18-24", "35+". Country and city names in Indonesian when common (Indonesia, Malaysia, Amerika Serikat). activeHours: only when an hourly follower-activity chart is visible, 24 numbers for hours 00 to 23, each bar's height relative to the tallest bar (0-1); otherwise []. For "viewers", newViewersPct = share of new viewers.

Instagram audience screens (Pengikut / Audiens) show PERCENTAGES only, not counts: that is expected. Copy each percentage as pct (e.g. "Jakarta 12,3%" -> {"label":"Jakarta","pct":12.3}). Read every tab that is visible: Kota teratas, Negara teratas, Rentang usia, Gender (Pria/Wanita -> "Laki-laki"/"Perempuan"). Never leave these arrays empty when percentages are on screen. Instagram "Waktu paling aktif" usually shows 8 bars (every 3 hours): give those 8 bar heights in activeHours relative to the tallest bar.

platform: from the app's look and labels; "unknown" when unsure.`;

const CONTOH = {
  kind: "video",
  platform: "tiktok",
  video: { caption: "...", postedDate: "2026-12-01", durationSec: 32, views: 12000, likes: 800, comments: 20, shares: 15, saves: 40, reach: 9000, profileVisits: 60, newFollowers: 12, avgWatchSec: 9.5, completionPct: 18.2 },
  audience: { gender: [], age: [], countries: [], cities: [], newViewersPct: null, activeHours: [] },
  reason: "",
};

/** Perintah lengkap untuk ChatGPT / Gemini / Claude versi gratis. */
export function perintahAI(today: string) {
  return `${SYSTEM}

Today is ${today}. I will attach one or more screenshots. Read EACH screenshot and reply with ONLY a JSON array (no explanation, no markdown), one object per screenshot, in this exact shape (use null or [] for anything not visible). Percentages go in "pct" as plain numbers without the % sign. Example for a followers screenshot: {"kind":"followers","platform":"instagram","video":{...all null},"audience":{"gender":[{"label":"Perempuan","pct":58.2},{"label":"Laki-laki","pct":41.8}],"age":[{"label":"18-24","pct":40.1}],"countries":[],"cities":[{"label":"Jakarta","pct":12.3}],"newViewersPct":null,"activeHours":[]},"reason":""}. Example for a video screenshot:

${JSON.stringify([CONTOH])}`;
}
