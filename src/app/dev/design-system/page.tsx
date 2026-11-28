import { DesignSystemShowcase } from "@/features/design-system/DesignSystemShowcase";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.designSystem.title,
  description: messages.routes.designSystem.description,
});

export default function DesignSystemPage() {
  return <DesignSystemShowcase />;
}
