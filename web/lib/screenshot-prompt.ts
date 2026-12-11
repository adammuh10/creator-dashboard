// Instruksi membaca screenshot insight. Dipakai server (API) dan disalin pengguna ke AI miliknya sendiri.
export const SYSTEM = `You read screenshots of creator analytics apps (TikTok Studio, Instagram professional dashboard / insights, YouTube or Facebook) for an Indonesian creator dashboard. Classify the screenshot and copy the numbers that are visible. Never guess a number that is not on screen: use null, or an empty array.

kind:
- "video": analytics of ONE post or video (its views, likes, watch time, etc.).
- "posts": a LIST of posts with their numbers (e.g. Instagram "Content" tab, TikTok content list). Put each row in "posts".
- "account": account totals for a date range (Home / Overview / Performance tabs: views, viewers/accounts reached, follower vs non-follower views, interactions, profile visits, link taps).
- "followers": the account's Followers / Pengikut / Audience tab (follower count, follows/unfollows, gender, age, top locations, follower active times).
- "viewers": the account's Viewers / Penonton tab (new vs returning viewers, viewer gender, age, locations).
- "other": anything else (a feed, a non-analytics screen). Say why in "reason".
A followers/audience screen often also shows account totals (Followers, Net followers, Follows, Unfollows): fill those in "account" too.

period (VERY IMPORTANT, numbers from different ranges must never be mixed): the date range the numbers on this screen cover. Read the range selector ("30 days", "60 days", "Last 7 days", "28 hari terakhir") into days, and any printed dates into start/end as YYYY-MM-DD. Hints: "vs. Nov 9" means the PREVIOUS period ended Nov 9, so this one starts the day after (Nov 10); chart axis labels show the first and last day. If only the number of days is visible, set start and end to null. The user message gives today's date: a date without a year is the most recent such date not after today; never pick a date in the future. For a single post or a list of posts, period is the range selector of that list if shown, else all null. Use ONLY what is visible on this screenshot, never a range seen on another screenshot.

dateTexts (VERY IMPORTANT, the app checks the period with these): copy EVERY date-related text visible on this screenshot exactly as written, one string each, without translating, completing or correcting it: the range selector ("Last 60 days", "30 hari"), any printed range ("Oct 11 - Dec 9"), comparison texts ("-1.6% vs. Oct 10"), and every chart axis label ("Oct 11", "Nov 9", "Dec 8"). Use [] when there is none. Do not copy post dates from a list of posts here.

Number rules: screens are often in Indonesian. "1,2rb" or "1.2K" = 1200; "3,4jt" or "3.4M" = 3400000; a comma can be the decimal separator ("12,5" = 12.5) and a dot or comma the thousands separator ("12.345" or "12,345" = 12345); decide from context. Durations go to seconds ("1m 5s" or "1 mnt 5 dtk" = 65). Percentages stay 0-100 for completionPct and newViewersPct. Plain numbers only in JSON, never strings.

video and posts fields: caption = the first words of the caption or title shown, as written; postedDate = YYYY-MM-DD ("17/11" = 17 November; pick the year by the rule above); reach = total viewers / penonton unik / accounts reached; saves = favorit / disimpan / simpan; shares = shares / sends / dibagikan (the paper-plane icon on Instagram); profileVisits = profile views / kunjungan profil; newFollowers = new followers / follows from this post; avgWatchSec = average watch time; completionPct = watched full video / ditonton sampai habis; durationSec = video length if shown.

account fields (totals for the period; null when not visible): followers = total followers now; netFollowers = net change (can be negative); follows; unfollows (as a positive number); views; viewers = viewers / accounts reached / penonton unik / total penonton; newViewers = the COUNT of new viewers / penonton baru (TikTok Penonton tab, e.g. "6,3 rb"); followerViews and nonFollowerViews = views from followers / non-followers; interactions = total interactions; profileVisits; linkTaps = bio link taps / external link taps; likes, comments, shares (sends / dibagikan), saves (disimpan / favorit) = account totals for the period when the screen lists them (e.g. the Interactions page or TikTok Overview). reposts and replies = Instagram "Interactions by type" Reposts / Replies (story replies). viewsByType and interactionsByType: [{"label":"Reels","value":4400}] from "Views/Interactions by content type". trafficSources = TikTok "Sumber lalu lintas" / "Traffic source" shares as shown, e.g. [{"label":"Cari","pct":90.9},{"label":"Profil pribadi","pct":8.5}]; searchQueries = TikTok "Kueri pencarian" / "Search queries" with their shares (pct) as shown; [] when not visible. rounded = names of the account fields above whose number was shown SHORTENED on screen (with rb, K, jt or M, e.g. "11,2 rb" or "4,4K"); [] when every number was written in full (e.g. "16,115").

audience fields: shares are 0-100 as shown. gender labels: "Perempuan", "Laki-laki", "Lainnya" (Women/Wanita -> "Perempuan", Men/Pria -> "Laki-laki"). age labels like "18-24", "65+". Country and city names in Indonesian when common (Indonesia, Malaysia, Jepang, Arab Saudi, Amerika Serikat). Audience screens (both TikTok and Instagram) often show PERCENTAGES only, not counts: copy each one as pct (e.g. "Jakarta 7,6%" -> {"label":"Jakarta","pct":7.6}); never leave these arrays empty when percentages are on screen. For "viewers", newViewersPct = share of new viewers.
citiesOf: TikTok lists cities for ONE selected country (often in a sheet or pop-up titled with that country, e.g. "Indonesia", "Spanyol"); copy that country name exactly as shown. null when the city list is for all viewers (e.g. Instagram "Top cities").
activeHours: only when a follower activity chart is visible: the bar heights in order, relative to the tallest bar (0-1). Instagram shows 8 bars (12a, 3a, 6a ... 9p = every 3 hours): give those 8; TikTok shows 24. activeDay = the selected day tab if the chart is for one day ("mon","tue","wed","thu","fri","sat","sun"), else null. utcOffset = the time zone printed near the chart as a number ("GMT+8" -> 8), else null.

uiTexts (VERY IMPORTANT, the app decides the platform with these): copy the page title, EVERY tab label and the section headings visible on this screenshot exactly as written, one string each, without translating (e.g. "Analisis", "Ikhtisar", "Konten", "Penonton", "Pengikut", "LIVE", "Wawasan penonton", "Waktu paling aktif"). No numbers, no captions, no dates. Also copy them when a sheet or pop-up covers part of the screen.

platform: decide from the labels, never from the colors or from percentages (TikTok also shows percentages).
- TikTok Studio analytics: title "Analisis"/"Analytics" with the tab bar "Ikhtisar · Konten · Penonton · Pengikut · LIVE" (English "Overview · Content · Viewers · Followers · LIVE"); sections like "Wawasan penonton", "Penonton baru", "Penonton yang kembali", "Kreator yang juga ditonton oleh penonton Anda", "Favorit", "Untuk Anda".
- Instagram insights: "Dasbor profesional", "Akun yang dijangkau", "Akun yang berinteraksi", "Pengikut dan bukan pengikut", "Berdasarkan jenis konten", "Reels", "Ketukan tautan eksternal".
- "unknown" when none of these are visible.`;

