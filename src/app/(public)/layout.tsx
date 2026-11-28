import type { ReactNode } from "react";
import { PublicFooter, PublicHeader } from "@/components/shared";
import { PublicAccountSlot } from "@/components/shared/PublicAccountSlot";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader accountSlot={<PublicAccountSlot />} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
