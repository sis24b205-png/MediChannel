export type UserRole =
  | "CUSTOMER"
  | "DOCTOR"
  | "MANAGER"
  | "ADMIN";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  nic: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string;
  address: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface SessionUser {
  userId: string;
  roles: UserRole[];
}

export interface LoginResult {
  role: UserRole;
  expiresIn: number;
  mustChangePassword: boolean;
}

export const dashboardRoutes: Record<UserRole, string> = {
  CUSTOMER: "/dashboard",
  DOCTOR: "/doctor-dashboard",
  MANAGER: "/manager-dashboard",
  ADMIN: "/admin-dashboard",
};

export function isUserRole(value: unknown): value is UserRole {
  return (
    value === "CUSTOMER" ||
    value === "DOCTOR" ||
    value === "MANAGER" ||
    value === "ADMIN"
  );
}
