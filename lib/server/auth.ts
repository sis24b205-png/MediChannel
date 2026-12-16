import "server-only";

import { redirect } from "next/navigation";
import { backendRequest } from "@/lib/server/backend";
import { getSessionToken } from "@/lib/server/session";
import {
  dashboardRoutes,
  isUserRole,
  type UserRole,
} from "@/lib/auth-types";

export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
}

export async function getCurrentUser():
  Promise<AuthenticatedUser | null> {

  const token = await getSessionToken();

  if (!token) {
    return null;
  }

  try {
    const response = await backendRequest(
      "/api/auth/me",
      { token }
    );

    if (!response.ok) {
      return null;
    }

    const result = await response.json();

    if (
      typeof result.userId !== "string" ||
      !/^[0-9]+$/.test(result.userId) ||
      !Array.isArray(result.roles) ||
      result.roles.length !== 1 ||
      !isUserRole(result.roles[0])
    ) {
      return null;
    }

    return {
      userId: result.userId,
      role: result.roles[0],
    };
  } catch {
    return null;
  }
}

export async function requireUser():
  Promise<AuthenticatedUser> {

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function requireRole(
  allowedRoles: readonly UserRole[]
): Promise<AuthenticatedUser> {

  const user = await requireUser();

  if (!allowedRoles.includes(user.role)) {
    redirect(dashboardRoutes[user.role]);
  }

  return user;
}