import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { appConfig } from "@/config/app";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../seo";

export function generateMetadata(): Metadata {
  return createNoindexMetadata({
    title: messages.routes.designSystem.title,
    description: messages.routes.designSystem.description,
  });
}

export default function DevLayout({ children }: { children: ReactNode }) {
  if (!appConfig.devTools) notFound();
  return children;
}
