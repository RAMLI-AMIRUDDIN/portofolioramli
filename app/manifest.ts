import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Portofolio Ramli",
    short_name: "Portofolio",
    description: "Portofolio dan riwayat hidup",
    start_url: "/admin",
    display: "standalone",
    background_color: "#f8f9fa",
    theme_color: "#1967d2",
    lang: "id",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
