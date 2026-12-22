"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest } from "@/lib/api";

type Tab = "upcoming" | "completed" | "cancelled";

type Appointment = {
  appointmentId: number;
  sessionId: number;
  doctorId: number;
  doctorName: string;
  roomId: number | null;
  sessionType: string;
  appointmentNumber: number;
  bookingReference: string;
  reason: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string | null;
  bookedFee: number | string;
  estimatedTime: string | null;
  sessionStartsAt: string | null;
  cancelledAt: string | null;
  canCancel: boolean;
};

const tabs: { label: string; value: Tab }[] = [
  { label: "Upcoming", value: "upcoming" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
];

const UPCOMING_STATUSES = [
  "BOOKED",
  "ARRIVED",
  "IN_CONSULTATION",
];

function MedicalLogo() {
  return (
    <Link href="/patient/home" className="flex items-center gap-3">
      <div className="flex h-12 w-12 items-center justify-center">
        <svg viewBox="0 0 100 100" className="h-12 w-12">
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
        <h1 className="text-xl font-extrabold tracking-tight text-[#102A56]">
          Medi<span className="text-[#2471C8]">Channel</span>
        </h1>
        <p className="text-[9px] font-semibold tracking-[2px] text-gray-500">
          LANKA CARE HOSPITAL
        </p>
      </div>
    </Link>
  );
}

function CalendarIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
    >
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7 3v4M17 3v4M3 10h18M12 13v5M9.5 15.5h5" />
    </svg>
  );
}

function DoctorIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-7 w-7"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0M12 15v4M10 17h4" />
    </svg>
  );
}

