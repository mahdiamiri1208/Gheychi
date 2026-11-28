import type { MetadataRoute } from "next";
import { appConfig } from "@/config/app";
import { absoluteUrl } from "./seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/auth/",
        "/customer/",
        "/barber/",
        "/admin/",
        "/appointments/*/confirm",
        "/403",
        "/404",
        "/dev/",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
    host: new URL(appConfig.siteUrl).host,
  };
}
