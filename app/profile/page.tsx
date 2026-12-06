"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type CustomerProfile = {
  patientId: number;
  userId: number;
  fullName: string;
  nic: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string;
  address: string;
};

type ProfileForm = {
  fullName: string;
  gender: string;
  phone: string;
  address: string;
};

type PasswordForm = {
  current: string;
  newPassword: string;
  confirm: string;
};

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
  const [profile, setProfile] = useState<CustomerProfile | null>(null);

  const [form, setForm] = useState<ProfileForm>({
    fullName: "",
    gender: "",
    phone: "",
    address: "",
  });

  const [passwords, setPasswords] = useState<PasswordForm>({
    current: "",
    newPassword: "",
    confirm: "",
  });

  const [editing, setEditing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");

  async function loadProfile() {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest<CustomerProfile>(
        "/api/customer/profile"
      );

      setProfile(data);
      setForm({
        fullName: data.fullName ?? "",
        gender: data.gender ?? "",
        phone: data.phone ?? "",
        address: data.address ?? "",
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your profile."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProfile();
  }, []);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSave() {
    if (!form.fullName.trim() || !form.gender || !form.phone.trim() || !form.address.trim()) {
      setError("Please fill in all editable profile fields.");
      return;
    }

    if (!/^07[0-9]{8}$/.test(form.phone)) {
      setError("Enter a valid Sri Lankan mobile number (07XXXXXXXX).");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const updated = await apiRequest<CustomerProfile>(
        "/api/customer/profile",
        {
          method: "PUT",
          body: JSON.stringify(form),
        }
      );

      setProfile(updated);
      setForm({
        fullName: updated.fullName ?? "",
        gender: updated.gender ?? "",
        phone: updated.phone ?? "",
        address: updated.address ?? "",
      });

      setEditing(false);
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange() {
    setPasswordMessage("");
    setError("");

    if (
      !passwords.current ||
      !passwords.newPassword ||
      !passwords.confirm
    ) {
      setPasswordMessage("Please fill in all password fields.");
      return;
    }

    if (passwords.newPassword.length < 8) {
      setPasswordMessage("Password must contain at least 8 characters.");
      return;
    }

    if (
      !/[A-Za-z]/.test(passwords.newPassword) ||
      !/[0-9]/.test(passwords.newPassword) ||
      !/[^A-Za-z0-9\s]/.test(passwords.newPassword)
    ) {
      setPasswordMessage(
        "Password must contain letters, numbers and a special character."
      );
      return;
    }

    if (passwords.newPassword !== passwords.confirm) {
      setPasswordMessage("New passwords do not match.");
      return;
    }

    try {
      setChangingPassword(true);

      await apiRequest("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: passwords.current,
          newPassword: passwords.newPassword,
        }),
      });

      setPasswordMessage("Password changed successfully!");
      setPasswords({
        current: "",
        newPassword: "",
        confirm: "",
      });
    } catch (err) {
      setPasswordMessage(
        err instanceof Error
          ? err.message
          : "Password change failed."
      );
    } finally {
      setChangingPassword(false);
    }
  }

  const initials = profile?.fullName
    ? profile.fullName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
    : "P";

  return (
    <div className="min-h-screen bg-slate-50">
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
            <Link href="/my-appointments" className="hover:text-blue-700">My Appointments</Link>
            <Link href="/queue" className="hover:text-blue-700">Live Queue</Link>
            <Link href="/dashboard" className="hover:text-blue-700">Dashboard</Link>
          </nav>

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-[#102A56]">
            {initials}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8">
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

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-600">
            Loading your profile...
          </div>
        ) : error && !profile ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
            <p className="font-semibold text-red-700">{error}</p>
            <button
              onClick={() => void loadProfile()}
              className="mt-4 rounded-xl bg-[#102A56] px-5 py-2 text-sm font-bold text-white"
            >
              Try Again
            </button>
          </div>
        ) : profile ? (
          <>
            {error && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">
                {success}
              </div>
            )}

            <div className="grid gap-7 lg:grid-cols-3">
              <div className="space-y-6">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="h-28 bg-gradient-to-r from-[#102A56] to-blue-700" />

                  <div className="-mt-12 px-6 pb-6">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-blue-100 text-3xl font-extrabold text-[#102A56] shadow">
                      {initials}
                    </div>

                    <h3 className="mt-4 text-xl font-bold text-[#102A56]">
                      {profile.fullName}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Patient Account
                    </p>

                    <div className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm">
                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">Patient ID</span>
                        <span className="font-semibold text-[#102A56]">
                          {profile.patientId}
                        </span>
                      </div>
                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">User ID</span>
                        <span className="font-semibold text-slate-700">
                          {profile.userId}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="mb-4 font-bold text-[#102A56]">
                    Quick Links
                  </h3>

                  <div className="space-y-2">
                    <Link href="/dashboard" className="block rounded-xl p-3 text-sm font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700">
                      Dashboard →
                    </Link>
                    <Link href="/my-appointments" className="block rounded-xl p-3 text-sm font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700">
                      My Appointments →
                    </Link>
                    <Link href="/doctors" className="block rounded-xl p-3 text-sm font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700">
                      Find Doctors →
                    </Link>
                    <Link href="/queue" className="block rounded-xl p-3 text-sm font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700">
                      Live Queue Status →
                    </Link>
                  </div>
                </div>
              </div>

              <div className="space-y-6 lg:col-span-2">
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
                          setForm({
                            fullName: profile.fullName ?? "",
                            gender: profile.gender ?? "",
                            phone: profile.phone ?? "",
                            address: profile.address ?? "",
                          });
                        }
                        setEditing(!editing);
                        setError("");
                        setSuccess("");
                      }}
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
                        value={profile.nic ?? ""}
                        disabled
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-600"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Date of Birth
                      </label>
                      <input
                        type="date"
                        value={profile.dateOfBirth ?? ""}
                        disabled
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-600"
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
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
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
                        placeholder="07XXXXXXXX"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:text-slate-600"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={profile.email ?? ""}
                        disabled
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-600"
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
                        onClick={() => void handleSave()}
                        disabled={saving}
                        className="rounded-xl bg-[#102A56] px-7 py-3 text-sm font-bold text-white shadow-md hover:bg-blue-800 disabled:opacity-60"
                      >
                        {saving ? "Saving..." : "Save Changes"}
                      </button>
                    </div>
                  )}
                </section>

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
                        type={showPassword ? "text" : "password"}
                        value={passwords.current}
                        onChange={(e) =>
                          setPasswords({
                            ...passwords,
                            current: e.target.value,
                          })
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
                          setPasswords({
                            ...passwords,
                            newPassword: e.target.value,
                          })
                        }
                        placeholder="Letters, numbers and special character"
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
                          setPasswords({
                            ...passwords,
                            confirm: e.target.value,
                          })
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

                    {passwordMessage && (
                      <p className={`text-sm font-semibold ${
                        passwordMessage.includes("successfully")
                          ? "text-green-700"
                          : "text-red-600"
                      }`}>
                        {passwordMessage}
                      </p>
                    )}

                    <button
                      onClick={() => void handlePasswordChange()}
                      disabled={changingPassword}
                      className="rounded-xl bg-[#102A56] px-6 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60"
                    >
                      {changingPassword ? "Updating..." : "Update Password"}
                    </button>
                  </div>
                </section>

                <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
                  <div className="flex gap-3">
                    <span className="text-2xl">🔒</span>
                    <div>
                      <h4 className="font-bold text-[#102A56]">
                        Your Information is Protected
                      </h4>
                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        MediChannel is designed to protect your personal and
                        medical information. Your account details should only
                        be accessible to authorised users.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </main>

      <footer className="mt-12 bg-[#102A56] px-5 py-6 text-center text-sm text-blue-100">
        © 2026 MediChannel – Lanka Care Hospital. All rights reserved.
      </footer>
    </div>
  );
}