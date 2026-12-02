import "server-only";

type BackendMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE";

interface BackendOptions {
  method?: BackendMethod;
  body?: unknown;
  token?: string;
}

function getBackendUrl(): string {
  const value = process.env.BACKEND_API_URL;

  if (!value) {
    throw new Error("BACKEND_API_URL is not configured");
  }

  const url = new URL(value);

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  ) {
    throw new Error("Invalid backend URL");
  }

  const localBackend =
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1";

  if (url.protocol !== "https:" && !localBackend) {
    throw new Error("Remote backend must use HTTPS");
  }

  return url.origin;
}

export async function backendRequest(
  path: string,
  options: BackendOptions = {}
): Promise<Response> {
  if (
    !path.startsWith("/api/") ||
    path.includes("\\") ||
    path.includes("#") ||
    path.includes("..")
  ) {
    throw new Error("Invalid backend API path");
  }

  const base = getBackendUrl();
  const url = new URL(path, base);

  if (
    url.origin !== base ||
    !url.pathname.startsWith("/api/")
  ) {
    throw new Error("Invalid backend API destination");
  }

  const headers = new Headers({
    Accept: "application/json",
  });

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if (options.token) {
    headers.set(
      "Authorization",
      `Bearer ${options.token}`
    );
  }

  return fetch(url, {
    method: options.method ?? "GET",
    headers,
    body:
      options.body === undefined
        ? undefined
        : JSON.stringify(options.body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
}
