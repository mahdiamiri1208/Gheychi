import type { Metadata } from "next";
import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export function generateMetadata(): Metadata {
  return createNoindexMetadata({
    title: messages.routes.verify.title,
    description: messages.routes.verify.description,
  });
}

export default function VerifyPage() {
  return (
    <main id="main-content">
      <RoutePlaceholder
        title={messages.auth.verifyTitle}
        description={messages.auth.verifyDescription}
      />
    </main>
  );
}
