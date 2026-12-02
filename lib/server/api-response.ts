import "server-only";
import { NextResponse } from "next/server";

export function apiResponse(
  body: unknown,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function apiError(
  message: string,
  status: number
) {
  return apiResponse({ message }, status);
}

export function backendError(status: number) {
  switch (status) {
    case 400:
      return apiError("Invalid request details", 400);
    case 401:
      return apiError("Invalid credentials or expired session", 401);
    case 403:
      return apiError("Access denied", 403);
    case 404:
      return apiError("Resource not found", 404);
    case 409:
      return apiError("Request conflicts with existing data", 409);
    case 429:
      return apiError("Too many requests. Try again later.", 429);
    default:
      return apiError("Backend service unavailable", 502);
  }
}

export async function readJson(
  request: Request,
  maxBytes = 16384
): Promise<Record<string, unknown> | null> {
  const contentType =
    request.headers.get("content-type") ?? "";

  if (
    contentType.split(";")[0].trim().toLowerCase() !==
    "application/json"
  ) {
    return null;
  }

  const length = request.headers.get("content-length");

  if (
    length !== null &&
    (!/^\d+$/.test(length) || Number(length) > maxBytes)
  ) {
    return null;
  }

  if (!request.body) {
    return null;
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });

  let total = 0;
  let text = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      total += value.byteLength;

      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }

      text += decoder.decode(value, { stream: true });
    }

    text += decoder.decode();

    const value: unknown = JSON.parse(text);

    if (
      !value ||
      typeof value !== "object" ||
      Array.isArray(value)
    ) {
      return null;
    }

    return value as Record<string, unknown>;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export function validPassword(
  value: unknown,
  minimum = 1
): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length >= minimum &&
    new TextEncoder().encode(value).length <= 72
  );
}
