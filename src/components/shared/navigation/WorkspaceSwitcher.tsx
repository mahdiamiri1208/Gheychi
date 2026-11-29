"use client";

import { ChevronsUpDown, Scissors, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import type { WorkspaceOption } from "./types";

const roleLabels = {
  CUSTOMER: messages.nav.customer,
  BARBER: messages.nav.barber,
  ADMIN: messages.nav.admin,
} as const;

const roleIcons = {
  CUSTOMER: UserRound,
  BARBER: Scissors,
  ADMIN: ShieldCheck,
} as const;

export interface WorkspaceSwitcherProps {
  workspaces: readonly WorkspaceOption[];
  activeRole: WorkspaceOption["role"];
  onSelect: (role: WorkspaceOption["role"]) => void;
  className?: string;
  compact?: boolean;
}

export function WorkspaceSwitcher({
  workspaces,
  activeRole,
  onSelect,
  className,
  compact = false,
}: WorkspaceSwitcherProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size={compact ? "icon" : "md"}
          fullWidth={!compact}
          withArrow={false}
          className={className}
          aria-label={`${messages.components.navigation.switchWorkspace}: ${roleLabels[activeRole]}`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-900"
            >
              {(() => {
                const Icon = roleIcons[activeRole];
                return <Icon className="size-4" />;
              })()}
            </span>
            <span className={cn("truncate", compact && "sm:hidden")}>
              {roleLabels[activeRole]}
            </span>
          </span>
          <ChevronsUpDown
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0 text-text-muted",
              compact && "hidden",
            )}
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup
          value={activeRole}
          onValueChange={(value) => onSelect(value as WorkspaceOption["role"])}
        >
          {workspaces.map((workspace) => {
            const Icon = roleIcons[workspace.role];
            return (
              <DropdownMenuRadioItem
                key={workspace.role}
                value={workspace.role}
                disabled={workspace.disabled}
              >
                <Icon aria-hidden="true" className="size-4 text-indigo-600" />
                <span className="flex-1">
                  {workspace.label ?? roleLabels[workspace.role]}
                </span>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
