import type { Metadata } from "next";
import { VerifyForm } from "@/features/auth/VerifyForm";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export function generateMetadata(): Metadata {
  return createNoindexMetadata({
    title: messages.routes.verify.title,
    description: messages.routes.verify.description,
  });
}

export default function VerifyPage() {
  return <VerifyForm />;
}
