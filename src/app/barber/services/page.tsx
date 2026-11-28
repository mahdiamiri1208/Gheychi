import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberServices.title,
});

export default function BarberServicesPage() {
  return (
    <RoutePlaceholder
      title={messages.nav.barberServices}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
