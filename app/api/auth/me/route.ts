import { backendRequest } from "@/lib/server/backend";
import {
  getSessionToken,
  clearSessionToken,
} from "@/lib/server/session";
import { isUserRole } from "@/lib/auth-types";
import {
  apiResponse,
  apiError,
  backendError,
} from "@/lib/server/api-response";

export async function GET() {
  const token = await getSessionToken();

  if (!token) {
    return apiError("Authentication required", 401);
  }

  try {
    const response = await backendRequest("/api/auth/me", {
      token,
    });

    if (response.status === 401) {
      await clearSessionToken();
      return apiError("Session expired or invalid", 401);
    }

    if (!response.ok) {
      return backendError(response.status);
    }

    const result = await response.json();

    if (
      typeof result.userId !== "string" ||
      !/^[0-9]+$/.test(result.userId) ||
      !Array.isArray(result.roles) ||
      result.roles.length !== 1 ||
      !result.roles.every(isUserRole)
    ) {
      return apiError("Invalid user response", 502);
    }

    return apiResponse({
      userId: result.userId,
      roles: result.roles,
    });
  } catch {
    return apiError("Session verification unavailable", 502);
  }
}
