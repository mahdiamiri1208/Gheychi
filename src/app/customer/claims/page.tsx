import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerClaims.title,
  description: messages.routes.customerClaims.description,
});

export default function CustomerClaimsPage() {
  return (
    <RoutePlaceholder
      title={messages.common.claims}
      description={messages.routes.customerClaims.description}
    />
  );
}
