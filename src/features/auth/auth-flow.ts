import { routes } from "@/config/routes";
import { err, ok, type Result } from "@/domain/result";
import { Role, type User } from "@/domain/types";
import { services } from "@/services/client";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import {
  readBookingIntent,
  readReturnTo,
  safeReturnTo,
  saveReturnTo,
  type BookingIntent,
} from "@/utils/auth-intent";
import { normalizePhone } from "@/utils/phone";

export const AUTH_PHONE_STORAGE_KEY = "gheychi-auth-phone";

const roleHome = {
  CUSTOMER: routes.customer.dashboard,
  BARBER: routes.barber.dashboard,
  ADMIN: routes.admin.dashboard,
} as const;

export function saveAuthPhone(phone: string): boolean {
  const normalized = normalizePhone(phone);
  if (!normalized || typeof window === "undefined") return false;
  window.sessionStorage.setItem(AUTH_PHONE_STORAGE_KEY, normalized);
  return true;
}

export function readAuthPhone(): string | null {
  if (typeof window === "undefined") return null;
  return normalizePhone(
    window.sessionStorage.getItem(AUTH_PHONE_STORAGE_KEY) ?? "",
  );
}

export function clearAuthPhone(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(AUTH_PHONE_STORAGE_KEY);
}

function isBookingIntent(value: unknown): value is BookingIntent {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<BookingIntent>;
  const validId = (id: unknown): id is string =>
    typeof id === "string" && /^[A-Za-z0-9_-]+$/.test(id);

  return (
    validId(candidate.barberId) &&
    (candidate.serviceId === undefined || validId(candidate.serviceId)) &&
    (candidate.date === undefined ||
      (typeof candidate.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(candidate.date))) &&
    (candidate.time === undefined ||
      (typeof candidate.time === "string" &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(candidate.time)))
  );
}

function safePostAuthReturn(path: string | null): string | null {
  const safePath = safeReturnTo(path);
  if (safePath === "/" || safePath.includes("\\")) return null;

  let pathname = safePath.split(/[?#]/, 1)[0];
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  if (pathname === "/auth" || pathname.startsWith("/auth/")) return null;
  return safePath;
}

function requestedDestination(): string | null {
  const intent = readBookingIntent();
  if (isBookingIntent(intent)) {
    return routes.customer.book(encodeURIComponent(intent.barberId));
  }
  return safePostAuthReturn(readReturnTo());
}

export function isCustomerDestination(): boolean {
  return requestedDestination()?.startsWith("/customer/") ?? false;
}

export function readPostAuthDestination(
  activeRole: Role = Role.CUSTOMER,
): string {
  return requestedDestination() ?? roleHome[activeRole];
}

function resolveActiveRole(account: User): Role {
  const destination = requestedDestination();
  if (destination?.startsWith("/customer/")) {
    if (account.roles.includes(Role.CUSTOMER)) return Role.CUSTOMER;
  } else if (destination?.startsWith("/barber/")) {
    if (account.roles.includes(Role.BARBER)) return Role.BARBER;
  } else if (destination?.startsWith("/admin/")) {
    if (account.roles.includes(Role.ADMIN)) return Role.ADMIN;
  }

  if (account.roles.includes(Role.CUSTOMER)) return Role.CUSTOMER;
  return account.roles[0] ?? Role.CUSTOMER;
}

export interface VerifiedAccount {
  user: User;
  activeRole: Role;
}

export function signInVerifiedAccount(phone: string): Result<VerifiedAccount> {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) return err("INVALID_PHONE");

  const accountResult = services.auth.findByPhone(normalizedPhone);
  if (!accountResult.ok) return accountResult;

  let account = accountResult.value;
  if (!account) {
    const user: User = {
      id: `user-${normalizedPhone}`,
      phone: normalizedPhone,
      phoneVerified: true,
      roles: [Role.CUSTOMER],
    };
    const database = structuredClone(useDemoDatabaseStore.getState().database);
    if (database.users.some((candidate) => candidate.id === user.id)) {
      return err("INVALID_INPUT");
    }
    database.users.push(user);
    useDemoDatabaseStore.getState().replaceDatabase(database);
    account = user;
  } else if (!account.phoneVerified) {
    const accountId = account.id;
    const database = structuredClone(useDemoDatabaseStore.getState().database);
    const index = database.users.findIndex(
      (candidate) => candidate.id === accountId,
    );
    if (index < 0) return err("NOT_FOUND");
    database.users[index].phoneVerified = true;
    useDemoDatabaseStore.getState().replaceDatabase(database);
  }

  const refreshed = services.auth.findByPhone(normalizedPhone);
  if (!refreshed.ok) return refreshed;
  if (!refreshed.value) return err("NOT_FOUND");
  account = refreshed.value;

  const activeRole = resolveActiveRole(account);
  useSessionStore.getState().signIn(account.id, activeRole);
  const session = useSessionStore.getState().session;
  if (
    !session?.authenticated ||
    session.userId !== account.id ||
    !session.activeSessionRoles.includes(activeRole)
  ) {
    return err("UNAUTHENTICATED");
  }

  return ok({ user: account, activeRole });
}

export function enableCustomerRole(userId: string): Result<User> {
  const database = structuredClone(useDemoDatabaseStore.getState().database);
  const user = database.users.find((candidate) => candidate.id === userId);
  if (!user) return err("NOT_FOUND");
  if (!user.roles.includes(Role.CUSTOMER)) {
    user.roles = [...user.roles, Role.CUSTOMER];
    useDemoDatabaseStore.getState().replaceDatabase(database);
  }
  return ok(structuredClone(user));
}

export function beginReauthentication(returnTo: string): Result<void> {
  const session = useSessionStore.getState().session;
  if (!session?.authenticated) return err("UNAUTHENTICATED");
  const destination = safePostAuthReturn(returnTo);
  if (!destination) return err("INVALID_INPUT");

  const account = services.auth.findById(session.userId);
  if (!account.ok) return account;
  if (!account.value) return err("NOT_FOUND");
  if (!account.value.phoneVerified) return err("APPLICATION_INVALID");
  if (
    !account.value.roles.some(
      (role) => !session.activeSessionRoles.includes(role),
    )
  ) {
    return err("REAUTHENTICATION_REQUIRED");
  }

  const challenge = services.auth.requestOtp(account.value.phone);
  if (!challenge.ok && challenge.error !== "OTP_RESEND_COOLDOWN") {
    return challenge;
  }
  if (!saveAuthPhone(account.value.phone)) return err("INVALID_INPUT");
  saveReturnTo(destination);
  return ok(undefined);
}

export function completeVerifiedReauthentication(
  phone: string,
): Result<VerifiedAccount> {
  const session = useSessionStore.getState().session;
  if (!session?.authenticated) return err("UNAUTHENTICATED");

  const account = services.auth.findByPhone(phone);
  if (!account.ok) return account;
  if (!account.value) return err("NOT_FOUND");
  if (account.value.id !== session.userId) return err("ACCESS_DENIED");

  useSessionStore.getState().reauthenticate();
  const refreshedSession = useSessionStore.getState().session;
  if (
    !refreshedSession?.authenticated ||
    refreshedSession.userId !== account.value.id ||
    account.value.roles.some(
      (role) => !refreshedSession.activeSessionRoles.includes(role),
    )
  ) {
    return err("REAUTHENTICATION_REQUIRED");
  }

  return ok({
    user: account.value,
    activeRole: resolveActiveRole(account.value),
  });
}
