"use client";

import { ChevronDown, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { messages } from "@/messages/fa";
import { formatPhone } from "@/utils/phone";
import { cn } from "@/utils/cn";
import type { AccountMenuItem } from "./types";

export interface UserAccountMenuProps {
  name: string;
  phone?: string;
  roleLabel?: string;
  profileHref?: string;
  menuItems?: readonly AccountMenuItem[];
  onLogout?: () => void;
  className?: string;
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join(" ");
}

export function UserAccountMenu({
  name,
  phone,
  roleLabel,
  profileHref,
  menuItems,
  onLogout,
  className,
}: UserAccountMenuProps) {
  const resolvedItems: readonly AccountMenuItem[] = menuItems ?? [
    ...(profileHref
      ? [
          {
            href: profileHref,
            label: messages.common.profile,
            icon: <UserRound className="size-4" />,
          },
        ]
      : []),
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          withArrow={false}
          className={cn("min-h-12 px-2 text-start", className)}
          aria-label={messages.components.navigation.account}
        >
          <span
            aria-hidden="true"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-900"
          >
            {initials(name)}
          </span>
          <span className="hidden max-w-32 truncate sm:block">{name}</span>
          <ChevronDown aria-hidden="true" className="size-4 text-text-muted" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel className="space-y-1 py-3">
          <span className="block text-sm font-bold text-text-strong">
            {name}
          </span>
          {roleLabel ? (
            <span className="block text-xs font-medium text-indigo-700">
              {roleLabel}
            </span>
          ) : null}
          {phone ? (
            <span dir="ltr" className="block text-xs text-text-muted">
              {formatPhone(phone)}
            </span>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {resolvedItems.map((item) => (
          <DropdownMenuItem
            key={`${item.href}-${item.label}`}
            asChild={Boolean(item.href)}
            disabled={item.disabled}
            onSelect={item.onSelect}
            className={cn(
              item.destructive &&
                "text-danger focus:bg-danger-soft focus:text-danger",
            )}
          >
            {item.href ? (
              <Link href={item.href}>
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ) : (
              <>
                {item.icon}
                <span>{item.label}</span>
              </>
            )}
          </DropdownMenuItem>
        ))}
        {onLogout ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={onLogout}
              className="text-danger focus:bg-danger-soft focus:text-danger"
            >
              <LogOut aria-hidden="true" className="size-4" />
              <span>{messages.common.logout}</span>
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
