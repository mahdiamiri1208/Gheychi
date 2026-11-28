import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerAppointment.title,
  description: messages.routes.customerAppointment.description,
});

export default function CustomerAppointmentPage() {
  return (
    <RoutePlaceholder
      title={messages.routes.customerAppointment.title}
      description={messages.routes.customerAppointment.description}
    />
  );
}
