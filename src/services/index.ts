export * from "./repository-bundle";
export * from "./appointment-state";
export * from "./auth.service";
export * from "./customer-profile.service";
export * from "./barber.service";
export * from "./barber-workspace.service";
export * from "./availability.service";
export * from "./appointment.service";
export * from "./appointment-lifecycle.service";
export * from "./appointment-cancellation.service";
export * from "./appointment-reschedule.service";
export * from "./appointment-delay.service";
export * from "./barber-application.service";
export * from "./service-catalog.service";
export * from "./schedule.service";
export * from "./blocked-time.service";
export * from "./claim.service";
export * from "./rating.service";
export * from "./no-show-review.service";
export * from "./historical-confirmation.service";

import { AppointmentService } from "./appointment.service";
import { AppointmentCancellationService } from "./appointment-cancellation.service";
import { AppointmentDelayService } from "./appointment-delay.service";
import { AppointmentLifecycleService } from "./appointment-lifecycle.service";
import { AppointmentRescheduleService } from "./appointment-reschedule.service";
import { AuthService } from "./auth.service";
import { AvailabilityService } from "./availability.service";
import { BarberApplicationService } from "./barber-application.service";
import { BarberService } from "./barber.service";
import { BarberWorkspaceService } from "./barber-workspace.service";
import { BlockedTimeService } from "./blocked-time.service";
import { ClaimService } from "./claim.service";
import { CustomerProfileService } from "./customer-profile.service";
import { HistoricalConfirmationService } from "./historical-confirmation.service";
import { NoShowReviewService } from "./no-show-review.service";
import { RatingService } from "./rating.service";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";
import { ScheduleService } from "./schedule.service";
import { ServiceCatalogService } from "./service-catalog.service";

export interface ApplicationServices {
  auth: AuthService;
  customerProfiles: CustomerProfileService;
  barbers: BarberService;
  barberWorkspace: BarberWorkspaceService;
  availability: AvailabilityService;
  appointments: AppointmentService;
  appointmentLifecycle: AppointmentLifecycleService;
  appointmentCancellation: AppointmentCancellationService;
  appointmentReschedule: AppointmentRescheduleService;
  appointmentDelay: AppointmentDelayService;
  applications: BarberApplicationService;
  services: ServiceCatalogService;
  schedules: ScheduleService;
  blockedTimes: BlockedTimeService;
  claims: ClaimService;
  ratings: RatingService;
  noShowReviews: NoShowReviewService;
  historicalConfirmations: HistoricalConfirmationService;
}

export function createApplicationServices(
  repositories: ServiceRepositoryBundle,
  now: ServiceClock = () => new Date(),
): ApplicationServices {
  return {
    auth: new AuthService(repositories, now),
    customerProfiles: new CustomerProfileService(repositories, now),
    barbers: new BarberService(repositories, now),
    barberWorkspace: new BarberWorkspaceService(repositories, now),
    availability: new AvailabilityService(repositories, now),
    appointments: new AppointmentService(repositories, now),
    appointmentLifecycle: new AppointmentLifecycleService(repositories, now),
    appointmentCancellation: new AppointmentCancellationService(
      repositories,
      now,
    ),
    appointmentReschedule: new AppointmentRescheduleService(repositories, now),
    appointmentDelay: new AppointmentDelayService(repositories, now),
    applications: new BarberApplicationService(repositories, now),
    services: new ServiceCatalogService(repositories, now),
    schedules: new ScheduleService(repositories, now),
    blockedTimes: new BlockedTimeService(repositories, now),
    claims: new ClaimService(repositories, now),
    ratings: new RatingService(repositories, now),
    noShowReviews: new NoShowReviewService(repositories, now),
    historicalConfirmations: new HistoricalConfirmationService(
      repositories,
      now,
    ),
  };
}
