import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerProfile.title,
});

export default function CustomerProfilePage() {
  return (
    <RoutePlaceholder
      title={messages.nav.customerProfile}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
