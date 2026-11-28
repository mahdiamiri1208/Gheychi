import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberDashboard.title,
});

export default function BarberDashboardPage() {
  return (
    <RoutePlaceholder
      title={messages.nav.barberDashboard}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
