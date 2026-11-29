import { Menu, Scissors } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import { isActivePath, type NavigationItem } from "./types";

const defaultItems: readonly NavigationItem[] = [
  { href: routes.home, label: messages.nav.home },
  { href: routes.barbers, label: messages.nav.barbers },
  { href: routes.customer.becomeABarber, label: messages.nav.becomeABarber },
];

export interface PublicHeaderProps {
  items?: readonly NavigationItem[];
  activePath?: string;
  accountSlot?: ReactNode;
  className?: string;
}

export function PublicHeader({
  items = defaultItems,
  activePath,
  accountSlot,
  className,
}: PublicHeaderProps) {
  return (
    <header className={cn("bg-indigo-950 text-indigo-50", className)}>
      <div className="container-page flex min-h-20 items-center gap-4 py-3">
        <Logo priority />
        <nav
          aria-label={messages.components.navigation.main}
          className="scrollbar-none mx-auto hidden max-w-xl flex-1 items-center justify-center gap-1 md:flex"
        >
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={
                isActivePath(activePath, item.href) ? "page" : undefined
              }
              className={cn(
                "inline-flex min-h-12 items-center rounded-full px-4 text-sm font-medium text-indigo-100 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300",
                isActivePath(activePath, item.href) && "bg-white/10 text-white",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-2 md:ms-0">
          <div className="hidden sm:block">
            {accountSlot ?? (
              <Button
                asChild
                variant="outline"
                withArrow={false}
                className="min-h-12 border-white/20 bg-white/10 text-white hover:bg-white/15"
              >
                <Link href={routes.login}>{messages.common.login}</Link>
              </Button>
            )}
          </div>
          <div className="sm:hidden">
            {accountSlot ?? (
              <Button
                asChild
                size="icon"
                variant="outline"
                aria-label={messages.components.navigation.account}
                className="min-h-12 border-white/20 bg-white/10 text-white hover:bg-white/15"
                withArrow={false}
              >
                <Link href={routes.login}>
                  <Menu aria-hidden="true" className="size-5" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
      <nav
        aria-label={messages.components.navigation.mobile}
        className="scrollbar-none container-page flex items-center gap-2 overflow-x-auto border-t border-white/10 py-2 md:hidden"
      >
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={
              isActivePath(activePath, item.href) ? "page" : undefined
            }
            className={cn(
              "inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full px-4 text-xs font-semibold text-indigo-100 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300",
              isActivePath(activePath, item.href) && "bg-indigo-700 text-white",
            )}
          >
            <Scissors aria-hidden="true" className="size-3.5" />
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
