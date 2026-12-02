import "server-only";

const rules: Record<string, string[]> = {
  GET: [
    "admin/users",
    "admin/users/:id",

    "customer/profile",
    "customer/specialisations",
    "customer/doctors",
    "customer/doctors/:id",
    "customer/sessions",
    "customer/appointments",
    "customer/appointments/:id",
    "customer/appointments/:id/queue",
    "customer/appointments/:id/feedback",
    "customer/consultations",
    "customer/consultations/:id",
    "customer/consultations/:id/room",
    "customer/consultations/:id/messages",
    "customer/notices",
    "customer/notifications",
    "customer/notifications/unread-count",

    "doctor/profile",
    "doctor/sessions",
    "doctor/sessions/today",
    "doctor/sessions/:id",
    "doctor/sessions/:id/appointments",
    "doctor/sessions/:id/queue",
    "doctor/appointments/:id",
    "doctor/appointments/:id/consultation",
    "doctor/consultations/:id/room",
    "doctor/consultations/:id/messages",

    "manager/dashboard",
    "manager/dashboard/summary",
    "manager/dashboard/appointments/daily",
    "manager/dashboard/appointments/by-type",
    "manager/dashboard/no-show",
    "manager/dashboard/revenue",
    "manager/dashboard/top-doctors",
    "manager/dashboard/ratings",
    "manager/dashboard/sessions/today",
    "manager/doctors",
    "manager/doctors/:id",
    "manager/feedback",
    "manager/feedback/:id",
    "manager/notices",
    "manager/notices/:id",
    "manager/reception/appointments",
    "manager/reception/appointments/:id/payment",
    "manager/rooms",
    "manager/rooms/:id",
    "manager/sessions",
    "manager/sessions/:id",
    "manager/specialisations",
    "manager/specialisations/:id",
  ],

  POST: [
    "admin/users/doctors",
    "admin/users/managers",
    "admin/users/:id/reset-password",

    "customer/appointments",
    "customer/appointments/:id/cancel",
    "customer/appointments/:id/feedback",
    "customer/consultations/:id/messages",

    "doctor/sessions/:id/start",
    "doctor/sessions/:id/call-next",
    "doctor/sessions/:id/end",
    "doctor/appointments/:id/complete",
    "doctor/appointments/:id/no-show",
    "doctor/consultations/:id/messages",

    "manager/notices",
    "manager/rooms",
    "manager/sessions",
    "manager/sessions/:id/cancel",
    "manager/specialisations",
    "manager/reception/walk-in",
  ],

  PUT: [
    "customer/profile",
    "doctor/appointments/:id/consultation",
    "manager/doctors/:id",
    "manager/notices/:id",
    "manager/rooms/:id",
    "manager/sessions/:id",
    "manager/specialisations/:id",
  ],

  PATCH: [
    "admin/users/:id/status",

    "customer/notifications/:id/read",
    "customer/notifications/read-all",

    "manager/feedback/:id/moderation",
    "manager/notices/:id/publish",
    "manager/notices/:id/archive",
    "manager/reception/appointments/:id/payment",
    "manager/reception/appointments/:id/check-in",
    "manager/rooms/:id/status",
    "manager/sessions/:id/status",
    "manager/sessions/:id/delay",
    "manager/specialisations/:id/status",
  ],
};

export function isAllowedEndpoint(
  method: string,
  segments: string[]
): boolean {
  if (
    segments.length === 0 ||
    segments.length > 8 ||
    segments.some(
      (segment) => !/^[a-z0-9-]+$/.test(segment)
    )
  ) {
    return false;
  }

  return (rules[method] ?? []).some((rule) => {
    const parts = rule.split("/");

    return (
      parts.length === segments.length &&
      parts.every((part, index) =>
        part === ":id"
          ? /^[1-9][0-9]{0,18}$/.test(segments[index])
          : part === segments[index]
      )
    );
  });
}
