import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.adminApplications.title,
});

export default function AdminApplicationsPage() {
  return (
    <RoutePlaceholder
      title={messages.nav.adminApplications}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
