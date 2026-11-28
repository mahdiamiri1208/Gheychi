import type { PublicBarber } from "@/repositories/interfaces";
import { appConfig } from "@/config/app";
import { brand } from "@/config/brand";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { absoluteUrl } from "../seo";

export function createHomeStructuredData(): Record<string, unknown>[] {
  const homeUrl = absoluteUrl(routes.home);

  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${homeUrl}#organization`,
      name: appConfig.name,
      description: messages.footer.description,
      url: homeUrl,
      logo: absoluteUrl(brand.logo),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${homeUrl}#website`,
      name: appConfig.name,
      description: messages.routes.home.description,
      url: homeUrl,
      inLanguage: "fa-IR",
      publisher: { "@id": `${homeUrl}#organization` },
    },
  ];
}

export function createBarberStructuredData(
  barber: Pick<PublicBarber, "id" | "name">,
): Record<string, unknown>[] {
  const profilePath = routes.barberProfile(barber.id);
  const profileUrl = absoluteUrl(profilePath);

  return [
    {
      "@context": "https://schema.org",
      "@type": ["HairSalon", "BarberShop"],
      "@id": `${profileUrl}#barber`,
      name: barber.name,
      description: messages.routes.barber.description,
      url: profileUrl,
      image: absoluteUrl("/brand/og.png"),
      inLanguage: "fa-IR",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: messages.nav.home,
          item: absoluteUrl(routes.home),
        },
        {
          "@type": "ListItem",
          position: 2,
          name: messages.nav.barbers,
          item: absoluteUrl(routes.barbers),
        },
        {
          "@type": "ListItem",
          position: 3,
          name: barber.name,
          item: profileUrl,
        },
      ],
    },
  ];
}
