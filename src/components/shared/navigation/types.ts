import type { ReactNode } from "react";

export interface NavigationItem {
  href: string;
  label: string;
  icon?: ReactNode;
  badge?: ReactNode;
  disabled?: boolean;
}

export interface WorkspaceOption {
  role: "CUSTOMER" | "BARBER" | "ADMIN";
  label?: string;
  disabled?: boolean;
}

export interface AccountMenuItem extends NavigationItem {
  onSelect?: () => void;
  destructive?: boolean;
}

export function isActivePath(activePath: string | undefined, href: string) {
  if (!activePath) return false;
  if (href === "/") return activePath === "/";
  return activePath === href || activePath.startsWith(`${href}/`);
}
