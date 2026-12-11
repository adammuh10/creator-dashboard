export interface NavItem {
  href: string;
  label: string;
  icon: string;
  ready: boolean;
}

/** Halaman yang dibuka dari Pengaturan: menu Pengaturan tetap menyala di sana. */
export const DI_PENGATURAN = ["/pengaturan", "/akun", "/rilis"];
export const navAktif = (path: string, href: string) => path.startsWith(href) || (href === "/pengaturan" && DI_PENGATURAN.some((x) => path.startsWith(x)));

export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Analitik",
    items: [
      { href: "/ringkasan", label: "Ringkasan", icon: "home", ready: true },
      { href: "/saran", label: "Saran AI", icon: "spark", ready: true },
      { href: "/postingan", label: "Postingan", icon: "grid", ready: true },
      { href: "/audiens", label: "Audiens", icon: "users", ready: true },
    ],
  },
  {
    group: "Kerja",
    items: [
      { href: "/tugas", label: "To-do list", icon: "check", ready: true },
      { href: "/ide", label: "Ide & Tren", icon: "bulb", ready: true },
      { href: "/cuan", label: "Endorsement", icon: "wallet", ready: true },
    ],
  },
  {
    group: "Lainnya",
    items: [
      { href: "/laporan", label: "Laporan", icon: "file", ready: true },
      { href: "/impor", label: "Impor data", icon: "upload", ready: true },
      { href: "/pengaturan", label: "Pengaturan", icon: "gear", ready: true },
    ],
  },
];
