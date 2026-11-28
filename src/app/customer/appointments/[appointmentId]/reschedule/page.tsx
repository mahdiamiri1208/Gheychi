import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerReschedule.title,
  description: messages.routes.customerReschedule.description,
});

export default function CustomerReschedulePage() {
  return (
    <RoutePlaceholder
      title={messages.routes.customerReschedule.title}
      description={messages.routes.customerReschedule.description}
    />
  );
}
