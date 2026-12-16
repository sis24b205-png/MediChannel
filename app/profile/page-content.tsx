"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest, protectedRequest } from "@/lib/api-client";

interface CustomerProfile {
  patientId: number;
  userId: number;
  fullName: string;
  nic: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string;
  address: string;
}

const emptyProfile = {
  fullName: "",
  nic: "",
  dob: "",
  gender: "",
  phone: "",
  email: "",
  address: "",
};

function toProfileForm(profile: CustomerProfile) {
  return {
    fullName: profile.fullName ?? "",
    nic: profile.nic ?? "",
    dob: profile.dateOfBirth ?? "",
    gender: profile.gender ?? "",
    phone: profile.phone ?? "",
    email: profile.email ?? "",
    address: profile.address ?? "",
  };
}
function MediChannelLogo() {
  return (
    <svg viewBox="0 0 100 100" className="h-12 w-12" fill="none">
      <path
        d="M50 87 C40 78 9 55 9 33 C9 15 31 7 50 29 C69 7 91 15 91 33 C91 55 60 78 50 87Z"
        stroke="#102A56"
        strokeWidth="6"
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

export default function ProfilePage() {
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const router = useRouter();

const [form, setForm] = useState(emptyProfile);
const [originalForm, setOriginalForm] = useState(emptyProfile);
const [patientId, setPatientId] = useState<number | null>(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState("");
const [saving, setSaving] = useState(false);
const [changingPassword, setChangingPassword] = useState(false);

useEffect(() => {
  let active = true;

  async function loadProfile() {
    try {
      const data = await protectedRequest<CustomerProfile>(
        "customer/profile"
      );

      if (!active) return;

      const profileForm = toProfileForm(data);

      setPatientId(data.patientId);
      setForm(profileForm);
      setOriginalForm(profileForm);
    } catch (err) {
      if (active) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load profile"
        );
      }
    } finally {
      if (active) setLoading(false);
    }
  }

  void loadProfile();

  return () => {
    active = false;
  };
}, []);

const initials =
  form.fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name[0].toUpperCase())
    .join("") || "P";

  const [passwords, setPasswords] = useState({
    current: "",
    newPassword: "",
    confirm: "",
  });

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSave() {
  if (loading || saving || patientId === null) return;

  setError("");
  setSaved(false);

  if (
    !form.fullName.trim() ||
    !form.gender ||
    !form.phone.trim() ||
    !form.address.trim()
  ) {
    setError("Please fill in all required fields.");
    return;
  }

  if (!/^07[0-9]{8}$/.test(form.phone.trim())) {
    setError("Please enter a valid Sri Lankan phone number.");
    return;
  }

  setSaving(true);

  try {
    const data = await protectedRequest<CustomerProfile>(
      "customer/profile",
      {
        method: "PUT",
        body: {
          fullName: form.fullName.trim(),
          gender: form.gender.toUpperCase(),
          phone: form.phone.trim(),
          address: form.address.trim(),
        },
      }
    );

    const updatedForm = toProfileForm(data);

    setForm(updatedForm);
    setOriginalForm(updatedForm);
    setPatientId(data.patientId);
    setEditing(false);
    setSaved(true);

    setTimeout(() => setSaved(false), 3000);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to update profile"
    );
  } finally {
    setSaving(false);
  }
}

  async function handlePasswordChange() {
  if (changingPassword) return;

  setError("");
  setSaved(false);

  if (
    !passwords.current ||
    !passwords.newPassword ||
    !passwords.confirm
  ) {
    setError("Please fill in all password fields.");
    return;
  }

  if (
    passwords.newPassword.length < 8 ||
    passwords.newPassword.length > 72 ||
    !/[A-Za-z]/.test(passwords.newPassword) ||
    !/[0-9]/.test(passwords.newPassword) ||
    !/[^A-Za-z0-9\s]/.test(passwords.newPassword)
  ) {
    setError(
      "Password must contain 8-72 characters, including a letter, a number and a special character."
    );
    return;
  }

  if (passwords.newPassword !== passwords.confirm) {
    setError("New passwords do not match.");
    return;
  }

  if (passwords.current === passwords.newPassword) {
    setError("New password must be different from current password.");
    return;
  }

  setChangingPassword(true);

  try {
    await apiRequest<{
      message: string;
      requiresLogin: boolean;
    }>("/api/auth/change-password", {
      method: "POST",
      body: {
        currentPassword: passwords.current,
        newPassword: passwords.newPassword,
      },
    });

    setPasswords({
      current: "",
      newPassword: "",
      confirm: "",
    });

    alert("Password changed successfully. Please login again.");

    router.replace("/login");
    router.refresh();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to change password"
    );
  } finally {
    setChangingPassword(false);
  }
}
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3">
          <Link href="/" className="flex items-center gap-2">
            <MediChannelLogo />
            <div>
              <h1 className="text-xl font-extrabold text-[#102A56]">
                MediChannel
              </h1>
              <p className="text-xs text-slate-500">
                Lanka Care Hospital
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
            <Link href="/" className="hover:text-blue-700">Home</Link>
            <Link href="/doctors" className="hover:text-blue-700">Find Doctors</Link>
            <Link href="/appointments" className="hover:text-blue-700">My Appointments</Link>
            <Link href="/queue" className="hover:text-blue-700">Live Queue</Link>
            <Link href="/dashboard" className="hover:text-blue-700">Dashboard</Link>
          </nav>

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-[#102A56]">
            {initials}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8">
        {/* Page Heading */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold text-blue-700">
            PATIENT ACCOUNT
          </p>
          <h2 className="text-3xl font-extrabold text-[#102A56]">
            My Profile
          </h2>
          <p className="mt-2 text-slate-500">
            Manage your personal information and account settings.
          </p>
        </div>

        {loading && (
        <div className="mb-4 rounded-lg bg-blue-50 p-4 text-blue-700">
          Loading your profile...
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-4 text-red-700"
        >
          {error}
        </div>
      )}

        {saved && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">
            ✓ Your profile changes have been saved successfully.
          </div>
        )}

        <div className="grid gap-7 lg:grid-cols-3">
          {/* Left Profile Card */}
          <div className="space-y-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="h-28 bg-gradient-to-r from-[#102A56] to-blue-700" />

              <div className="-mt-12 px-6 pb-6">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-blue-100 text-3xl font-extrabold text-[#102A56] shadow">
                  {initials}
                </div>

                <h3 className="mt-4 text-xl font-bold text-[#102A56]">
                  {form.fullName}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Patient Account
                </p>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Patient ID</span>
                    <span className="font-semibold text-[#102A56]">{patientId ?? "—"}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Links */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 font-bold text-[#102A56]">
                Quick Links
              </h3>

              <div className="space-y-2">
                <Link href="/dashboard" className="flex items-center justify-between rounded-xl p-3 text-sm font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700">
                  Dashboard <span>→</span>
                </Link>
                <Link href="/appointments" className="flex items-center justify-between rounded-xl p-3 text-sm font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700">
                  My Appointments <span>→</span>
                </Link>
                <Link href="/doctors" className="flex items-center justify-between rounded-xl p-3 text-sm font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700">
                  Find Doctors <span>→</span>
                </Link>
                <Link href="/queue" className="flex items-center justify-between rounded-xl p-3 text-sm font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700">
                  Live Queue Status <span>→</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Right Content */}
          <div className="space-y-6 lg:col-span-2">
            {/* Personal Information */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold text-[#102A56]">
                    Personal Information
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Your personal details and contact information.
                  </p>
                </div>

                <button
                 onClick={() => {
                  if (editing) {
                    setForm(originalForm);
                  }

                  setEditing(!editing);
                  setSaved(false);
                  setError("");
                }}
disabled={loading || saving || patientId === null}
                  className="rounded-xl border border-blue-200 px-4 py-2 text-sm font-bold text-blue-700 hover:bg-blue-50"
                >
                  {editing ? "Cancel Editing" : "✎ Edit Profile"}
                </button>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Full Name
                  </label>
                  <input
                    name="fullName"
                    value={form.fullName}
                    onChange={handleChange}
                    disabled={!editing}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:text-slate-600"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    NIC Number
                  </label>
                  <input
                    name="nic"
                    value={form.nic}
                    onChange={handleChange}
                    disabled={true}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:text-slate-600"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    name="dob"
                    value={form.dob}
                    onChange={handleChange}
                    disabled={true}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:text-slate-600"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Gender
                  </label>
                  <select
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                    disabled={!editing}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:text-slate-600"
                  >
                    <option value="">Select Gender</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Phone Number
                  </label>
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    disabled={!editing}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:text-slate-600"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    disabled={true}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:text-slate-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Home Address
                  </label>
                  <input
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    disabled={!editing}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:text-slate-600"
                  />
                </div>
              </div>

              {editing && (
                <div className="mt-6 flex justify-end">
                  <button
                    onClick={handleSave}
                    disabled={loading || saving || patientId === null}
                    className="rounded-xl bg-[#102A56] px-7 py-3 text-sm font-bold text-white shadow-md hover:bg-blue-800"
                  >
                    Save Changes
                  </button>
                </div>
              )}
            </section>

            {/* Change Password */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-xl font-bold text-[#102A56]">
                Change Password
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Update your account password to keep your account secure.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={passwords.current}
                    onChange={(e) =>
                      setPasswords({ ...passwords, current: e.target.value })
                    }
                    placeholder="Enter current password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    New Password
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={passwords.newPassword}
                    onChange={(e) =>
                      setPasswords({ ...passwords, newPassword: e.target.value })
                    }
                    placeholder="Enter new password (minimum 8 characters)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Confirm New Password
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={passwords.confirm}
                    onChange={(e) =>
                      setPasswords({ ...passwords, confirm: e.target.value })
                    }
                    placeholder="Re-enter new password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={showPassword}
                    onChange={(e) => setShowPassword(e.target.checked)}
                    className="h-4 w-4 accent-blue-700"
                  />
                  Show passwords
                </label>

                <button
                  onClick={handlePasswordChange}
                  disabled={changingPassword || loading || patientId === null}
                  className="rounded-xl bg-[#102A56] px-6 py-3 text-sm font-bold text-white hover:bg-blue-800"
                >
                  Update Password
                </button>
              </div>
            </section>

            {/* Privacy Notice */}
            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
              <div className="flex gap-3">
                <span className="text-2xl">🔒</span>
                <div>
                  <h4 className="font-bold text-[#102A56]">
                    Your Information is Protected
                  </h4>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    MediChannel is designed to protect your personal and
                    medical information. Your account details should only be
                    accessible to authorised users.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-12 bg-[#102A56] px-5 py-6 text-center text-sm text-blue-100">
        © 2026 MediChannel – Lanka Care Hospital. All rights reserved.
      </footer>
    </div>
  );
}