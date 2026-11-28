import type { MetadataRoute } from "next";
import { appConfig } from "@/config/app";
import { messages } from "@/messages/fa";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: messages.common.appName,
    short_name: messages.common.appName,
    description: messages.routes.home.description,
    lang: appConfig.locale,
    dir: appConfig.direction,
    start_url: "/",
    display: "standalone",
    background_color: "#F3F3FD",
    theme_color: "#0F0D3A",
    icons: [
      {
        src: "/brand/scissors.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/brand/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/brand/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
