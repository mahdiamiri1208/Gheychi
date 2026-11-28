import type { MetadataRoute } from "next";
import { routes } from "@/config/routes";
import { createSeedRepository } from "@/repositories/public-seed";
import { absoluteUrl } from "./seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const repository = createSeedRepository();

  return [
    { url: absoluteUrl(routes.home) },
    { url: absoluteUrl(routes.barbers) },
    ...repository.listBarbers().map((barber) => ({
      url: absoluteUrl(routes.barberProfile(barber.id)),
    })),
  ];
}
