import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.adminApplication.title,
});

export default function AdminApplicationPage() {
  return (
    <RoutePlaceholder
      title={messages.routes.adminApplication.title}
      description={messages.foundation.phasePlaceholderDescription}
    />
  );
}
