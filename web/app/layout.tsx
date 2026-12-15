import { HematGerak } from "@/components/shell/HematGerak";
import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { SITE } from "@/lib/site";
import { LaporGalat } from "@/components/shell/LaporGalat";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["SOFT", "WONK", "opsz"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} · ${SITE.brand}`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  openGraph: { title: `${SITE.name} · ${SITE.brand}`, description: SITE.description, url: SITE.url, siteName: SITE.name, locale: "id_ID", type: "website" },
  twitter: { card: "summary", title: SITE.name, description: SITE.description },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf6ed" },
    { media: "(prefers-color-scheme: dark)", color: "#faf6ed" },
  ],
};

// Pasang tema sebelum halaman tampil, supaya tidak berkedip.
const themeScript = `(function(){try{var d=document.documentElement;var t=null;try{t=localStorage.getItem("cd-palette")}catch(e){}if(["persik","gamagerplis","mawar","neon","navy"].indexOf(t)<0)t="gamagerplis";d.setAttribute("data-palette",t);var g=null;try{g=localStorage.getItem("cd-style")}catch(e){}if(["ceria","minimalis","kaca"].indexOf(g)<0)g="ceria";d.setAttribute("data-style",g);var m=null;try{m=localStorage.getItem("cd-mode")}catch(e){}var app=/^\\/(ringkasan|saran|postingan|audiens|tugas|ide|cuan|laporan|impor|pengaturan|akun|rilis)(\\/|$)/.test(location.pathname);if(app&&(m==="gelap"||(m==="sistem"&&window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)))d.setAttribute("data-mode","gelap")}catch(e){}})()`;

// Alamat lama (*.workers.dev) dan www dipindah ke domain utama, kalau NEXT_PUBLIC_SITE_URL sudah domain sendiri
// dan domain utama benar-benar bisa dijangkau (kalau DNS belum siap, pengguna tetap di alamat lama).
/** Kalau browser memakai halaman versi lama setelah rilis baru, file skripnya sudah tidak ada: muat ulang sekali. */
/** HP layar sentuh: pakai mode animasi hemat (lihat HematGerak dan [data-hemat] di globals.css). */
const hematScript = `try{if(matchMedia("(pointer: coarse)").matches&&localStorage.getItem("cd-animasi")!=="penuh")document.documentElement.setAttribute("data-hemat","")}catch(e){}`;

const segarScript = `addEventListener("error",function(e){var t=e.target;if(t&&t.tagName==="SCRIPT"&&/\\/_next\\/static\\//.test(t.src||"")){try{if(sessionStorage.getItem("cd-segar"))return;sessionStorage.setItem("cd-segar","1")}catch(_){}location.reload()}},true);addEventListener("load",function(){setTimeout(function(){try{sessionStorage.removeItem("cd-segar")}catch(_){}},10000)})`;

// Alamat utama. Alamat lain (workers.dev, www, salinan Vercel) dipindah ke sini, karena login TikTok/Instagram
// hanya terdaftar di alamat utama dan data login tersimpan per alamat. Pindah hanya kalau alamat utama bisa dihubungi.
const UTAMA = "kreatorku.my.id";
const utama = (() => { try { const h = new URL(SITE.url).host; return /localhost|workers\.dev|vercel\.app/.test(h) ? UTAMA : h; } catch { return UTAMA; } })();
const pindahScript = `(function(){var h=location.host,u=${JSON.stringify(utama)};if(h!==u&&(/\\.workers\\.dev$/.test(h)||/\\.vercel\\.app$/.test(h)||h==="www."+u))fetch("https://"+u+"/api/versi",{mode:"no-cors",cache:"no-store"}).then(function(){location.replace("https://"+u+location.pathname+location.search+location.hash)},function(){})})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-palette="gamagerplis" data-style="ceria" className={`${inter.variable} ${fraunces.variable} h-full`} suppressHydrationWarning>
      <head>
        {pindahScript && <script dangerouslySetInnerHTML={{ __html: pindahScript }} />}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: hematScript }} />
        <script dangerouslySetInnerHTML={{ __html: segarScript }} />
      </head>
      <body className="min-h-full">
        <LaporGalat />
        {/* Gradasi untuk ilustrasi gaya Kaca (dipakai lewat CSS fill: url(#kaca-*)). */}
        <svg aria-hidden width="0" height="0" focusable="false" style={{ position: "absolute" }}>
          <defs>
          <linearGradient id="kaca-a" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--il-a) 45%, #fff)", stopOpacity: 1 }} />
            <stop offset="1" style={{ stopColor: "var(--il-a)", stopOpacity: 1 }} />
          </linearGradient>
          <linearGradient id="kaca-b" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--il-b) 45%, #fff)", stopOpacity: 1 }} />
            <stop offset="1" style={{ stopColor: "var(--il-b)", stopOpacity: 1 }} />
          </linearGradient>
          <linearGradient id="kaca-c" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--il-c) 60%, #fff)", stopOpacity: 1 }} />
            <stop offset="1" style={{ stopColor: "var(--il-c)", stopOpacity: 1 }} />
          </linearGradient>
          <linearGradient id="kaca-h" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--il-hero) 45%, #fff)", stopOpacity: 1 }} />
            <stop offset="1" style={{ stopColor: "var(--il-hero)", stopOpacity: 1 }} />
          </linearGradient>
          <linearGradient id="kaca-p" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "#fff", stopOpacity: 0.95 }} />
            <stop offset="1" style={{ stopColor: "#fff", stopOpacity: 0.45 }} />
          </linearGradient>
          </defs>
        </svg>
        <HematGerak>{children}</HematGerak>
      </body>
    </html>
  );
}
