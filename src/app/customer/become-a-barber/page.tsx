import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerBecomeABarber.title,
});

export default function BecomeABarberPage() {
  return (
    <RoutePlaceholder
      title={messages.nav.becomeABarber}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
