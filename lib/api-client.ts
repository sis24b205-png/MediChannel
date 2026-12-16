type ApiMethod = "GET" | "POST" | "PUT" | "PATCH";

interface ApiOptions {
  method?: ApiMethod;
  body?: unknown;
  signal?: AbortSignal;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<T>(
  path: string,
  options: ApiOptions = {}
): Promise<T> {
  if (
    !path.startsWith("/api/") ||
    path.includes("\\") ||
    path.includes("#") ||
    path.includes("..")
  ) {
    throw new ApiError(400, "Invalid API path");
  }

  const url = new URL(path, window.location.origin);

  if (
    url.origin !== window.location.origin ||
    !url.pathname.startsWith("/api/")
  ) {
    throw new ApiError(400, "Invalid API destination");
  }

  const headers = new Headers({
    Accept: "application/json",
  });

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body:
        options.body === undefined
          ? undefined
          : JSON.stringify(options.body),
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      signal: options.signal,
    });
  } catch {
    throw new ApiError(
      0,
      "Unable to connect to MediChannel"
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let result: unknown;

  try {
    result = await response.json();
  } catch {
    throw new ApiError(
      response.status,
      "Invalid server response"
    );
  }

  if (!response.ok) {
    const message =
      result &&
      typeof result === "object" &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : "Request failed";

    throw new ApiError(response.status, message);
  }

  return result as T;
}

export async function protectedRequest<T>(
  path: string,
  options: ApiOptions = {}
): Promise<T> {
  try {
    return await apiRequest<T>(
      `/api/gateway/${path}`,
      options
    );
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 401 &&
      !options.signal?.aborted
    ) {
      if (window.location.pathname !== "/login") {
        window.location.replace("/login?reason=session-expired");
      }
    }

    throw error;
  }
}
