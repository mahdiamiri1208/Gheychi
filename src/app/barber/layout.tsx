import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RequireSession } from "@/components/shared/RequireSession";
import { WorkspaceShell } from "@/components/shared/WorkspaceShell";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../seo";

export function generateMetadata(): Metadata {
  return createNoindexMetadata({
    title: messages.routes.barberWorkspace.title,
  });
}

export default function BarberLayout({ children }: { children: ReactNode }) {
  return (
    <RequireSession role="BARBER">
      <WorkspaceShell role="BARBER">{children}</WorkspaceShell>
    </RequireSession>
  );
}
