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
import { btnCls, btnGhost } from "../ui/Modal";
import { laporGalat } from "@/lib/galat";
import { NAV, navAktif } from "./nav";
import { useAdmin } from "@/lib/admin";
import { BahasaProvider, useT } from "@/lib/i18n";
import { TurProvider } from "./Tur";
import { useRilisBaru } from "@/lib/rilis";
import { ThemeButton, ThemePicker } from "./ThemePicker";
import { AutoSync } from "../views/HubungkanAkun";
import { PROFILE } from "@/lib/demo";
import { usePerangkat } from "@/lib/perangkat";
import { PengingatImpor } from "./PengingatImpor";
import { VersiBaru } from "./VersiBaru";
import { UangProvider } from "./UangProvider";
import { FotoProfil, useFoto } from "../ui/FotoProfil";

/** Daftar menu per kelompok. Dipakai di sidebar desktop dan laci menu di HP. */
function DaftarMenu({ path, laci = false }: { path: string; laci?: boolean }) {
  const baru = useRilisBaru();
  const t = useT();
  const admin = useAdmin();
  const menu = admin ? [...NAV, { group: "Pemilik", items: [{ href: "/admin", label: "Admin", icon: "shield", ready: true }] }] : NAV;
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto" aria-label={t("Menu utama")}>
      {menu.map((g) => (
        <div key={g.group}>
          <p className={`mb-1 px-2 font-semibold uppercase tracking-wide opacity-60 ${laci ? "text-[12px]" : "text-[11px]"}`}>{t(g.group)}</p>
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const on = navAktif(path, it.href);
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    data-nav={it.href}
                    aria-current={on ? "page" : undefined}
                    className={`relative flex items-center gap-3 rounded-xl transition-colors ${laci ? "px-3 py-3 text-[15px]" : "px-2.5 py-2 text-[13.5px]"} ${on ? "font-semibold" : "opacity-80 hover:opacity-100"}`}
                  >
                    {on && (laci ? <span className="absolute inset-0 rounded-xl bg-side-on" /> : <motion.span layoutId="side-on" className="absolute inset-0 rounded-xl bg-side-on" transition={{ type: "spring", stiffness: 500, damping: 40 }} />)}
                    {on && laci && <span className="absolute inset-y-2 left-0 w-1 rounded-full bg-[var(--c1)]" aria-hidden />}
                    <span className="relative"><Icon name={it.icon} /></span>
                    <span className="relative flex-1">{t(it.label)}</span>
                    {!it.ready && <span className="relative rounded-md bg-side-on px-1.5 py-0.5 text-[12px] font-semibold">{t("segera")}</span>}
                    {it.href === "/pengaturan" && baru && <span className="relative rounded-md bg-side-on px-1.5 py-0.5 text-[12px] font-semibold">{t("baru")}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Kartu profil di bagian bawah menu: nama, email, keluar, dan tombol tampilan. */
function KartuProfil({ onTheme }: { onTheme: () => void }) {
  const { session, demo, signOut } = useAuth();
  const [foto] = useFoto();
  const [profil] = useLocal("profil", { nama: demo ? PROFILE.name : "", email: "" });
  const nama = profil.nama || (session?.user.user_metadata?.nama as string | undefined) || session?.user.email?.split("@")[0] || "Kreator";
  const t = useT();
  return (
    <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-line bg-card p-2.5 text-ink">
      {foto ? <FotoProfil foto={foto} nama={nama} className="h-10 w-10" /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-[14px] font-bold text-on-accent">{nama.charAt(0).toUpperCase()}</span>}
      <div className="min-w-0 flex-1">
        <p className="[overflow-wrap:anywhere] text-[14px] font-semibold leading-snug">{nama}</p>
        <p className="[overflow-wrap:anywhere] text-[12px] text-ink-2">{demo ? t("Akun demo") : session?.user.email}</p>
        <button onClick={signOut} className="text-[12px] font-semibold text-link">{t("Keluar")}</button>
      </div>
      <ThemeButton onClick={onTheme} />
    </div>
  );
}

function Sidebar({ path, onTheme }: { path: string; onTheme: () => void }) {
  return (
    <aside className="sisi sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-side px-3 py-5 text-on-side lg:flex">
      <Link href="/ringkasan" className="mb-6 px-2">
        <Logo />
      </Link>
      <DaftarMenu path={path} />
      <KartuProfil onTheme={onTheme} />
    </aside>
  );
}

/** Laci menu di HP: keluar dari kiri saat tombol hamburger diketuk (profil tetap di bawah). */
function LaciMenu({ open, onClose, path, onTheme }: { open: boolean; onClose: () => void; path: string; onTheme: () => void }) {
  const tutup = useRef<HTMLButtonElement>(null);
  const t = useT();
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const lama = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    tutup.current?.focus();
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = lama;
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <motion.div className="absolute inset-0 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            id="laci-menu"
            role="dialog"
            aria-modal="true"
            aria-label={t("Menu")}
            className="sisi absolute inset-y-0 left-0 flex w-[84%] max-w-[320px] flex-col border-r border-line bg-side px-3 pb-[max(16px,env(safe-area-inset-bottom))] pt-4 text-on-side shadow-2xl"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 420, damping: 40 }}
          >
            <div className="mb-5 flex items-center justify-between gap-2 px-2">
              <Link href="/ringkasan" onClick={onClose}>
                <Logo />
              </Link>
              <button ref={tutup} type="button" onClick={onClose} aria-label={t("Tutup menu")} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:bg-side-on">
                <Icon name="x" />
              </button>
            </div>
            <DaftarMenu path={path} laci />
            <KartuProfil onTheme={onTheme} />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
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

/** Kalau Supabase aktif dan belum login, arahkan ke /masuk. Kalau tertahan di pemuat terlalu lama,
 *  muncul tombol Muat ulang / Masuk lagi. Bantuan ini tampil lewat CSS saja (tanpa JavaScript), jadi tetap
 *  muncul walau skrip halaman gagal dimuat. Kode: A0 = skrip tidak jalan, A1 = cek sesi tak kunjung selesai,
 *  A2 = belum login tapi pengalihan ke /masuk tertahan. */
function Gate({ children }: { children: ReactNode }) {
  const { ready, session, demo } = useAuth();
  const router = useRouter();
  const path = usePathname() || "/ringkasan";
  const [hidup, setHidup] = useState(false);
  const tahan = !demo && (!ready || !session);
  const kode = !hidup ? "A0" : ready ? "A2" : "A1";
  useEffect(() => setHidup(true), []);
  useEffect(() => {
    if (demo || !ready || session) return;
    router.replace("/masuk");
    const t = setTimeout(() => window.location.replace("/masuk"), 3000); // cadangan kalau pengalihan halus tertahan
    return () => clearTimeout(t);
  }, [demo, ready, session, router]);
  useEffect(() => {
    if (!tahan || !hidup) return;
    const t = setTimeout(() => laporGalat(new Error(`Tertahan di pemuat (${kode})`), "pemuat"), 10000);
    return () => clearTimeout(t);
  }, [tahan, hidup, kode]);
  if (tahan)
    return (
      <div className="grid min-h-dvh place-items-center bg-page px-4 text-on-page">
        <div className="text-center">
          <Cat alive className="mx-auto h-14 w-16" />
          <div className="pemuat-bantuan mt-6 max-w-[300px]">
            <p className="text-[14px] text-on-page-2">Halamannya belum termuat juga. Coba muat ulang, atau masuk lagi.</p>
            <div className="mt-4 flex justify-center gap-2">
              <a href={`${path}?segar=1`} className={btnCls}><Icon name="refresh" className="h-4 w-4" />Muat ulang</a>
              <a href="/masuk" className={btnGhost}>Masuk lagi</a>
            </div>
            <p className="mt-3 text-[12px] text-on-page-2">Kode {kode}</p>
          </div>
        </div>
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
      <VersiBaru />
      <div className="flex min-h-dvh">
        <Sidebar path={path} onTheme={() => setThemeOpen(true)} />
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-page px-2 py-2 lg:hidden">
            <TombolMenu onClick={() => setMenuOpen(true)} open={menuOpen} />
            <Link href="/ringkasan" className="min-w-0 flex-1">
              <Logo compact />
            </Link>
            <ThemeButton onClick={() => setThemeOpen(true)} />
          </header>
          <main className="latar-atas mx-auto w-full max-w-[1240px] px-4 pb-12 pt-4 sm:px-6 lg:px-8 lg:pb-12 lg:pt-7">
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
      <LaciMenu open={menuOpen} onClose={() => setMenuOpen(false)} path={path} onTheme={() => { setMenuOpen(false); setThemeOpen(true); }} />
      <LembarTampilan open={themeOpen} onClose={() => setThemeOpen(false)} />
      </TurProvider>
      </BahasaProvider>
      </UangProvider>
    </PrefsProvider>
  );
}

function LembarTampilan({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  return (
    <Sheet open={open} onClose={onClose} title={t("Tampilan")}>
      <ThemePicker />
    </Sheet>
  );
}

function TombolMenu({ onClick, open }: { onClick: () => void; open: boolean }) {
  const baru = useRilisBaru();
  const t = useT();
  return (
    <button type="button" onClick={onClick} aria-label={t("Buka menu")} aria-expanded={open} aria-controls="laci-menu" className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl text-on-page hover:bg-line/50">
      <Icon name="menu" className="h-6 w-6" />
      {baru && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-[var(--page)]" aria-label={t("Ada yang baru")} />}
    </button>
  );
}
