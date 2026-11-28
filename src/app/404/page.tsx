import { NotFoundView } from "@/components/shared";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../seo";

export const metadata = createNoindexMetadata({
  title: messages.common.notFound,
  description: messages.common.notFoundDescription,
  path: routes.notFound,
});

export default function NotFoundPage() {
  return <NotFoundView />;
}
