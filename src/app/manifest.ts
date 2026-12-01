import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Navaja",
    short_name: "Navaja",
    description: "Agenda e prova virtual de corte e cor para barbeiros.",
    id: "/",
    scope: "/",
    start_url: "/agenda",
    display: "standalone",
    background_color: "#0a0a0a",
    theme_color: "#0a0a0a",
    icons: [192, 512].map(size => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose: "any" })),
  };
}
