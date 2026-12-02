import { backendRequest } from "@/lib/server/backend";
import {
  getSessionToken,
  clearSessionToken,
} from "@/lib/server/session";
import { isTrustedOrigin } from "@/lib/server/csrf";
import {
  apiResponse,
  apiError,
  backendError,
  readJson,
  validPassword,
} from "@/lib/server/api-response";

export async function POST(request: Request) {
  if (!isTrustedOrigin(request)) {
    return apiError("Untrusted request origin", 403);
  }

  const token = await getSessionToken();

  if (!token) {
    return apiError("Authentication required", 401);
  }

  const body = await readJson(request);

  if (!body) {
    return apiError("Invalid JSON request", 400);
  }

  const { currentPassword, newPassword } = body;

  if (
    !validPassword(currentPassword) ||
    !validPassword(newPassword, 8) ||
    !/[A-Za-z]/.test(newPassword) ||
    !/[0-9]/.test(newPassword) ||
    !/[^A-Za-z0-9\s]/.test(newPassword) ||
    currentPassword === newPassword
  ) {
    return apiError("Invalid password details", 400);
  }

  try {
    const response = await backendRequest(
      "/api/auth/change-password",
      {
        method: "POST",
        token,
        body: {
          currentPassword,
          newPassword,
        },
      }
    );

    if (!response.ok) {
      return backendError(response.status);
    }

    await clearSessionToken();

    return apiResponse({
      message: "Password changed successfully",
      requiresLogin: true,
    });
  } catch {
    return apiError("Password change service unavailable", 502);
  }
}
