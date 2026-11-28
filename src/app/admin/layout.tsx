import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RequireSession } from "@/components/shared/RequireSession";
import { WorkspaceShell } from "@/components/shared/WorkspaceShell";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../seo";

export function generateMetadata(): Metadata {
  return createNoindexMetadata({ title: messages.routes.admin.title });
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <RequireSession role="ADMIN">
      <WorkspaceShell role="ADMIN">{children}</WorkspaceShell>
    </RequireSession>
  );
}
