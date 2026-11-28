export const routes = {
  home: "/",
  barbers: "/barbers",
  barberProfile: (barberId: string) => `/barbers/${barberId}`,
  login: "/auth/login",
  verify: "/auth/verify",
  completeProfile: "/auth/complete-profile",
  historicalConfirmation: (appointmentId: string) =>
    `/appointments/${appointmentId}/confirm`,
  customer: {
    dashboard: "/customer/dashboard",
    book: (barberId: string) => `/customer/book/${barberId}`,
    appointments: "/customer/appointments",
    appointment: (appointmentId: string) =>
      `/customer/appointments/${appointmentId}`,
    reschedule: (appointmentId: string) =>
      `/customer/appointments/${appointmentId}/reschedule`,
    noShowResponse: (appointmentId: string) =>
      `/customer/appointments/${appointmentId}/no-show-response`,
    claims: "/customer/claims",
    profile: "/customer/profile",
    becomeABarber: "/customer/become-a-barber",
    applications: "/customer/barber-applications",
  },
  barber: {
    dashboard: "/barber/dashboard",
    calendar: "/barber/calendar",
    appointments: "/barber/appointments",
    newAppointment: "/barber/appointments/new",
    appointment: (appointmentId: string) =>
      `/barber/appointments/${appointmentId}`,
    services: "/barber/services",
    schedule: "/barber/schedule",
    blockedTimes: "/barber/blocked-times",
    profile: "/barber/profile",
  },
  admin: {
    dashboard: "/admin/dashboard",
    applications: "/admin/barber-applications",
    application: (applicationId: string) =>
      `/admin/barber-applications/${applicationId}`,
  },
  designSystem: "/dev/design-system",
  forbidden: "/403",
  notFound: "/404",
} as const;
