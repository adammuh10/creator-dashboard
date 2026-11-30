import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["SOFT", "WONK", "opsz"] });

export const metadata: Metadata = {
  title: { default: "Creator Dashboard · gamagerplis", template: "%s · Creator Dashboard" },
  description: "Performa TikTok, Instagram, dan YouTube, saran mingguan, dan urusan kerja sama di satu tempat.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf6ed" },
    { media: "(prefers-color-scheme: dark)", color: "#212121" },
  ],
};

// Pasang tema sebelum halaman tampil, supaya tidak berkedip.
const themeScript = `(function(){try{var d=document.documentElement;var t=null;try{t=localStorage.getItem("cd-palette")}catch(e){}if(["krem","putih","biru","hitam"].indexOf(t)<0){var h=d.getAttribute("data-theme");t=h==="dark"||(!h&&matchMedia("(prefers-color-scheme: dark)").matches)?"hitam":"krem"}d.setAttribute("data-palette",t)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" data-palette="krem" className={`${inter.variable} ${fraunces.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
