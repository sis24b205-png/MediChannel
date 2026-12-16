import { apiRequest, protectedRequest } from "@/lib/api-client";

import type {
  DashboardProfile,
  DashboardAppointment,
  DashboardQueue,
  DashboardNotificationCount,
} from "../types";

export function getDashboardProfile(signal: AbortSignal) {
  return protectedRequest<DashboardProfile>(
    "customer/profile", { signal }
  );
}

export function getDashboardAppointments(signal: AbortSignal) {
  return protectedRequest<DashboardAppointment[]>(
    "customer/appointments", { signal }
  );
}

export function getUnreadCount(signal: AbortSignal) {
  return protectedRequest<DashboardNotificationCount>(
    "customer/notifications/unread-count", { signal }
  );
}

export function getDashboardQueue(id: number, signal: AbortSignal) {
  return protectedRequest<DashboardQueue>(
    `customer/appointments/${id}/queue`, { signal }
  );
}

export function logoutPatient() {
  return apiRequest("/api/auth/logout", {
    method: "POST",
  });
}