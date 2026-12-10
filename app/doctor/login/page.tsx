"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

type LoginResponse = {
  accessToken?: string;
  token?: string;
  role?: string;
  mustChangePassword?: boolean;
  user?: {
    role?: string;
  };
};

function MediChannelLogo() {
  return (
    <svg viewBox="0 0 100 100" className="h-14 w-14" fill="none">
      <path
        d="M50 87 C40 78 9 55 9 33 C9 15 31 7 50 29 C69 7 91 15 91 33 C91 55 60 78 50 87Z"
        stroke="#102A56"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 51 H31 L40 39 L49 67 L58 32 L66 51 H77"
        stroke="#2563EB"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M75 15 V31 M67 23 H83"
        stroke="#2563EB"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function getTokenRole(token: string): string {
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    );

    const roles = Array.isArray(payload.roles)
      ? payload.roles
      : Array.isArray(payload.authorities)
      ? payload.authorities
      : [];

    return String(
      payload.role ||
      payload.authority ||
      roles[0] ||
      ""
    ).toUpperCase();
  } catch {
    return "";
  }
}

export default function DoctorLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [changePasswordMode, setChangePasswordMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const result = await apiRequest<LoginResponse>(
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      const token = result.accessToken || result.token;

      if (!token) {
        throw new Error("Login response does not contain an access token.");
      }

      const role = String(
        result.role ||
        result.user?.role ||
        getTokenRole(token)
      ).toUpperCase();

      const isDoctor =
        role === "DOCTOR" ||
        role === "ROLE_DOCTOR" ||
        role === "ROLE_DOCTOR_USER";

      if (!isDoctor) {
        throw new Error("This account is not registered as a Doctor.");
      }

      // Save token so the authenticated password-change API can use it.
      localStorage.setItem("accessToken", token);
      localStorage.setItem("role", "DOCTOR");

      if (result.mustChangePassword === true) {
        setCurrentPassword(password);
        setChangePasswordMode(true);
        setSuccess("Please create a new password to continue.");
        return;
      }

      router.replace("/doctor/dashboard");
    } catch (err) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("role");

      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleChangePassword(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 72) {
      setError("Password must contain between 8 and 72 characters.");
      return;
    }

    if (
      !/[A-Za-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword) ||
      !/[^A-Za-z0-9\s]/.test(newPassword)
    ) {
      setError(
        "Password must contain a letter, a number and a special character."
      );
      return;
    }

    if (newPassword === currentPassword) {
      setError("New password must be different from current password.");
      return;
    }

    setLoading(true);

    try {
      await apiRequest<{ message?: string }>(
        "/api/auth/change-password",
        {
          method: "POST",
          body: JSON.stringify({
            currentPassword,
            newPassword,
          }),
        }
      );

      setSuccess("Password changed successfully!");

      setPassword("");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      router.replace("/doctor/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Password change failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#061C48] via-[#102A56] to-[#164A91] px-5 py-10">

      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl">

        {/* Left Section */}
        <div className="grid md:grid-cols-2">

          <div className="flex flex-col justify-center bg-gradient-to-br from-[#061C48] to-[#164A91] p-9 text-white md:p-12">

            <div className="mb-10 flex items-center gap-3">
              <div className="rounded-2xl bg-white p-2">
                <MediChannelLogo />
              </div>

              <div>
                <h1 className="text-2xl font-extrabold">
                  MediChannel
                </h1>
                <p className="text-sm text-blue-200">
                  Lanka Care Hospital
                </p>
              </div>
            </div>

            <p className="text-sm font-bold uppercase tracking-widest text-blue-300">
              Doctor Portal
            </p>

            <h2 className="mt-4 text-4xl font-extrabold leading-tight">
              {changePasswordMode ? (
                <>Secure Your Account</>
              ) : (
                <>Welcome Back,<br />Doctor!</>
              )}
            </h2>

            <p className="mt-5 leading-7 text-blue-100">
              {changePasswordMode
                ? "Create a new secure password to access your doctor workspace."
                : "Access your doctor workspace, manage patient appointments and monitor your daily sessions through MediChannel."}
            </p>

            <div className="mt-10 rounded-2xl border border-white/20 bg-white/10 p-5">
              <p className="text-lg font-bold">
                Your Healthcare Workspace
              </p>
              <p className="mt-2 text-sm leading-6 text-blue-100">
                Manage your appointments and provide better patient care with MediChannel.
              </p>
            </div>
          </div>

          {/* Right Section */}
          <div className="flex flex-col justify-center p-8 md:p-12">

            <div className="mb-8">
              <span className="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-blue-700">
                {changePasswordMode ? "Account Security" : "Doctor Login"}
              </span>

              <h2 className="mt-5 text-3xl font-extrabold text-[#102A56]">
                {changePasswordMode ? "Change Password" : "Sign In"}
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                {changePasswordMode
                  ? "You must change your temporary password before continuing."
                  : "Enter your doctor account details to continue."}
              </p>
            </div>

            {!changePasswordMode ? (
              <form onSubmit={handleLogin} className="space-y-5">

                <div>
                  <label className="mb-2 block text-sm font-bold text-[#102A56]">
                    Email Address
                  </label>

                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="doctor@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-[#102A56]">
                    Temporary Password
                  </label>

                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-20 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-blue-700"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-[#102A56] py-4 font-bold text-white shadow-lg shadow-blue-900/15 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Signing In..." : "Login as Doctor"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-5">

                <div>
                  <label className="mb-2 block text-sm font-bold text-[#102A56]">
                    Current Temporary Password
                  </label>

                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    placeholder="Enter current password"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-[#102A56]">
                    New Password
                  </label>

                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-20 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />

                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-blue-700"
                    >
                      {showNewPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    Minimum 8 characters, including a letter, number and special character.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-[#102A56]">
                    Confirm New Password
                  </label>

                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-[#102A56] py-4 font-bold text-white shadow-lg shadow-blue-900/15 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Changing Password..." : "Change Password"}
                </button>
              </form>
            )}

            {error && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                {success}
              </div>
            )}

            {!changePasswordMode && (
              <div className="mt-7 border-t border-slate-100 pt-6 text-center">
                <Link
                  href="/login"
                  className="text-sm font-semibold text-blue-700 hover:text-blue-900"
                >
                  ← Back to Main Login
                </Link>
              </div>
            )}

            <p className="mt-8 text-center text-xs text-slate-400">
              © 2026 MediChannel - Lanka Care Hospital
            </p>

          </div>
        </div>
      </div>
    </main>
  );
}