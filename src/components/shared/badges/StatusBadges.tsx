import { Scissors, UserCheck, UserRound } from "lucide-react";
import type {
  AppointmentStatus,
  ApplicationStatus,
  BookingSource,
  ConfirmationStatus,
  NoShowReviewStatus,
} from "@/domain/types";
import { Badge, type BadgeProps } from "@/components/ui/Badge";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";

type BadgeVariant = NonNullable<BadgeProps["variant"]>;

export function AppointmentStatusBadge({
  status,
  className,
}: {
  status: AppointmentStatus;
  className?: string;
}) {
  const variants: Record<AppointmentStatus, BadgeVariant> = {
    BOOKED: "booked",
    ARRIVED: "arrived",
    COMPLETED: "completed",
    CANCELLED: "cancelled",
    NO_SHOW: "no-show",
  };
  return (
    <Badge variant={variants[status]} dot className={className}>
      {messages.statuses.appointment[status]}
    </Badge>
  );
}

export function BookingSourceBadge({
  source,
  claimed = false,
  className,
}: {
  source: BookingSource;
  claimed?: boolean;
  className?: string;
}) {
  const origin =
    source === "CUSTOMER"
      ? "CUSTOMER"
      : claimed
        ? "CLAIMED_GUEST"
        : "MANUAL_GUEST";
  const Icon =
    origin === "CUSTOMER"
      ? UserRound
      : origin === "CLAIMED_GUEST"
        ? UserCheck
        : Scissors;
  return (
    <Badge
      variant={
        origin === "CUSTOMER"
          ? "brand"
          : origin === "CLAIMED_GUEST"
            ? "success"
            : "peach"
      }
      className={className}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {messages.statuses.bookingOrigin[origin]}
    </Badge>
  );
}

export function ConfirmationStatusBadge({
  status,
  className,
}: {
  status: ConfirmationStatus;
  className?: string;
}) {
  const variants: Record<ConfirmationStatus, BadgeVariant> = {
    NOT_REQUIRED: "neutral",
    PENDING: "warning",
    CONFIRMED: "success",
    EXPIRED: "cancelled",
    REJECTED: "danger",
  };
  return (
    <Badge variant={variants[status]} className={className}>
      {messages.statuses.confirmation[status]}
    </Badge>
  );
}

export function ApplicationStatusBadge({
  status,
  className,
}: {
  status: ApplicationStatus;
  className?: string;
}) {
  const variants: Record<ApplicationStatus, BadgeVariant> = {
    PENDING: "warning",
    APPROVED: "success",
    REJECTED: "danger",
  };
  return (
    <Badge variant={variants[status]} dot className={className}>
      {messages.statuses.application[status]}
    </Badge>
  );
}

export function NoShowReviewStatusBadge({
  status,
  className,
}: {
  status: NoShowReviewStatus;
  className?: string;
}) {
  const variants: Record<NoShowReviewStatus, BadgeVariant> = {
    PENDING_CUSTOMER: "warning",
    CUSTOMER_CONFIRMED_ABSENCE: "no-show",
    DISPUTED: "arrived",
    NOT_APPLICABLE: "neutral",
  };
  return (
    <Badge
      variant={variants[status]}
      className={cn("max-w-full whitespace-normal", className)}
    >
      {messages.statuses.noShow[status]}
    </Badge>
  );
}
