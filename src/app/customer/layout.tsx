import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RequireSession } from "@/components/shared/RequireSession";
import { WorkspaceShell } from "@/components/shared/WorkspaceShell";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../seo";

export function generateMetadata(): Metadata {
  return createNoindexMetadata({ title: messages.routes.customer.title });
}

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <RequireSession role="CUSTOMER">
      <WorkspaceShell role="CUSTOMER">{children}</WorkspaceShell>
    </RequireSession>
  );
}
