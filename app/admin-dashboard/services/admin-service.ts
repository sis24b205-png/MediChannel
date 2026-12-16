import { protectedRequest, apiRequest } from "@/lib/api-client";
import type { Page, Staff, User } from "../types";

export async function getAdminUsers(signal: AbortSignal): Promise<User[]> {
  const users: User[] = [];
  let page = 0;

  while (true) {
    const result = await protectedRequest<Page>(
      `admin/users?page=${page}&size=100`,
      { signal }
    );

    users.push(...result.content);

    if (result.last || page + 1 >= result.totalPages) break;
    page++;
  }

  return users;
}

export function createStaff(
  role: "DOCTOR" | "MANAGER",
  body: object
) {
  return protectedRequest<Staff>(
    `admin/users/${role === "DOCTOR" ? "doctors" : "managers"}`,
    { method: "POST", body }
  );
}

export function updateUserStatus(userId: number, active: boolean) {
  return protectedRequest<User>(
    `admin/users/${userId}/status`,
    { method: "PATCH", body: { active } }
  );
}

export function resetStaffPassword(
  userId: number,
  temporaryPassword: string
) {
  return protectedRequest(
    `admin/users/${userId}/reset-password`,
    { method: "POST", body: { temporaryPassword } }
  );
}

export function logoutAdmin() {
  return apiRequest("/api/auth/logout", {
    method: "POST",
    body: {},
  });
}