"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AuthProvider, resetDemo, useAuth } from "@/lib/auth";
import { rapikanGambar } from "@/lib/gambar";
import { DataProvider, useData } from "@/lib/data-context";
import { useLocal } from "@/lib/store";
import { PrefsProvider } from "@/lib/prefs";
import { Cat } from "../ui/Brand";
import { Logo } from "../ui/Brand";
import { Icon } from "../ui/Icon";
import { NAV, navAktif } from "./nav";
import { BahasaProvider, useT } from "@/lib/i18n";
import { TurProvider } from "./Tur";
import { useRilisBaru } from "@/lib/rilis";
import { ThemeButton, ThemePicker } from "./ThemePicker";
import { AutoSync } from "../views/HubungkanAkun";
import { PROFILE } from "@/lib/demo";
import { usePerangkat } from "@/lib/perangkat";
import { PengingatImpor } from "./PengingatImpor";
import { UangProvider } from "./UangProvider";
import { FotoProfil, useFoto } from "../ui/FotoProfil";

const MOBILE_TABS = [
  { href: "/ringkasan", label: "Ringkasan", icon: "home" },
  { href: "/postingan", label: "Postingan", icon: "grid" },
  { href: "/saran", label: "Saran", icon: "spark", center: true },
  { href: "/audiens", label: "Audiens", icon: "users" },
];

