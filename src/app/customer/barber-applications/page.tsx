import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerApplications.title,
});

export default function CustomerApplicationsPage() {
  return (
    <RoutePlaceholder
      title={messages.nav.customerApplications}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
