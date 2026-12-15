import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/masuk", "/daftar", "/privasi", "/syarat", "/hapus-akun", "/privacy", "/terms", "/delete-account"].map((p) => ({ url: `${SITE.url}${p}`, changeFrequency: "monthly", priority: p ? 0.5 : 1 }));
}
