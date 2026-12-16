"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { apiRequest, ApiError } from "@/lib/api-client";

export default function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading || success) return;

    setError("");

    if (!currentPassword) {
      setError("Enter your current password.");
      return;
    }

    if (
      newPassword.length < 12 ||
      new TextEncoder().encode(newPassword).length > 72 ||
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword) ||
      !/[^A-Za-z0-9\s]/.test(newPassword)
    ) {
      setError(
        "Use 12 or more characters, uppercase, lowercase, number and special character. Maximum 72 bytes."
      );
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password must be different from current password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await apiRequest<{
        message: string;
        requiresLogin: boolean;
      }>("/api/auth/change-password", {
        method: "POST",
        body: {
          currentPassword,
          newPassword,
        },
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError("Authentication failed. Check your current password or sign in again.");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to change password."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-blue-200 px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F1F6FF] px-5 py-10">

      <section className="w-full max-w-lg rounded-3xl border border-blue-100 bg-white p-8 shadow-xl">

        <div className="mb-7 text-center">
          <h1 className="text-3xl font-extrabold text-[#102A56]">
            Medi<span className="text-blue-600">Channel</span>
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Lanka Care Hospital
          </p>
        </div>

        <h2 className="text-2xl font-bold text-[#102A56]">
          Change Password
        </h2>

        {success ? (
          <div className="mt-6 space-y-5">

            <p role="status" className="rounded-xl bg-green-50 p-4 text-green-800">
              Password changed successfully.
              Please sign in using your new password.
            </p>

            <button
              type="button"
              onClick={() => window.location.replace("/login")}
              className="w-full rounded-xl bg-[#102A56] py-3 font-bold text-white"
            >
              Go to Login
            </button>

          </div>
        ) : (
          <>
            <p className="mb-6 mt-2 text-sm text-slate-600">
              For your account security, please update your password.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">

              <label className="block">
                <span className="mb-2 block font-semibold text-[#102A56]">
                  Current Password
                </span>

                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  maxLength={72}
                  disabled={loading}
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="mb-2 block font-semibold text-[#102A56]">
                  New Password
                </span>

                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={72}
                  disabled={loading}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="mb-2 block font-semibold text-[#102A56]">
                  Confirm New Password
                </span>

                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  maxLength={72}
                  disabled={loading}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  className={inputClass}
                />
              </label>

              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={e => setShowPassword(e.target.checked)}
                />
                Show passwords
              </label>

              <div className="rounded-xl bg-blue-50 p-4 text-sm text-slate-700">
                Use at least 12 characters, including uppercase,
                lowercase, a number and a special character.
              </div>

              {error && (
                <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#102A56] py-4 font-bold text-white disabled:opacity-50"
              >
                {loading ? "Changing password..." : "Change Password"}
              </button>

              <Link
                href="/login"
                className="block text-center text-sm font-semibold text-blue-600"
              >
                Back to Login
              </Link>

            </form>
          </>
        )}
      </section>
    </main>
  );
}
