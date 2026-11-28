import type { Metadata } from "next";
import { RequireSession } from "@/components/shared/RequireSession";
import { Role } from "@/domain/types";
import { CompleteProfileForm } from "@/features/auth/CompleteProfileForm";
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
    <RequireSession role={Role.CUSTOMER}>
      <CompleteProfileForm />
    </RequireSession>
  );
}
