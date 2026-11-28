import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/LoginForm";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export function generateMetadata(): Metadata {
  return createNoindexMetadata({
    title: messages.routes.login.title,
    description: messages.routes.login.description,
  });
}

export default function LoginPage() {
  return <LoginForm />;
}
