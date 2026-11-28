import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DevOnlyGuard } from "@/components/shared/DevOnlyGuard";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../seo";

export function generateMetadata(): Metadata {
  return createNoindexMetadata({
    title: messages.routes.designSystem.title,
    description: messages.routes.designSystem.description,
  });
}

export default function DevLayout({ children }: { children: ReactNode }) {
  return <DevOnlyGuard>{children}</DevOnlyGuard>;
}
