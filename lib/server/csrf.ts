import "server-only";

export function isTrustedOrigin(request: Request): boolean {
  const configuredOrigin = process.env.APP_ORIGIN;

  if (!configuredOrigin) {
    return false;
  }

  const requestOrigin = request.headers.get("origin");

  if (!requestOrigin) {
    return false;
  }

  try {
    return requestOrigin === new URL(configuredOrigin).origin;
  } catch {
    return false;
  }
}
