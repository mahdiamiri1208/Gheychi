import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-indigo-950">
      <header className="container-page flex justify-center py-6">
        <Logo priority />
      </header>
      <div className="flex flex-1 items-center justify-center px-4 pb-10 pt-2">
        <section className="w-full max-w-md rounded-3xl bg-surface p-6 text-text-body shadow-soft sm:p-8">
          {children}
        </section>
      </div>
    </div>
  );
}
