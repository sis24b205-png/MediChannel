"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type Patient = {
  userId: number;
  email: string;
  role: string;
  active: boolean;
  mustChangePassword: boolean;
  createdAt: string;
};

type PatientPage = {
  content: Patient[];
  totalElements: number;
  totalPages: number;
  number: number;
};

function MediChannelLogo() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1">
        <svg viewBox="0 0 100 100" className="h-10 w-10">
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
        <h1 className="text-xl font-extrabold tracking-tight text-white">
          Medi<span className="text-[#60C7F2]">Channel</span>
        </h1>
        <p className="text-[9px] font-semibold tracking-[2px] text-blue-200">
          LANKA CARE HOSPITAL
        </p>
      </div>
    </div>
  );
}

export default function AdminPatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  async function loadPatients() {
    try {
      setLoading(true);
      setError("");

      const result = await apiRequest<PatientPage>(
        `/api/admin/users?role=CUSTOMER&page=${page}&size=10`
      );

      setPatients(result.content ?? []);
      setTotal(result.totalElements ?? 0);
      setTotalPages(result.totalPages ?? 0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load patients"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPatients();
  }, [page]);

  const filteredPatients = patients.filter((patient) =>
    patient.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F3F6FC] text-slate-800">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside className="hidden w-64 flex-shrink-0 flex-col bg-[#102A56] text-white md:flex">

          <Link
            href="/admin/dashboard"
            className="border-b border-white/10 px-6 py-7"
          >
            <MediChannelLogo />
          </Link>

          <div className="px-6 pb-3 pt-8 text-[10px] font-bold tracking-[3px] text-blue-300">
            ADMIN WORKSPACE
          </div>

          <nav className="flex-1 space-y-2 px-4">
            <Link
              href="/admin/dashboard"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-blue-100 transition hover:bg-white/10"
            >
              <span>▦</span> Dashboard
            </Link>

            <Link
              href="/admin/patients"
              className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#102A56] shadow-lg"
            >
              <span>♙</span> Patients
            </Link>

            <Link
              href="/admin/dashboard"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-blue-100 transition hover:bg-white/10"
            >
              <span>⚕</span> Doctors
            </Link>

            <Link
              href="/admin/dashboard"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-blue-100 transition hover:bg-white/10"
            >
              <span>♧</span> Managers
            </Link>

            <Link
              href="/admin/dashboard"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-blue-100 transition hover:bg-white/10"
            >
              <span>▣</span> Appointments
            </Link>

            <Link
              href="/admin/dashboard"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-blue-100 transition hover:bg-white/10"
            >
              <span>▤</span> Reports
            </Link>
          </nav>

          <div className="m-4 rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs font-semibold text-white">
              Lanka Care Hospital
            </p>
            <p className="mt-1 text-[11px] text-blue-200">
              MediChannel Administration
            </p>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1">

          {/* TOP HEADER */}
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-5 shadow-sm md:px-9">
            <div>
              <p className="text-[11px] font-bold tracking-[3px] text-blue-700">
                LANKA CARE HOSPITAL
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#102A56]">
                Administration
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-bold text-[#102A56]">
                  Administrator
                </p>
                <p className="text-xs text-slate-500">
                  System Admin
                </p>
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#102A56] text-lg font-bold text-white shadow-md">
                A
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-7xl space-y-7 p-5 md:p-9">

            {/* PAGE TITLE */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Link href="/admin/dashboard" className="hover:text-blue-700">
                    Admin
                  </Link>
                  <span>/</span>
                  <span className="font-semibold text-blue-700">
                    Patients
                  </span>
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight text-[#102A56]">
                  Patients Management
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                  Manage and monitor registered hospital patients.
                </p>
              </div>

              <button
                onClick={loadPatients}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl bg-[#102A56] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-900/15 transition hover:bg-blue-900 disabled:opacity-50"
              >
                <span>↻</span>
                {loading ? "Refreshing..." : "Refresh Patients"}
              </button>
            </div>

            {/* WELCOME BANNER */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#102A56] via-[#164A91] to-[#1689D8] p-7 text-white shadow-xl md:p-9">
              <div className="relative z-10 max-w-xl">
                <p className="text-xs font-bold tracking-[3px] text-blue-200">
                  PATIENT CARE MANAGEMENT
                </p>

                <h2 className="mt-4 text-3xl font-extrabold md:text-4xl">
                  Patients First.
                  <br />
                  Better Healthcare.
                </h2>

                <p className="mt-4 text-sm leading-6 text-blue-100">
                  View registered patients and monitor their account
                  information through the MediChannel administration system.
                </p>
              </div>

              <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full border-[35px] border-white/10" />
              <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full border-[25px] border-white/10" />

              <div className="absolute right-12 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-3xl border border-white/20 bg-white/10 p-8 backdrop-blur-sm lg:flex">
                <svg viewBox="0 0 100 100" className="h-24 w-24" fill="none">
                  <path
                    d="M50 87S12 65 12 35C12 16 35 8 50 29C65 8 88 16 88 35C88 65 50 87 50 87Z"
                    stroke="white"
                    strokeWidth="5"
                  />
                  <path
                    d="M50 30V62M34 46H66"
                    stroke="white"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </section>

            {/* STATISTICS */}
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      Total Registered Patients
                    </p>
                    <h3 className="mt-3 text-4xl font-extrabold text-[#102A56]">
                      {loading ? "..." : total}
                    </h3>
                    <p className="mt-2 text-xs text-slate-400">
                      All customer accounts
                    </p>
                  </div>

                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl text-blue-700">
                    ♙
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-cyan-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      Patients in This Page
                    </p>
                    <h3 className="mt-3 text-4xl font-extrabold text-cyan-700">
                      {loading ? "..." : patients.length}
                    </h3>
                    <p className="mt-2 text-xs text-slate-400">
                      Current page records
                    </p>
                  </div>

                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-2xl text-cyan-700">
                    ▤
                  </div>
                </div>
              </div>
            </section>

            {/* PATIENT TABLE */}
            <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-6 md:p-7">
                <div>
                  <h2 className="text-xl font-bold text-[#102A56]">
                    Registered Patients
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Patient account information
                  </p>
                </div>

                <div className="relative w-full sm:max-w-xs">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    ⌕
                  </span>
                  <input
                    type="text"
                    placeholder="Search patient email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </div>
              </div>

              {loading ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-700" />
                  <p className="mt-4 text-sm text-slate-500">
                    Loading patient information...
                  </p>
                </div>
              ) : error ? (
                <div className="mx-6 my-8 rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
                  <div className="text-3xl text-red-500">!</div>
                  <p className="mt-2 font-semibold text-red-700">
                    Unable to load patients
                  </p>
                  <p className="mt-2 text-sm text-red-600">{error}</p>

                  <button
                    onClick={loadPatients}
                    className="mt-4 rounded-lg bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700"
                  >
                    Try Again
                  </button>

                  <p className="mt-3 text-xs text-red-500">
                    If you see 401, sign in again using your Admin account.
                  </p>
                </div>
              ) : filteredPatients.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl text-blue-700">
                    ♙
                  </div>
                  <h3 className="mt-4 font-bold text-[#102A56]">
                    No Patients Found
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    No matching patient records are available.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead>
                      <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                        <th className="px-6 py-5">Patient ID</th>
                        <th className="px-6 py-5">Email Address</th>
                        <th className="px-6 py-5">Role</th>
                        <th className="px-6 py-5">Account Status</th>
                        <th className="px-6 py-5">Registered Date</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredPatients.map((patient) => (
                        <tr
                          key={patient.userId}
                          className="border-t border-slate-100 transition hover:bg-blue-50/40"
                        >
                          <td className="px-6 py-5 font-bold text-[#102A56]">
                            #{patient.userId}
                          </td>

                          <td className="px-6 py-5 font-medium text-slate-700">
                            {patient.email}
                          </td>

                          <td className="px-6 py-5">
                            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                              {patient.role}
                            </span>
                          </td>

                          <td className="px-6 py-5">
                            <span
                              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
                                patient.active
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-red-50 text-red-700"
                              }`}
                            >
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  patient.active
                                    ? "bg-emerald-500"
                                    : "bg-red-500"
                                }`}
                              />
                              {patient.active ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td className="px-6 py-5 text-slate-500">
                            {patient.createdAt
                              ? new Date(patient.createdAt).toLocaleDateString()
                              : "N/A"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* PAGINATION */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-5">
                <p className="text-xs text-slate-500">
                  Total patients:{" "}
                  <strong className="text-[#102A56]">{total}</strong>
                </p>

                <div className="flex items-center gap-3">
                  <button
                    disabled={page === 0 || loading}
                    onClick={() => setPage((p) => p - 1)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <span className="text-xs font-medium text-slate-500">
                    Page {page + 1} of {Math.max(totalPages, 1)}
                  </span>

                  <button
                    disabled={page + 1 >= totalPages || loading}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>

            <footer className="pb-5 text-center text-xs text-slate-400">
              © 2026 MediChannel · Lanka Care Hospital
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}