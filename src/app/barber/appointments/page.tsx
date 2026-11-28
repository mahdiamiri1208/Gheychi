import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberAppointments.title,
});

export default function BarberAppointmentsPage() {
  return (
    <RoutePlaceholder
      title={messages.nav.barberAppointments}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
