"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type LoginResponse = {
  accessToken: string;
  role: string;
  mustChangePassword?: boolean;
};

/* SAME MEDICHANNEL LOGO AS PATIENT LOGIN */

function MedicalLogo() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white shadow-lg">
        <svg
          viewBox="0 0 100 100"
          className="h-14 w-14"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="MediChannel Heart Medical Logo"
        >
          <path
            d="M50 87 L13 52 C-4 33 13 7 35 14 C43 16 48 23 50 28 C55 17 67 10 80 16 C100 25 98 44 83 59 Z"
            fill="#102A56"
          />

          <path
            d="M40 33H60M50 23V43"
            stroke="white"
            strokeWidth="7"
            strokeLinecap="round"
          />

          <path
            d="M12 49H34L43 34L53 65L64 43L71 50H91"
            stroke="#60C7F2"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          <path
            d="M20 75C30 83 41 90 50 96C61 87 73 78 82 68"
            stroke="#2563EB"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </div>

      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Medi<span className="text-[#60C7F2]">Channel</span>
        </h1>

        <p className="text-xs font-semibold tracking-[1.5px] text-blue-100">
          LANKA CARE HOSPITAL
        </p>
      </div>
    </div>
  );
}

/* ADMIN LOGIN PAGE */

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const data = await apiRequest<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      if (data.role?.toUpperCase() !== "ADMIN") {
        setError("Access denied. Administrator account required.");
        return;
      }

      localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("role", data.role);

      if (data.mustChangePassword) {
        setCurrentPassword(password);
        setChangingPassword(true);
        setSuccess("Please change your temporary password to continue.");
      } else {
        router.push("/admin/dashboard");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign in."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleChangePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please complete all password fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 72) {
      setError("Password must contain 8 to 72 characters.");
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

    setLoading(true);

    try {
      await apiRequest("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      setSuccess("Password changed successfully. Redirecting...");

      setTimeout(() => {
        router.push("/admin/dashboard");
      }, 1200);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to change password."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#edf3fa] flex items-center justify-center p-3 md:p-6">

      <div className="w-full max-w-6xl grid md:grid-cols-2 overflow-hidden rounded-3xl bg-white shadow-2xl">

        {/* LEFT PANEL */}

        <section className="bg-gradient-to-br from-[#102a56] via-[#123c79] to-[#0879bd] text-white p-7 md:p-9 flex flex-col">

          <Link href="/" className="mb-8 inline-block">
            <MedicalLogo />
          </Link>

          <div className="mb-6">
            <p className="text-xs font-bold tracking-[3px] text-blue-200 mb-3">
              ADMINISTRATOR PORTAL
            </p>

            <h2 className="text-3xl md:text-4xl font-bold leading-tight mb-4">
              Your Secure
              <span className="block text-[#67c8ff]">
                Administration Portal
              </span>
            </h2>

            <p className="text-sm md:text-base text-blue-100 leading-6">
              Manage hospital users, doctor accounts, appointments
              and daily operations through the MediChannel
              administration system.
            </p>
          </div>

          <div className="mt-2 overflow-hidden rounded-2xl border border-white/20 shadow-xl">
            <img
              src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1100&q=85"
              alt="Modern hospital interior"
              className="w-full h-44 md:h-52 object-cover"
            />
          </div>

          <p className="text-xs text-blue-200 mt-3">
            Quality Healthcare • Trusted Management • Better Care
          </p>

          <p className="text-xs text-blue-200 mt-6 border-t border-white/20 pt-4">
            MediChannel | Lanka Care Hospital © 2026
          </p>
        </section>

        {/* RIGHT PANEL */}

        <section className="bg-white px-7 py-7 md:px-12 md:py-8 flex flex-col justify-center">

          <div className="mb-5">

            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-3">
              <svg
                viewBox="0 0 24 24"
                className="w-7 h-7"
                fill="none"
                stroke="#102a56"
                strokeWidth="1.8"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
                <path d="M19 4h4M21 2v4" />
              </svg>
            </div>

            <p className="text-xs font-bold tracking-[2px] text-blue-600 mb-2">
              ADMIN ACCESS
            </p>

            <h2 className="text-2xl md:text-3xl font-bold text-[#102a56]">
              {changingPassword
                ? "Change Your Password"
                : "Administrator Sign In"}
            </h2>

            <p className="text-sm text-gray-500 mt-2 leading-6">
              {changingPassword
                ? "Create a new secure password to access the Admin Portal."
                : "Sign in securely to manage hospital users, doctors, appointments and system operations."}
            </p>
          </div>

          {!changingPassword ? (
            <form onSubmit={handleLogin} className="space-y-4">

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Administrator Email
                </label>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter administrator email"
                  autoComplete="username"
                  required
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-gray-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Password
                </label>

                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter administrator password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 pr-20 text-gray-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#102a56]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#102a56] py-3.5 font-bold text-white shadow-md hover:bg-[#194477] disabled:opacity-60"
              >
                {loading ? "Signing In..." : "Sign In to Admin Portal"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-4">

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Current Temporary Password
                </label>

                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-gray-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  New Password
                </label>

                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  required
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-gray-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Confirm New Password
                </label>

                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  required
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-gray-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <p className="text-xs text-gray-500">
                Password must be 8–72 characters and include a letter,
                a number and a special character.
              </p>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#102a56] py-3.5 font-bold text-white shadow-md hover:bg-[#194477] disabled:opacity-60"
              >
                {loading ? "Changing Password..." : "Change Password"}
              </button>
            </form>
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {success}
            </div>
          )}

          <div className="mt-5 text-center">
            <Link
              href="/patient/login"
              className="text-sm font-semibold text-[#102a56] hover:text-blue-600"
            >
              ← Back to Patient Login
            </Link>
          </div>

          <p className="text-center text-xs text-gray-400 mt-5">
            Secure Administrator Access
          </p>

          <p className="text-center text-xs text-gray-400 mt-2">
            MediChannel | Lanka Care Hospital © 2026
          </p>
        </section>
      </div>
    </main>
  );
}