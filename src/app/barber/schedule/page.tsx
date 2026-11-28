import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberSchedule.title,
});

export default function BarberSchedulePage() {
  return (
    <RoutePlaceholder
      title={messages.nav.barberSchedule}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
