import Link from "next/link";
import { Icon } from "../ui/Icon";
import { Logo } from "../ui/Brand";
import { SITE } from "@/lib/site";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-page/95 sm:bg-page/90 sm:backdrop-blur">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" aria-label="Beranda" className="shrink-0">
          <span className="sm:hidden"><Logo compact /></span>
          <span className="hidden sm:block"><Logo /></span>
        </Link>
        <nav className="hidden items-center gap-6 text-[14px] md:flex" aria-label="Menu situs">
          <a href="/#fitur" className="hover:text-link">Fitur</a>
          <a href="/#cara" className="hover:text-link">Cara kerja</a>
          <a href="/#tanya" className="hover:text-link">Tanya jawab</a>
        </nav>
        <div className="flex items-center gap-2">
          {SITE.beli && <a href={SITE.beli} target="_blank" rel="noopener" className="hidden whitespace-nowrap rounded-xl px-2.5 py-2 text-[14px] font-semibold hover:bg-hl-soft sm:block">Beli akses</a>}
          <Link href="/masuk" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--btn)] px-4 py-2 text-[14px] font-semibold text-[var(--on-btn)]"><Icon name="arrow" className="h-4 w-4 shrink-0" />Masuk</Link>
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-[1200px] gap-6 px-4 py-10 text-[13.5px] sm:grid-cols-3 sm:px-6">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-on-page-2">{SITE.description}</p>
        </div>
        <ul className="space-y-1.5">
          <li><Link href="/privasi" className="hover:text-link">Kebijakan Privasi</Link></li>
          <li><Link href="/syarat" className="hover:text-link">Syarat Layanan</Link></li>
          <li><Link href="/hapus-akun" className="hover:text-link">Hapus akun</Link></li>
        </ul>
        <div className="text-on-page-2">
          <p>Kontak: {SITE.email}</p>
          <p>Soal data pribadi: {SITE.privacyEmail}</p>
          <p className="mt-3">© 2026 {SITE.brand}</p>
        </div>
      </div>
    </footer>
  );
}

export function Prose({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-[760px] px-4 py-10 sm:px-6">
      <p className="mb-2 inline-block rounded-full border border-line px-3 py-1 text-[12px] text-on-page-2">Draf, perlu dicek ahli hukum sebelum rilis</p>
      <h1 className="font-display text-[34px] font-bold leading-tight">{title}</h1>
      <p className="mt-1 text-[13px] text-on-page-2">Terakhir diperbarui {updated}</p>
      <div className="mt-6 space-y-4 text-[16px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-[20px] [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">{children}</div>
    </main>
  );
}
