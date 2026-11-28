import type { Metadata } from "next";
import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export function generateMetadata(): Metadata {
  return createNoindexMetadata({
    title: messages.routes.login.title,
    description: messages.routes.login.description,
  });
}

export default function LoginPage() {
  return (
    <main id="main-content">
      <RoutePlaceholder
        title={messages.auth.loginTitle}
        description={messages.auth.loginDescription}
      />
    </main>
  );
}
