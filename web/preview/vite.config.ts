// Pratinjau satu file: aplikasi yang sama, dibungkus jadi satu index.html
// (dipakai untuk halaman pratinjau tanpa server).
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const web = path.resolve(__dirname, "..");

export default defineConfig({
  root: __dirname,
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: [
      { find: "next/link", replacement: path.join(__dirname, "shims/link.tsx") },
      { find: "next/navigation", replacement: path.join(__dirname, "shims/navigation.ts") },
      { find: /^@\//, replacement: `${web}/` },
    ],
  },
  build: { minify: process.env.NOMIN ? false : "esbuild", outDir: path.join(__dirname, "dist"), emptyOutDir: true, chunkSizeWarningLimit: 4000 },
  define: {
    "process.env.NEXT_PUBLIC_SUPABASE_URL": "\"\"",
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": "\"\"",
    "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": "\"\"",
    "process.env.NEXT_PUBLIC_SITE_URL": "\"\"",
    "process.env.NEXT_PUBLIC_AUTH_GOOGLE": "\"\"",
    "process.env.NEXT_PUBLIC_CONTACT_EMAIL": "\"\"",
    "process.env.NEXT_PUBLIC_PRIVACY_EMAIL": "\"\"",
  },
  logLevel: "warn",
});
