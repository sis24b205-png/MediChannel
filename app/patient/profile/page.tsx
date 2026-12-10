"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type UserProfile = {
  name?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  role?: string;
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const token =
          localStorage.getItem("accessToken") ||
          localStorage.getItem("token");

        if (!token) {
          setError("Please login to view your profile.");
          return;
        }

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/auth/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load profile.");
        }

        const data = await response.json();
        setProfile(data);
      } catch {
        setError("Could not load your profile. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  const displayName =
    profile?.fullName || profile?.name || "Patient";

  const initials = displayName
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-[#102A56] font-semibold">
          Loading profile...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-5">
        <p className="text-red-600 mb-4">{error}</p>
        <Link
          href="/login"
          className="rounded-xl bg-[#102A56] px-6 py-3 text-white"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#F4F7FC] px-4 py-8 md:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-8">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-[#526783] hover:text-[#102A56]"
          >
            ← Back to Dashboard
          </Link>

          <h1 className="mt-5 text-3xl font-bold text-[#102A56]">
            My Profile
          </h1>

          <p className="mt-2 text-slate-500">
            View your personal account information.
          </p>
        </div>

        {/* Profile Card */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

          {/* Navy Banner */}
          <div className="h-36 bg-gradient-to-r from-[#102A56] to-[#28518A]" />

          <div className="px-6 pb-8 md:px-10">

            {/* Avatar */}
            <div className="-mt-14 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-5">
                <div className="flex h-28 w-28 items-center justify-center rounded-3xl border-4 border-white bg-[#E8EFFA] text-3xl font-bold text-[#102A56] shadow-md">
                  {initials}
                </div>

                <div className="pb-2">
                  <h2 className="text-2xl font-bold text-[#102A56]">
                    {displayName}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Patient Account
                  </p>
                </div>
              </div>

              <span className="mb-2 w-fit rounded-full bg-green-50 px-4 py-2 text-sm font-semibold text-green-700">
                ● Account Active
              </span>
            </div>

            {/* Information */}
            <div className="mt-10">
              <h3 className="text-lg font-bold text-[#102A56]">
                Personal Information
              </h3>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">

                <div className="rounded-2xl bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">Full Name</p>
                  <p className="mt-2 font-semibold text-[#102A56]">
                    {displayName}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">Email Address</p>
                  <p className="mt-2 break-all font-semibold text-[#102A56]">
                    {profile?.email || "Not available"}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">Phone Number</p>
                  <p className="mt-2 font-semibold text-[#102A56]">
                    {profile?.phone || "Not available"}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">Account Role</p>
                  <p className="mt-2 font-semibold text-[#102A56]">
                    {profile?.role || "CUSTOMER"}
                  </p>
                </div>

              </div>
            </div>

            {/* Account Section */}
            <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50 p-5">
              <h3 className="font-bold text-[#102A56]">
                Account Information
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Your profile information is retrieved from your
                MediChannel account.
              </p>
            </div>

            {/* Actions */}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/appointments"
                className="rounded-xl bg-[#102A56] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1C4075]"
              >
                My Appointments
              </Link>

              <Link
                href="/patient/dashboard"
                className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#102A56] transition hover:bg-slate-50"
              >
                Dashboard
              </Link>
            </div>

          </div>
        </div>
      </div>
    </main>
  );
}