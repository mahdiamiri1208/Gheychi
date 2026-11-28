import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerBook.title,
  description: messages.routes.customerBook.description,
});

export default function CustomerBookPage() {
  return (
    <RoutePlaceholder
      title={messages.common.book}
      description={messages.routes.customerBook.description}
    />
  );
}
