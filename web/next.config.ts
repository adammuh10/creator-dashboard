import { execSync } from "node:child_process";
import type { NextConfig } from "next";

const security = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

// Penanda versi (commit) untuk tawaran "muat ulang" saat tab lama masih memakai kode lama. Harus sama di server dan browser,
// jadi diambil dari commit, bukan jam build.
function versi() {
  const env = process.env.WORKERS_CI_COMMIT_SHA || process.env.VERCEL_GIT_COMMIT_SHA;
  if (env) return env.slice(0, 12);
  try {
    return execSync("git rev-parse --short=12 HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim() || "dev";
  } catch {
    return "dev";
  }
}

// cacheComponents/partialPrefetching sengaja tidak dipakai: di Cloudflare (OpenNext) keduanya membuat halaman macet.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_VERSI: process.env.NODE_ENV === "production" ? versi() : "dev" },
  async headers() {
    return [
      { source: "/:path*", headers: security },
      // Halaman (bukan API/aset): browser wajib cek versi terbaru tiap dibuka, supaya setelah update tidak memakai
      // halaman lama yang menunjuk file tampilan yang sudah tidak ada (layar polos tanpa gaya).
      { source: "/((?!api/|_next/).*)", headers: [{ key: "Cache-Control", value: "no-cache, must-revalidate" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
