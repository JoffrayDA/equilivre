import type { MetadataRoute } from "next";
import { APP_NAME, APP_TAGLINE } from "@/lib/app";

/** Manifest de l'app installable : plein écran (standalone), fond crème. Servi sans connexion. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: APP_NAME,
    short_name: APP_NAME,
    description: APP_TAGLINE,
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f5e9d6",
    theme_color: "#f5e9d6",
    icons: [
      { src: "/icons/equilivre-v2-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/equilivre-v2-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/equilivre-v2-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
