import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/privasi", "/syarat", "/hapus-akun", "/masuk", "/daftar"], disallow: ["/ringkasan", "/saran", "/postingan", "/audiens", "/tugas", "/ide", "/cuan", "/laporan", "/impor", "/akun", "/rilis", "/pengaturan", "/daftar/baru"] }],
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
