import type { DemoDatabaseAdapter } from "../repositories/adapter";
import type {
  ApplicationRepository,
  AppointmentRepository,
  AuthRepository,
  AvailabilityReadRepository,
  BarberRepository,
  BlockedTimeRepository,
  ClaimRepository,
  CustomerProfileRepository,
  HistoricalConfirmationRepository,
  NoShowReviewRepository,
  RatingRepository,
  ScheduleRepository,
  ServiceRepository,
} from "../repositories/interfaces";
import type { MockRepositories } from "../repositories/mock";
import { err, ok, type Result } from "@/domain/result";
import type { Role, User } from "@/domain/types";

/** Account-role writes are intentionally separate from authentication/session state. */
export interface AccountRoleRepository {
  addRole(userId: string, role: Role): Result<User>;
}

export interface ServiceRepositoryBundle {
  auth: AuthRepository;
  accounts: AccountRoleRepository;
  customers: CustomerProfileRepository;
  barbers: BarberRepository;
  appointments: AppointmentRepository;
  availability: AvailabilityReadRepository;
  applications: ApplicationRepository;
  services: ServiceRepository;
  schedules: ScheduleRepository;
  blockedTimes: BlockedTimeRepository;
  claims: ClaimRepository;
  ratings: RatingRepository;
  noShowReviews: NoShowReviewRepository;
  historicalConfirmations: HistoricalConfirmationRepository;
}

export type ServiceClock = () => Date;

export function createServiceRepositoryBundle(
  client: MockRepositories & DemoDatabaseAdapter,
): ServiceRepositoryBundle {
  return {
    auth: client.auth,
    customers: client.customers,
    barbers: client.barbers,
    appointments: client.appointments,
    availability: client.availability,
    applications: client.applications,
    services: client.services,
    schedules: client.schedules,
    blockedTimes: client.blockedTimes,
    claims: client.claims,
    ratings: client.ratings,
    noShowReviews: client.noShowReviews,
    historicalConfirmations: client.historicalConfirmations,
    accounts: {
      addRole: (userId, role) => {
        let updated: User | null = null;
        client.update((database) => {
          const user = database.users.find(
            (candidate) => candidate.id === userId,
          );
          if (!user) return;
          if (!user.roles.includes(role)) user.roles = [...user.roles, role];
          updated = structuredClone(user);
        });
        return updated ? ok(updated) : err("NOT_FOUND");
      },
    },
  };
}
