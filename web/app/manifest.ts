import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.name} · ${SITE.brand}`,
    short_name: "Creator Dashboard",
    description: SITE.description,
    start_url: "/ringkasan",
    display: "standalone",
    background_color: "#FAF6ED",
    theme_color: "#0549AC",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
