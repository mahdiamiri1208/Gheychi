import type { Metadata } from "next";
import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { JsonLd } from "../JsonLd";
import { createPublicMetadata } from "../seo";
import { createHomeStructuredData } from "./structured-data";

export function generateMetadata(): Metadata {
  return createPublicMetadata({
    title: messages.routes.home.title,
    description: messages.routes.home.description,
    path: routes.home,
  });
}

export default function HomePage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <JsonLd data={createHomeStructuredData()} />
      <RoutePlaceholder
        title={messages.common.tagline}
        description={messages.routes.home.description}
      />
    </div>
  );
}
