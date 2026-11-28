import {
  canRespondToNoShow,
  markAppointmentNoShow,
  respondToNoShow,
  type NoShowReportDecision,
  type NoShowResponse,
  type NoShowResponseDecision,
} from "@/domain/policies";
import { err, ok, type Result } from "@/domain/result";
import type { NoShowReport, NoShowReviewStatus } from "@/domain/types";
import { loadAppointment } from "./appointment-state";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export interface MarkNoShowInput {
  appointmentId: string;
  reportingBarberId: string;
  reportId: string;
}

export interface RespondToNoShowInput {
  reportId: string;
  customerUserId: string;
  response: NoShowResponse;
}

export class NoShowReviewService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  list(): Result<NoShowReport[]> {
    return this.repositories.noShowReviews.list();
  }

  getById(reportId: string): Result<NoShowReport | null> {
    return this.repositories.noShowReviews.getById(reportId);
  }

  getByAppointmentId(appointmentId: string): Result<NoShowReport | null> {
    return this.repositories.noShowReviews.getByAppointmentId(appointmentId);
  }

  listByBarberId(barberId: string): Result<NoShowReport[]> {
    return this.repositories.noShowReviews.listByBarberId(barberId);
  }

  listByStatus(status: NoShowReviewStatus): Result<NoShowReport[]> {
    return this.repositories.noShowReviews.listByStatus(status);
  }

  markNoShow(input: MarkNoShowInput): Result<NoShowReportDecision> {
    const record = loadAppointment(
      this.repositories,
      input.appointmentId,
      input.reportingBarberId,
    );
    if (!record.ok) return record;

    const existing = this.repositories.noShowReviews.getByAppointmentId(
      input.appointmentId,
    );
    if (!existing.ok) return existing;
    if (existing.value) return err("INVALID_INPUT");

    let customerPhoneVerified = false;
    if (record.value.appointment.customerId) {
      const customer = this.repositories.customers.getById(
        record.value.appointment.customerId,
      );
      if (!customer.ok) return customer;
      if (customer.value) {
        const user = this.repositories.auth.findById(customer.value.userId);
        if (!user.ok) return user;
        customerPhoneVerified = user.value?.phoneVerified ?? false;
      }
    }

    const decision = markAppointmentNoShow({
      appointment: record.value.appointment,
      internalState: record.value.internalState,
      reportingBarberId: input.reportingBarberId,
      reportId: input.reportId,
      customerPhoneVerified,
      now: this.now(),
    });
    if (!decision.ok) return decision;

    const appointment = this.repositories.appointments.update(
      input.appointmentId,
      { status: decision.value.appointment.status },
    );
    if (!appointment.ok) return appointment;
    const state = this.repositories.appointments.saveInternalState(
      decision.value.internalState,
    );
    if (!state.ok) return state;
    const report = this.repositories.noShowReviews.create(
      decision.value.report,
    );
    if (!report.ok) return report;

    return ok({
      appointment: appointment.value,
      internalState: state.value,
      report: report.value,
    });
  }

  canRespond(input: {
    reportId: string;
    customerUserId: string;
  }): Result<void> {
    const reportResult = this.repositories.noShowReviews.getById(
      input.reportId,
    );
    if (!reportResult.ok) return reportResult;
    if (!reportResult.value) return err("NOT_FOUND");

    const record = loadAppointment(
      this.repositories,
      reportResult.value.appointmentId,
    );
    if (!record.ok) return record;

    const customerUser = this.repositories.auth.findById(input.customerUserId);
    if (!customerUser.ok) return customerUser;
    const customer = this.repositories.customers.getByUserId(
      input.customerUserId,
    );
    if (!customer.ok) return customer;
    if (
      !customer.value ||
      record.value.appointment.customerId !== customer.value.id
    )
      return err("ACCESS_DENIED");

    return canRespondToNoShow({
      appointment: record.value.appointment,
      internalState: record.value.internalState,
      report: reportResult.value,
      response: "DISPUTE",
      customerUser: customerUser.value,
      customer: customer.value,
      now: this.now(),
    });
  }

  respond(input: RespondToNoShowInput): Result<NoShowResponseDecision> {
    const reportResult = this.repositories.noShowReviews.getById(
      input.reportId,
    );
    if (!reportResult.ok) return reportResult;
    if (!reportResult.value) return err("NOT_FOUND");

    const record = loadAppointment(
      this.repositories,
      reportResult.value.appointmentId,
    );
    if (!record.ok) return record;

    const customerUser = this.repositories.auth.findById(input.customerUserId);
    if (!customerUser.ok) return customerUser;
    const customer = this.repositories.customers.getByUserId(
      input.customerUserId,
    );
    if (!customer.ok) return customer;
    if (
      !customer.value ||
      record.value.appointment.customerId !== customer.value.id
    )
      return err("ACCESS_DENIED");

    const decision = respondToNoShow({
      appointment: record.value.appointment,
      internalState: record.value.internalState,
      report: reportResult.value,
      response: input.response,
      customerUser: customerUser.value,
      customer: customer.value,
      now: this.now(),
    });
    if (!decision.ok) return decision;

    const state = this.repositories.appointments.saveInternalState(
      decision.value.internalState,
    );
    if (!state.ok) return state;

    const report = this.repositories.noShowReviews.updateReview(
      input.reportId,
      {
        status: decision.value.report.status,
        respondedAt: decision.value.report.respondedAt,
      },
    );
    if (!report.ok) {
      this.repositories.appointments.saveInternalState(
        record.value.internalState,
      );
      return report;
    }

    return ok({
      report: report.value,
      internalState: state.value,
      penaltyApplied: decision.value.penaltyApplied,
    });
  }
}
