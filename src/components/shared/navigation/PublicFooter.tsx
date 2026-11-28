import { Headphones, Mail, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import type { NavigationItem } from "./types";

const quickLinks: readonly NavigationItem[] = [
  { href: routes.home, label: messages.nav.home },
  { href: routes.barbers, label: messages.nav.barbers },
  { href: routes.customer.becomeABarber, label: messages.nav.becomeABarber },
];

export interface PublicFooterProps {
  links?: readonly NavigationItem[];
  className?: string;
}

export function PublicFooter({
  links = quickLinks,
  className,
}: PublicFooterProps) {
  return (
    <footer className={cn("bg-indigo-950 text-indigo-100", className)}>
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-5 sm:col-span-2">
          <Logo />
          <p className="max-w-md text-sm leading-7 text-indigo-200">
            {messages.footer.description}
          </p>
        </div>
        <nav aria-label={messages.footer.links} className="space-y-3">
          <h2 className="text-sm font-bold text-white">
            {messages.footer.links}
          </h2>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex min-h-11 items-center text-sm text-indigo-200 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-white">
            {messages.footer.support}
          </h2>
          <p className="flex min-h-11 items-center gap-2 text-sm text-indigo-200">
            <Headphones aria-hidden="true" className="size-4" />
            {messages.footer.help}
          </p>
          <p className="flex min-h-11 items-center gap-2 text-sm text-indigo-200">
            <Mail aria-hidden="true" className="size-4" />
            {messages.footer.contact}
          </p>
          <p className="flex min-h-11 items-center gap-2 text-sm text-indigo-200">
            <ShieldCheck aria-hidden="true" className="size-4" />
            {messages.footer.privacy}
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-indigo-300">
        {messages.footer.copyright}
      </div>
    </footer>
  );
}
