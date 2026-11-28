import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberBlockedTimes.title,
});

export default function BarberBlockedTimesPage() {
  return (
    <RoutePlaceholder
      title={messages.nav.barberBlockedTimes}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
