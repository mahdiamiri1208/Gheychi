import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerNoShowResponse.title,
});

export default function CustomerNoShowResponsePage() {
  return (
    <RoutePlaceholder
      title={messages.routes.customerNoShowResponse.title}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
