import type { Platform } from "./types";

export const STAGES = ["Rencana", "Rekam", "Edit", "Terbit"] as const;
export interface Konten {
  id: string;
  title: string;
  platform: Platform;
  date: string; // tanggal terbit YYYY-MM-DD
  stage: number; // 0..3, 4 = sudah terbit
  brand?: string;
}
export const KONTEN: Konten[] = [
  { id: "k1", title: "Hair oil part 7", platform: "tiktok", date: "2026-11-27", stage: 2 },
  { id: "k2", title: "Reels GlowLab", platform: "instagram", date: "2026-12-02", stage: 1, brand: "GlowLab" },
  { id: "k3", title: "OOTD hujan", platform: "instagram", date: "2026-11-28", stage: 1 },
  { id: "k4", title: "Rambut rontok setelah begadang", platform: "tiktok", date: "2026-11-29", stage: 0 },
  { id: "k5", title: "Carousel Rumah Rapi", platform: "instagram", date: "2026-12-05", stage: 0, brand: "Rumah Rapi" },
  { id: "k6", title: "Skincare malam 5 menit", platform: "youtube", date: "2026-12-04", stage: 0 },
  { id: "k7", title: "Review sampo viral (2)", platform: "tiktok", date: "2026-11-26", stage: 3 },
  { id: "k8", title: "Vlog belanja bulanan", platform: "youtube", date: "2026-12-11", stage: 0 },
  { id: "k9", title: "Hair oil vs serum", platform: "tiktok", date: "2026-11-24", stage: 4 },
];
/** Tanggal jatuh tempo tahap: mundur dari tanggal terbit. */
export const OFFSET = [-3, -2, -1, 0];
