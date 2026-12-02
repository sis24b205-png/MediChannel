import "server-only";
import { cookies } from "next/headers";

const COOKIE_NAME = "medichannel_session";

export async function getSessionToken(): Promise<string | null> {
  const store = await cookies();

  return store.get(COOKIE_NAME)?.value ?? null;
}

export async function setSessionToken(
  token: string,
  expiresIn: number
): Promise<void> {
  if (
    !token ||
    !Number.isSafeInteger(expiresIn) ||
    expiresIn <= 0
  ) {
    throw new Error("Invalid session");
  }

  const store = await cookies();

  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.min(expiresIn, 900),
  });
}

export async function clearSessionToken(): Promise<void> {
  const store = await cookies();

  store.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
