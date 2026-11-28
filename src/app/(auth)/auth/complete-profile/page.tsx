import type { Metadata } from "next";
import { RequireSession } from "@/components/shared/RequireSession";
import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export function generateMetadata(): Metadata {
  return createNoindexMetadata({
    title: messages.routes.completeProfile.title,
    description: messages.routes.completeProfile.description,
  });
}

export default function CompleteProfilePage() {
  return (
    <RequireSession>
      <main id="main-content">
        <RoutePlaceholder
          title={messages.auth.completeProfileTitle}
          description={messages.auth.completeProfileDescription}
        />
      </main>
    </RequireSession>
  );
}
