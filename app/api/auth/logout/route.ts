import { clearSessionToken } from "@/lib/server/session";
import { isTrustedOrigin } from "@/lib/server/csrf";
import {
  apiResponse,
  apiError,
} from "@/lib/server/api-response";

export async function POST(request: Request) {
  if (!isTrustedOrigin(request)) {
    return apiError("Untrusted request origin", 403);
  }

  await clearSessionToken();

  return apiResponse({
    message: "Logout successful",
  });
}
