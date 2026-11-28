import type { Metadata } from "next";
import { NotFoundView } from "@/components/shared";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "./seo";

export const metadata: Metadata = createNoindexMetadata({
  title: messages.common.notFound,
  description: messages.common.notFoundDescription,
});

export default function NotFound() {
  return <NotFoundView />;
}