function formatDate(value: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-LK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleTimeString("en-LK", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatFee(value: number | string) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) return "Not available";

  return `LKR ${amount.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getStatusLabel(status: string) {
  switch (status) {
    case "BOOKED":
      return "Booked";
    case "ARRIVED":
      return "Arrived";
    case "IN_CONSULTATION":
      return "In Consultation";
    case "COMPLETED":
      return "Completed";
    case "CANCELLED":
      return "Cancelled";
    case "NO_SHOW":
      return "No Show";
    default:
      return status.replaceAll("_", " ");
  }
}

export default function AppointmentsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("upcoming");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelingId, setCancelingId] = useState<number | null>(null);
  const [cancelMessage, setCancelMessage] = useState("");

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest<Appointment[]>(
        "/api/customer/appointments"
      );

      setAppointments(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load appointments."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const upcomingAppointments = useMemo(
    () =>
      appointments.filter((appointment) =>
        UPCOMING_STATUSES.includes(appointment.status)
      ),
    [appointments]
  );

  const completedAppointments = useMemo(
    () =>
      appointments.filter(
        (appointment) => appointment.status === "COMPLETED"
      ),
    [appointments]
  );

  const cancelledAppointments = useMemo(
    () =>
      appointments.filter(
        (appointment) => appointment.status === "CANCELLED"
      ),
    [appointments]
  );

  const visibleAppointments =
    activeTab === "upcoming"
      ? upcomingAppointments
      : activeTab === "completed"
      ? completedAppointments
      : cancelledAppointments;

  async function handleCancel(appointmentId: number) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this appointment?"
    );

    if (!confirmed) return;

    setCancelingId(appointmentId);
    setError("");
    setCancelMessage("");

    try {
      const updatedAppointment = await apiRequest<Appointment>(
        `/api/customer/appointments/${appointmentId}/cancel`,
        {
          method: "POST",
        }
      );

      setAppointments((previous) =>
        previous.map((appointment) =>
          appointment.appointmentId === appointmentId
            ? updatedAppointment
            : appointment
        )
      );

      setCancelMessage("Appointment cancelled successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to cancel appointment."
      );
    } finally {
      setCancelingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-[#102a56]">
      {/* HEADER */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-9">
          <MedicalLogo />

          <Link
            href="/patient/dashboard"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold transition hover:bg-slate-50"
          >
            ← Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-5 py-9 md:px-9">
        {/* PAGE TITLE */}
        <section className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-semibold text-blue-600">
              PATIENT PORTAL / APPOINTMENTS
            </p>

            <h2 className="mt-2 text-3xl font-extrabold md:text-4xl">
              My Appointments
            </h2>

            <p className="mt-3 text-sm text-slate-500">
              Manage your hospital visits and appointment history.
            </p>
          </div>

          <Link
            href="/patient/book-appointment"
            className="flex items-center gap-2 rounded-xl bg-[#102a56] px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-[#17477f]"
          >
            <CalendarIcon />
            Book New Appointment
          </Link>
        </section>

        {/* SUMMARY CARDS */}
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-500">
                Upcoming
              </p>
              <span className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <CalendarIcon />
              </span>
            </div>

            <h3 className="mt-4 text-3xl font-extrabold">
              {loading ? "—" : upcomingAppointments.length}
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Scheduled visits
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-500">
                Completed
              </p>
              <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                ✓
              </span>
            </div>

            <h3 className="mt-4 text-3xl font-extrabold">
              {loading ? "—" : completedAppointments.length}
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Previous visits
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-500">
                Cancelled
              </p>
              <span className="rounded-xl bg-red-50 p-3 text-red-600">
                ×
              </span>
            </div>

            <h3 className="mt-4 text-3xl font-extrabold">
              {loading ? "—" : cancelledAppointments.length}
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Cancelled visits
            </p>
          </div>
        </section>

        {/* APPOINTMENT LIST */}
        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 pt-6">
            <h3 className="text-xl font-extrabold">
              Appointment History
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              View and manage all your appointments.
            </p>

            <div className="mt-6 flex flex-wrap gap-7">
              {tabs.map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => setActiveTab(tab.value)}
                  className={`border-b-2 pb-4 text-sm font-bold transition ${
                    activeTab === tab.value
                      ? "border-[#17477f] text-[#17477f]"
                      : "border-transparent text-slate-400 hover:text-[#102a56]"
                  }`}
                >
                  {tab.label}

                  {!loading && (
                    <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs">
                      {tab.value === "upcoming"
                        ? upcomingAppointments.length
                        : tab.value === "completed"
                        ? completedAppointments.length
                        : cancelledAppointments.length}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="px-6 py-8">
            {/* SUCCESS MESSAGE */}
            {cancelMessage && (
              <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
                ✓ {cancelMessage}
              </div>
            )}

            {/* ERROR MESSAGE */}
            {error && (
              <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <p className="font-semibold">{error}</p>

                <button
                  onClick={loadAppointments}
                  className="mt-3 font-bold underline"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* LOADING */}
            {loading ? (
              <div className="py-16 text-center">
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-[#17477f]" />

                <p className="mt-5 text-sm font-semibold text-slate-500">
                  Loading your appointments...
                </p>
              </div>
            ) : visibleAppointments.length === 0 ? (
              /* EMPTY STATE */
              <div className="py-10 text-center">
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-blue-50 text-[#17477f]">
                  <div className="scale-150">
                    {activeTab === "upcoming" ? (
                      <CalendarIcon />
                    ) : (
                      <DoctorIcon />
                    )}
                  </div>
                </div>

                <h3 className="mt-7 text-xl font-extrabold">
                  {activeTab === "upcoming"
                    ? "No Upcoming Appointments"
                    : activeTab === "completed"
                    ? "No Completed Appointments"
                    : "No Cancelled Appointments"}
                </h3>

                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
                  {activeTab === "upcoming"
                    ? "You haven't booked an appointment yet. Find a specialist and schedule your first visit."
                    : activeTab === "completed"
                    ? "Your completed hospital visits will appear here."
                    : "Your cancelled appointments will appear here."}
                </p>

                {activeTab === "upcoming" && (
                  <Link
                    href="/patient/book-appointment"
                    className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#102a56] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#17477f]"
                  >
                    <CalendarIcon />
                    Book Your First Appointment
                  </Link>
                )}
              </div>
            ) : (
              /* REAL APPOINTMENT CARDS */
              <div className="space-y-5">
                {visibleAppointments.map((appointment) => (
                  <div
                    key={appointment.appointmentId}
                    className="rounded-2xl border border-slate-200 p-5 transition hover:border-blue-200 hover:shadow-md md:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold tracking-wide text-blue-600">
                          APPOINTMENT #{appointment.appointmentId}
                        </p>

                        <h4 className="mt-2 text-xl font-extrabold">
                          {appointment.doctorName.startsWith("Dr.")
                            ? appointment.doctorName
                            : `Dr. ${appointment.doctorName}`}
                        </h4>

                        <p className="mt-2 text-sm text-slate-500">
                          {appointment.sessionType === "ONLINE"
                            ? "Online Consultation"
                            : "Physical Consultation"}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-4 py-2 text-xs font-bold ${
                          appointment.status === "CANCELLED"
                            ? "bg-red-50 text-red-600"
                            : appointment.status === "COMPLETED"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {getStatusLabel(appointment.status)}
                      </span>
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-400">
                          Appointment Date
                        </p>
                        <p className="mt-2 text-sm font-bold">
                          {formatDate(appointment.sessionStartsAt)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-400">
                          Session Time
                        </p>
                        <p className="mt-2 text-sm font-bold">
                          {formatTime(appointment.sessionStartsAt)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-400">
                          Token Number
                        </p>
                        <p className="mt-2 text-sm font-bold">
                          #{appointment.appointmentNumber}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-400">
                          Appointment Fee
                        </p>
                        <p className="mt-2 text-sm font-bold">
                          {formatFee(appointment.bookedFee)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-400">
                          Payment Status
                        </p>
                        <p className="mt-2 text-sm font-bold">
                          {appointment.paymentStatus}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-400">
                          Booking Reference
                        </p>
                        <p className="mt-2 break-all text-sm font-bold">
                          {appointment.bookingReference}
                        </p>
                      </div>

                      {appointment.roomId !== null && (
                        <div>
                          <p className="text-xs font-semibold text-slate-400">
                            Room
                          </p>
                          <p className="mt-2 text-sm font-bold">
                            Room {appointment.roomId}
                          </p>
                        </div>
                      )}

                      {appointment.reason && (
                        <div className="sm:col-span-2 lg:col-span-3">
                          <p className="text-xs font-semibold text-slate-400">
                            Reason for Visit
                          </p>
                          <p className="mt-2 text-sm font-medium text-slate-600">
                            {appointment.reason}
                          </p>
                        </div>
                      )}
                    </div>

                    {appointment.canCancel && (
                      <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
                        <button
                          onClick={() =>
                            handleCancel(appointment.appointmentId)
                          }
                          disabled={
                            cancelingId === appointment.appointmentId
                          }
                          className="rounded-xl border border-red-200 px-5 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {cancelingId === appointment.appointmentId
                            ? "Cancelling..."
                            : "Cancel Appointment"}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* HELP SECTION */}
        <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[#e8f0fa] p-6 md:p-8">
          <div>
            <h3 className="font-extrabold">
              Need help with your appointment?
            </h3>

            <p className="mt-2 text-sm text-slate-600">
              Contact our hospital support team for assistance.
            </p>
          </div>

          <Link
            href="/patient/dashboard"
            className="rounded-xl border border-[#17477f] px-5 py-3 text-sm font-bold text-[#17477f] transition hover:bg-white"
          >
            Back to Dashboard
          </Link>
        </section>

        <footer className="py-4 text-center text-xs text-slate-400">
          © 2026 MediChannel | Lanka Care Hospital
        </footer>
      </main>
    </div>
  );
}