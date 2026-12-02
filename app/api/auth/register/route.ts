import { backendRequest } from "@/lib/server/backend";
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

  const body = await readJson(request);

  if (!body) {
    return apiError("Invalid JSON request", 400);
  }

  const {
    fullName,
    nic,
    dateOfBirth,
    gender,
    phone,
    email,
    address,
    password,
  } = body;

  if (
    typeof fullName !== "string" ||
    !fullName.trim() ||
    fullName.length > 150 ||
    typeof nic !== "string" ||
    !/^([0-9]{9}[VX]|[0-9]{12})$/i.test(nic) ||
    typeof dateOfBirth !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ||
    typeof gender !== "string" ||
    !["MALE", "FEMALE", "OTHER"].includes(gender) ||
    typeof phone !== "string" ||
    !/^07[0-9]{8}$/.test(phone) ||
    typeof email !== "string" ||
    !email.trim() ||
    email.length > 254 ||
    typeof address !== "string" ||
    !address.trim() ||
    address.length > 500 ||
    !validPassword(password, 8) ||
    !/[A-Za-z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[^A-Za-z0-9\s]/.test(password)
  ) {
    return apiError("Invalid registration details", 400);
  }

  try {
    const response = await backendRequest("/api/auth/register", {
      method: "POST",
      body: {
        fullName: fullName.trim(),
        nic: nic.toUpperCase(),
        dateOfBirth,
        gender,
        phone,
        email: email.trim(),
        address: address.trim(),
        password,
      },
    });

    if (!response.ok) {
      return backendError(response.status);
    }

    if (response.status !== 201) {
      return apiError("Unexpected registration response", 502);
    }

    return apiResponse({
      message: "Registration successful",
    }, 201);
  } catch {
    return apiError("Registration service unavailable", 502);
  }
}
