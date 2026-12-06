"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type StaffUser = {
  userId: number;
  email: string;
  role: "CUSTOMER" | "DOCTOR" | "MANAGER" | "ADMIN";
  active: boolean;
  mustChangePassword: boolean;
  failedLoginAttempts: number;
  createdAt: string;
};

type UsersResponse = {
  content?: StaffUser[];
};

export default function AdminDashboard() {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [role, setRole] = useState<"DOCTOR" | "MANAGER">("DOCTOR");

  const [email, setEmail] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState("");

  const [fullName, setFullName] = useState("");
  const [slmcRegistrationNumber, setSlmcRegistrationNumber] = useState("");
  const [specialisationId, setSpecialisationId] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [consultationFee, setConsultationFee] = useState("");
  const [bio, setBio] = useState("");

  async function loadUsers() {
    setLoading(true);
    setError("");

    try {
      const result = await apiRequest<StaffUser[] | UsersResponse>(
        "/api/admin/users?page=0&size=100"
      );

      const list = Array.isArray(result) ? result : result.content ?? [];
      setUsers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load users.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (role === "DOCTOR") {
        if (
          !fullName.trim() ||
          !slmcRegistrationNumber.trim() ||
          !specialisationId ||
          !qualifications.trim() ||
          !consultationFee
        ) {
          throw new Error("Please complete all required doctor fields.");
        }

        await apiRequest("/api/admin/users/doctors", {
          method: "POST",
          body: JSON.stringify({
            email,
            temporaryPassword,
            fullName,
            slmcRegistrationNumber,
            specialisationId: Number(specialisationId),
            qualifications,
            consultationFee: Number(consultationFee),
            bio,
          }),
        });
      } else {
        await apiRequest("/api/admin/users/managers", {
          method: "POST",
          body: JSON.stringify({
            email,
            temporaryPassword,
          }),
        });
      }

      setMessage(`${role} account created successfully.`);
      setEmail("");
      setTemporaryPassword("");
      setFullName("");
      setSlmcRegistrationNumber("");
      setSpecialisationId("");
      setQualifications("");
      setConsultationFee("");
      setBio("");

      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Account creation failed.");
    } finally {
      setSaving(false);
    }
  }

  const customers = users.filter((u) => u.role === "CUSTOMER").length;
  const doctors = users.filter((u) => u.role === "DOCTOR").length;
  const managers = users.filter((u) => u.role === "MANAGER").length;
  const admins = users.filter((u) => u.role === "ADMIN").length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-[#102A56] px-6 py-5 text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">MediChannel</h1>
            <p className="text-sm text-blue-200">Lanka Care Hospital</p>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-blue-300 px-4 py-2 text-sm hover:bg-blue-800"
          >
            Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-5 py-8">
        <div>
          <h2 className="text-3xl font-bold text-[#102A56]">
            Admin Dashboard
          </h2>
          <p className="mt-1 text-slate-500">
            Manage MediChannel hospital accounts.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
            {message}
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Customers", count: customers },
            { label: "Doctors", count: doctors },
            { label: "Managers", count: managers },
            { label: "Administrators", count: admins },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <p className="text-sm text-slate-500">{item.label}</p>
              <p className="mt-2 text-3xl font-bold text-[#102A56]">
                {item.count}
              </p>
            </div>
          ))}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h3 className="text-xl font-bold text-[#102A56]">
              Create Staff Account
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Create Doctor or Manager accounts through the backend.
            </p>
          </div>

          <form onSubmit={createAccount} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Account Role
              </label>
              <select
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as "DOCTOR" | "MANAGER")
                }
                className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-600"
              >
                <option value="DOCTOR">Doctor</option>
                <option value="MANAGER">Manager</option>
              </select>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-600"
                  placeholder="staff@medichannel.com"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Temporary Password
                </label>
                <input
                  type="password"
                  required
                  minLength={12}
                  maxLength={72}
                  value={temporaryPassword}
                  onChange={(e) => setTemporaryPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-600"
                  placeholder="Minimum 12 characters"
                />
              </div>
            </div>

            {role === "DOCTOR" && (
              <div className="space-y-5 rounded-lg bg-slate-50 p-5">
                <h4 className="font-bold text-[#102A56]">
                  Doctor Information
                </h4>

                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Full Name
                    </label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 p-3"
                      placeholder="Dr. Sarah Williams"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      SLMC Registration Number
                    </label>
                    <input
                      required
                      value={slmcRegistrationNumber}
                      onChange={(e) =>
                        setSlmcRegistrationNumber(e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 p-3"
                      placeholder="SLMC 12345"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Specialisation ID
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      value={specialisationId}
                      onChange={(e) => setSpecialisationId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 p-3"
                      placeholder="Enter existing database ID"
                    />
                    <p className="mt-1 text-xs text-slate-500">
                      Enter an existing specialisation ID from your database.
                    </p>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Qualifications
                    </label>
                    <input
                      required
                      value={qualifications}
                      onChange={(e) => setQualifications(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 p-3"
                      placeholder="MBBS, MD"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Consultation Fee (LKR)
                    </label>
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 p-3"
                      placeholder="3500"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Doctor Bio
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-slate-300 p-3"
                    placeholder="Short doctor description..."
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#102A56] px-6 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Creating..." : "Create Account"}
            </button>
          </form>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 p-6">
            <div>
              <h3 className="text-xl font-bold text-[#102A56]">
                User Management
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Accounts retrieved from the MediChannel backend.
              </p>
            </div>

            <button
              onClick={loadUsers}
              disabled={loading}
              className="rounded-lg bg-[#102A56] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {loading ? "Loading..." : "Refresh Users"}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="px-5 py-4">User ID</th>
                  <th className="px-5 py-4">Email</th>
                  <th className="px-5 py-4">Role</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Password Change</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.userId} className="border-t border-slate-100">
                    <td className="px-5 py-4">{user.userId}</td>
                    <td className="px-5 py-4">{user.email}</td>
                    <td className="px-5 py-4 font-medium">{user.role}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          user.active
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {user.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {user.mustChangePassword ? "Required" : "Completed"}
                    </td>
                  </tr>
                ))}

                {!loading && users.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-8 text-center text-slate-500"
                    >
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}