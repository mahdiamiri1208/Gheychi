import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberProfile.title,
});

export default function BarberProfilePage() {
  return (
    <RoutePlaceholder
      title={messages.nav.barberProfile}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
