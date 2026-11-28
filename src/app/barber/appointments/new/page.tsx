import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberNewAppointment.title,
});

export default function BarberNewAppointmentPage() {
  return (
    <RoutePlaceholder
      title={messages.nav.barberNewAppointment}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
