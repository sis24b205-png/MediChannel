import { backendRequest } from "@/lib/server/backend";
import {
  getSessionToken,
  clearSessionToken,
} from "@/lib/server/session";
import { isTrustedOrigin } from "@/lib/server/csrf";
import { isAllowedEndpoint } from "@/lib/server/api-allowlist";
import {
  apiResponse,
  apiError,
  backendError,
  readJson,
} from "@/lib/server/api-response";

type Method = "GET" | "POST" | "PUT" | "PATCH";

type Context = {
  params: Promise<{ path: string[] }>;
};

async function handle(
  request: Request,
  context: Context,
  method: Method
): Promise<Response> {
  const { path } = await context.params;

  if (!isAllowedEndpoint(method, path)) {
    return apiError("API endpoint not allowed", 404);
  }

  if (
    method !== "GET" &&
    !isTrustedOrigin(request)
  ) {
    return apiError("Untrusted request origin", 403);
  }

  const token = await getSessionToken();

  if (!token) {
    return apiError("Authentication required", 401);
  }

  const query = new URL(request.url).searchParams;
  const queryString = query.toString();

  if (queryString.length > 2048) {
    return apiError("Query parameters too large", 400);
  }

  const endpoint =
    "/api/" +
    path.join("/") +
    (queryString ? `?${queryString}` : "");

  let body: Record<string, unknown> | undefined;

  if (method !== "GET" && request.body !== null) {
    const parsed = await readJson(request, 65536);

    if (!parsed) {
      return apiError(
        "Invalid or oversized JSON request",
        400
      );
    }

    body = parsed;
  }

  try {
    const response = await backendRequest(endpoint, {
      method,
      token,
      body,
    });

    if (response.status === 401) {
      await clearSessionToken();

      return apiError(
        "Session expired or invalid",
        401
      );
    }

    if (!response.ok) {
      return backendError(response.status);
    }

    if (response.status === 204) {
      return new Response(null, {
        status: 204,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const contentType =
      response.headers.get("content-type") ?? "";

    if (
      !contentType.toLowerCase().includes("application/json")
    ) {
      return apiError(
        "Unexpected backend response",
        502
      );
    }

    const result: unknown = await response.json();

    return apiResponse(result, response.status);
  } catch {
    return apiError("Backend service unavailable", 502);
  }
}

export async function GET(
  request: Request,
  context: Context
) {
  return handle(request, context, "GET");
}

export async function POST(
  request: Request,
  context: Context
) {
  return handle(request, context, "POST");
}

export async function PUT(
  request: Request,
  context: Context
) {
  return handle(request, context, "PUT");
}

export async function PATCH(
  request: Request,
  context: Context
) {
  return handle(request, context, "PATCH");
}
