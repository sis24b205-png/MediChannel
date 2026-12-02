import { backendRequest } from "@/lib/server/backend";
import { setSessionToken } from "@/lib/server/session";
import { isTrustedOrigin } from "@/lib/server/csrf";
import { isUserRole } from "@/lib/auth-types";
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

  const body = await readJson(request);

  if (!body) {
    return apiError("Invalid JSON request", 400);
  }

  const { email, password } = body;

  if (
    typeof email !== "string" ||
    !email.trim() ||
    email.length > 254 ||
    !validPassword(password)
  ) {
    return apiError("Invalid email or password", 400);
  }

  try {
    const response = await backendRequest("/api/auth/login", {
      method: "POST",
      body: {
        email: email.trim(),
        password,
      },
    });

    if (!response.ok) {
      return backendError(response.status);
    }

    const result = await response.json();

    if (
      typeof result.accessToken !== "string" ||
      result.accessToken.length > 3500 ||
      !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(
        result.accessToken
      ) ||
      !isUserRole(result.role) ||
      !Number.isSafeInteger(result.expiresIn) ||
      result.expiresIn <= 0 ||
      typeof result.mustChangePassword !== "boolean"
    ) {
      return apiError("Invalid authentication response", 502);
    }

    await setSessionToken(
      result.accessToken,
      result.expiresIn
    );

    return apiResponse({
      role: result.role,
      expiresIn: Math.min(result.expiresIn, 900),
      mustChangePassword: result.mustChangePassword,
    });
  } catch {
    return apiError("Authentication service unavailable", 502);
  }
}
