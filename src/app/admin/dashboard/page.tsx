import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.adminDashboard.title,
});

export default function AdminDashboardPage() {
  return (
    <RoutePlaceholder
      title={messages.nav.adminDashboard}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
