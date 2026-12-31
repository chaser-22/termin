import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Termin",
    short_name: "Termin",
    description: "Online zakazivanje za salone, berbernice i ordinacije.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#fbf6ef",
    theme_color: "#96561d",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
