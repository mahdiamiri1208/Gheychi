import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerAppointments.title,
  description: messages.routes.customerAppointments.description,
});

export default function CustomerAppointmentsPage() {
  return (
    <RoutePlaceholder
      title={messages.nav.customerAppointments}
      description={messages.routes.customerAppointments.description}
    />
  );
}
