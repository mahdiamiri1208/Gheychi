import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberAppointment.title,
  description: messages.routes.customerAppointment.description,
});

export default function BarberAppointmentPage() {
  return (
    <RoutePlaceholder
      title={messages.routes.barberAppointment.title}
      description={messages.routes.customerAppointment.description}
    />
  );
}
