import { AccessDeniedView } from "@/components/shared";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../seo";

export const metadata = createNoindexMetadata({
  title: messages.common.accessDenied,
  description: messages.common.accessDeniedDescription,
  path: routes.forbidden,
});

export default function ForbiddenPage() {
  return <AccessDeniedView />;
}
