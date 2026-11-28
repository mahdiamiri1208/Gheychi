import { err, type Result } from "@/domain/result";
import { Role, type Customer } from "@/domain/types";
import { normalizePhone } from "@/utils/phone";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export interface CreateCustomerProfileInput {
  id: string;
  userId: string;
  name: string;
}

export class CustomerProfileService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  list(): Result<Customer[]> {
    return this.repositories.customers.list();
  }

  getById(customerId: string): Result<Customer | null> {
    return this.repositories.customers.getById(customerId);
  }

  getByUserId(userId: string): Result<Customer | null> {
    return this.repositories.customers.getByUserId(userId);
  }

  create(input: CreateCustomerProfileInput): Result<Customer> {
    const userResult = this.repositories.auth.findById(input.userId);
    if (!userResult.ok) return userResult;
    if (!userResult.value) return err("NOT_FOUND");

    const user = userResult.value;
    if (!user.phoneVerified) return err("UNAUTHENTICATED");
    if (!user.roles.includes(Role.CUSTOMER)) return err("ACCESS_DENIED");

    const name = input.name.trim();
    const phone = normalizePhone(user.phone);
    if (!input.id || !name || !phone) return err("INVALID_INPUT");

    const existing = this.repositories.customers.getByUserId(input.userId);
    if (!existing.ok) return existing;
    if (existing.value) return err("INVALID_INPUT");

    return this.repositories.customers.create({
      id: input.id,
      userId: input.userId,
      name,
      phone,
    });
  }

  updateName(customerId: string, name: string): Result<Customer> {
    const trimmedName = name.trim();
    if (!trimmedName) return err("INVALID_INPUT");
    return this.repositories.customers.updateName(customerId, trimmedName);
  }
}