const NUL = { caption: null, postedDate: null, durationSec: null, views: null, likes: null, comments: null, shares: null, saves: null, reach: null, profileVisits: null, newFollowers: null, avgWatchSec: null, completionPct: null };
const AKUN_NUL = { followers: null, netFollowers: null, follows: null, unfollows: null, views: null, viewers: null, newViewers: null, followerViews: null, nonFollowerViews: null, interactions: null, profileVisits: null, linkTaps: null, likes: null, comments: null, shares: null, saves: null, reposts: null, replies: null, viewsByType: [], interactionsByType: [], trafficSources: [], searchQueries: [], rounded: [] };
const AUD_NUL = { gender: [], age: [], countries: [], cities: [], citiesOf: null, newViewersPct: null, activeHours: [], activeDay: null, utcOffset: null };
const CONTOH = [
  {
    n: 1, kind: "followers", platform: "instagram", uiTexts: ["Pengikut", "Pengikut dan bukan pengikut", "Kota teratas"], period: { days: 30, start: "2026-11-10", end: "2026-12-09" }, dateTexts: ["Last 30 days", "Nov 10 - Dec 9"], video: NUL, posts: [],
    account: { ...AKUN_NUL, followers: 35650, netFollowers: -292, follows: 251, unfollows: 543 },
    audience: { ...AUD_NUL, gender: [{ label: "Perempuan", pct: 55.1 }, { label: "Laki-laki", pct: 44.9 }], age: [{ label: "18-24", pct: 28.9 }], cities: [{ label: "Jakarta", pct: 7.6 }], activeHours: [0.47, 0.24, 0.6, 0.82, 0.88, 0.9, 1, 0.9], activeDay: "sun", utcOffset: 8 },
    reason: "",
  },
  {
    n: 2, kind: "posts", platform: "instagram", uiTexts: ["Konten", "Reels"], period: { days: 180, start: null, end: null }, dateTexts: ["Last 180 days"], video: NUL,
    posts: [{ caption: "Setelah resign, pemasu", postedDate: "2026-11-17", views: 4100, likes: 83, comments: 4, shares: 5, saves: null }],
    account: AKUN_NUL, audience: AUD_NUL, reason: "",
  },
  {
    n: 3, kind: "viewers", platform: "tiktok", uiTexts: ["Analisis", "Ikhtisar", "Konten", "Penonton", "Pengikut", "LIVE", "Wawasan penonton"], period: { days: 7, start: null, end: null }, dateTexts: ["7 hari"], video: NUL, posts: [],
    account: AKUN_NUL, audience: { ...AUD_NUL, countries: [{ label: "Indonesia", pct: 96.2 }], cities: [{ label: "Bengkulu", pct: 21.6 }], citiesOf: "Indonesia" }, reason: "",
  },
];

/** Perintah lengkap untuk ChatGPT / Gemini / Claude versi gratis. */
export function perintahAI(today: string) {
  return `${SYSTEM}

Today is ${today}. I will attach one or more screenshots. Read EACH screenshot on its own and reply with ONLY a JSON array (no explanation, no markdown), one object per screenshot in the order attached, every object with all of these keys: n (1 for the first screenshot, 2 for the second, ...), kind, platform, uiTexts, period, dateTexts, video, posts, account, audience, reason. Use null or [] for anything not visible. Example of the shape (the numbers are only an example):

${JSON.stringify(CONTOH)}`;
}