function Sidebar({ path, onTheme }: { path: string; onTheme: () => void }) {
  const { session, demo, signOut } = useAuth();
  const [foto] = useFoto();
  const [profil] = useLocal("profil", { nama: demo ? PROFILE.name : "", email: "" });
  const nama = profil.nama || (session?.user.user_metadata?.nama as string | undefined) || session?.user.email?.split("@")[0] || "Kreator";
  const baru = useRilisBaru();
  const t = useT();
  return (
    <aside className="sisi sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-side px-3 py-5 text-on-side lg:flex">
      <Link href="/ringkasan" className="mb-6 px-2">
        <Logo />
      </Link>
      <nav className="flex-1 space-y-5 overflow-y-auto" aria-label={t("Menu utama")}>
        {NAV.map((g) => (
          <div key={g.group}>
            <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wide opacity-60">{t(g.group)}</p>
            <ul className="space-y-0.5">
              {g.items.map((it) => {
                const on = navAktif(path, it.href);
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      data-nav={it.href}
                      aria-current={on ? "page" : undefined}
                      className={`relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] transition-colors ${on ? "font-semibold" : "opacity-80 hover:opacity-100"}`}
                    >
                      {on && <motion.span layoutId="side-on" className="absolute inset-0 rounded-xl bg-side-on" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                      <span className="relative"><Icon name={it.icon} /></span>
                      <span className="relative flex-1">{t(it.label)}</span>
                      {!it.ready && <span className="relative rounded-md bg-side-on px-1.5 py-0.5 text-[10px] font-semibold">{t("segera")}</span>}
                      {it.href === "/pengaturan" && baru && <span className="relative rounded-md bg-side-on px-1.5 py-0.5 text-[10px] font-semibold">{t("baru")}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-4 flex items-center gap-2 rounded-2xl border border-line bg-card p-2.5">
        {foto ? <FotoProfil foto={foto} nama={nama} className="h-9 w-9" /> : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-[13px] font-bold text-on-accent">{nama.charAt(0).toUpperCase()}</span>}
        <div className="min-w-0 flex-1">
          <p className="[overflow-wrap:anywhere] text-[13px] font-semibold">{nama}</p>
          <p className="[overflow-wrap:anywhere] text-[11px] text-ink-2">{demo ? t("Akun demo") : session?.user.email}</p>
          <button onClick={signOut} className="text-[11px] font-semibold text-link">{t("Keluar")}</button>
        </div>
        <ThemeButton onClick={onTheme} />
      </div>
    </aside>
  );
}

function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    ref.current?.focus();
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center">
          <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl border-t border-line bg-card p-5 pb-8 outline-none lg:w-[440px] lg:rounded-3xl lg:border lg:pb-6 lg:shadow-2xl"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line lg:hidden" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[16px] font-bold">{title}</h2>
              <button onClick={onClose} aria-label="Tutup" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-line/50">
                <Icon name="x" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function MobileNav({ path, onMenu }: { path: string; onMenu: () => void }) {
  const baru = useRilisBaru();
  const tr = useT();
  return (
    <nav aria-label={tr("Menu bawah")} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="grid grid-cols-5 items-end">
        {MOBILE_TABS.map((t) => {
          const on = path.startsWith(t.href);
          return (
            <li key={t.href} className="flex justify-center">
              <Link href={t.href} data-nav={t.href} aria-current={on ? "page" : undefined} className={`flex flex-col items-center gap-0.5 py-2 text-[10.5px] ${on ? "font-semibold text-link" : "text-ink-2"}`}>
                {t.center ? (
                  <span className={`-mt-5 grid h-12 w-12 place-items-center rounded-full shadow-lg ${on ? "bg-accent text-on-accent" : "bg-hero text-on-hero"}`}>
                    <Icon name={t.icon} className="h-5 w-5" />
                  </span>
                ) : (
                  <Icon name={t.icon} className="h-5 w-5" />
                )}
                {tr(t.label)}
              </Link>
            </li>
          );
        })}
        <li className="flex justify-center">
          <button onClick={onMenu} className="relative flex flex-col items-center gap-0.5 py-2 text-[10.5px] text-ink-2">
            {baru && <span className="absolute right-0 top-1.5 h-2 w-2 rounded-full bg-accent" aria-label="Ada yang baru" />}
            <Icon name="menu" className="h-5 w-5" />
            {tr("Menu")}
          </button>
        </li>
      </ul>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <Gate>
        <DataProvider>
          <Shell>{children}</Shell>
        </DataProvider>
      </Gate>
    </AuthProvider>
  );
}

/** Kalau Supabase aktif dan belum login, arahkan ke /masuk. */
function Gate({ children }: { children: ReactNode }) {
  const { ready, session, demo } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!demo && ready && !session) router.replace("/masuk");
  }, [demo, ready, session, router]);
  if (!demo && (!ready || !session))
    return (
      <div className="grid min-h-dvh place-items-center bg-page text-on-page">
        <Cat alive className="h-14 w-16" />
      </div>
    );
  return <>{children}</>;
}

function Shell({ children }: { children: ReactNode }) {
  const { demo, session } = useAuth();
  const { ready } = useData();
  const path = usePathname() ?? "";
  const [themeOpen, setThemeOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    setMenuOpen(false);
  }, [path]);
  usePerangkat(session, demo);
  // pindahkan gambar lama ke Storage dan buang file yang tak terpakai, setelah halaman tenang
  const uidSaya = session?.user.id;
  useEffect(() => {
    if (!uidSaya) return;
    const t = setTimeout(() => rapikanGambar(uidSaya), 5000);
    return () => clearTimeout(t);
  }, [uidSaya]);

  return (
    <PrefsProvider>
      <UangProvider>
      <BahasaProvider>
      <TurProvider>
      <AutoSync />
      <div className="flex min-h-dvh">
        <Sidebar path={path} onTheme={() => setThemeOpen(true)} />
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-page/90 px-4 py-2.5 backdrop-blur lg:hidden">
            <Link href="/ringkasan">
              <Logo compact />
            </Link>
            <ThemeButton onClick={() => setThemeOpen(true)} />
          </header>
          <main className="latar-atas mx-auto w-full max-w-[1240px] px-4 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-12 lg:pt-7">
            <PengingatImpor />
            {demo && (
              <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-line bg-card px-3 py-2 text-[12.5px] text-ink">
                <p className="min-w-[200px] flex-1"><b>Akun demo.</b> Semua angka adalah data contoh, isiannya boleh diubah-ubah.</p>
                <button
                  className="rounded-lg px-2 py-1 font-semibold text-link hover:bg-accent-soft"
                  onClick={async () => {
                    if (!confirm("Kembalikan semua isian akun demo ke data contoh awal?")) return;
                    await resetDemo(session);
                    window.location.reload();
                  }}
                >
                  Reset data contoh
                </button>
              </div>
            )}
            {ready ? children : (
              <div className="grid min-h-[50vh] place-items-center">
                <Cat alive className="h-12 w-14 text-on-page" />
              </div>
            )}
          </main>
        </div>
      </div>
      <MobileNav path={path} onMenu={() => setMenuOpen(true)} />
      <LembarMenu path={path} themeOpen={themeOpen} menuOpen={menuOpen} onTheme={setThemeOpen} onMenu={setMenuOpen} />
      </TurProvider>
      </BahasaProvider>
      </UangProvider>
    </PrefsProvider>
  );
}

function LembarMenu({ path, themeOpen, menuOpen, onTheme, onMenu }: { path: string; themeOpen: boolean; menuOpen: boolean; onTheme: (b: boolean) => void; onMenu: (b: boolean) => void }) {
  const t = useT();
  const baru = useRilisBaru();
  return (
    <>
      <Sheet open={themeOpen} onClose={() => onTheme(false)} title={t("Tampilan")}>
        <ThemePicker />
      </Sheet>
      <Sheet open={menuOpen} onClose={() => onMenu(false)} title={t("Menu")}>
        <div className="space-y-4">
          {NAV.map((g) => (
            <div key={g.group}>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-2">{t(g.group)}</p>
              <ul className="grid grid-cols-2 gap-2">
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link href={it.href} className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[13px] ${navAktif(path, it.href) ? "border-accent bg-accent-soft font-semibold text-link" : "border-line"}`}>
                      <Icon name={it.icon} />
                      <span className="flex-1">{t(it.label)}</span>
                      {!it.ready && <span className="text-[10px] text-ink-2">{t("segera")}</span>}
                      {it.href === "/pengaturan" && baru && <span className="h-2 w-2 rounded-full bg-accent" aria-label={t("baru")} />}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="border-t border-line pt-4">
            <ThemePicker />
          </div>
        </div>
      </Sheet>
    </>
  );
}
