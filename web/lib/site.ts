/** Data situs. Ganti lewat environment variable saat domain sudah dipilih. */
export const SITE = {
  name: "Kreatorku",
  brand: "gamagerplis",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "halo@kreatorku.my.id",
  privacyEmail: process.env.NEXT_PUBLIC_PRIVACY_EMAIL || "privasi@kreatorku.my.id",
  /** Link halaman produk di lynk.id. Kosong = tombol beli disembunyikan. */
  beli: process.env.NEXT_PUBLIC_LINK_BELI || "",
  description: "Dashboard untuk kreator: performa TikTok, Instagram, dan YouTube, saran mingguan, tugas konten, invoice, dan rate card di satu tempat.",
};
