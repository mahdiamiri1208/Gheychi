import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberCalendar.title,
});

export default function BarberCalendarPage() {
  return (
    <RoutePlaceholder
      title={messages.nav.barberCalendar}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
