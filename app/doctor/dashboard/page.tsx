"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type Session = {
  sessionId: number;
  doctorId: number;
  roomId: number;
  roomNumber: string;
  startsAt: string;
  endsAt: string;
  effectiveStartsAt: string;
  effectiveEndsAt: string;
  sessionType: string;
  maxPatients: number;
  minutesPerPatient: number;
  fee: number;
  status: string;
  delayMinutes: number;
  lastIssuedNumber: number | null;
  nowServingNumber: number | null;
};

type Appointment = {
  appointmentId: number;
  sessionId: number;
  patientId: number;
  patientName: string;
  appointmentNumber: number;
  bookingReference: string;
  reason: string | null;
  status: string;
  paymentStatus: string;
  estimatedTime: string | null;
  arrivedAt: string | null;
};

type Queue = {
  sessionId: number;
  doctorId: number;
  sessionType: string;
  sessionStatus: string;
  effectiveStartsAt: string;
  delayMinutes: number;
  nowServingNumber: number | null;
  lastIssuedNumber: number | null;
  totalAppointments: number;
  bookedCount: number;
  arrivedCount: number;
  inConsultationCount: number;
  completedCount: number;
  noShowCount: number;
  cancelledCount: number;
  queue: Appointment[];
};

type PageResponse<T> = {
  content?: T[];
  totalElements?: number;
};

// Same MediChannel logo used in Doctor Login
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
        <h1 className="text-xl font-extrabold tracking-tight text-[#102A56]">
          Medi<span className="text-[#2563EB]">Channel</span>
        </h1>
        <p className="text-[9px] font-semibold tracking-[2px] text-slate-500">
          LANKA CARE HOSPITAL
        </p>
      </div>
    </div>
  );
}

function formatTime(value: string | null | undefined) {
  if (!value) return "—";

  return new Date(value).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Colombo",
  });
}

function displayStatus(status: string) {
  const labels: Record<string, string> = {
    BOOKED: "Booked",
    ARRIVED: "Waiting",
    IN_CONSULTATION: "In Consultation",
    COMPLETED: "Completed",
    NO_SHOW: "No Show",
    CANCELLED: "Cancelled",
  };

  return labels[status] || status;
}

function getSessions(data: PageResponse<Session> | Session[]): Session[] {
  if (Array.isArray(data)) return data;
  return data?.content || [];
}

function getAppointments(
  data: PageResponse<Appointment> | Appointment[]
): Appointment[] {
  if (Array.isArray(data)) return data;
  return data?.content || [];
}

export default function DoctorDashboard() {
  const [session, setSession] = useState<Session | null>(null);
  const [queue, setQueue] = useState<Queue | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setError("");

      const sessionResponse = await apiRequest<
        PageResponse<Session> | Session[]
      >("/api/doctor/sessions/today?page=0&size=20");

      const sessions = getSessions(sessionResponse);

      if (sessions.length === 0) {
        setSession(null);
        setQueue(null);
        setAppointments([]);
        return;
      }

      const now = new Date();

      const activeSession = sessions.find(
        (item) => item.status === "IN_PROGRESS"
      );

      const upcomingSession = sessions
        .filter(
          (item) =>
            (item.status === "OPEN" ||
              item.status === "SCHEDULED") &&
            new Date(item.endsAt).getTime() > now.getTime()
        )
        .sort(
          (a, b) =>
            new Date(a.startsAt).getTime() -
            new Date(b.startsAt).getTime()
        )[0];

      const selected = activeSession || upcomingSession;

      if (!selected) {
        setSession(null);
        setQueue(null);
        setAppointments([]);
        return;
      }

      setSession(selected);

      const [queueData, appointmentData] = await Promise.all([
        apiRequest<Queue>(
          `/api/doctor/sessions/${selected.sessionId}/queue`
        ),
        apiRequest<PageResponse<Appointment> | Appointment[]>(
          `/api/doctor/sessions/${selected.sessionId}/appointments`
        ),
      ]);

      setQueue(queueData);
      setAppointments(getAppointments(appointmentData));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function startSession() {
    if (!session) return;

    try {
      setActionLoading(true);
      setError("");

      await apiRequest(
        `/api/doctor/sessions/${session.sessionId}/start`,
        { method: "POST" }
      );

      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to start session."
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function callNextPatient() {
    if (!session) return;

    try {
      setActionLoading(true);
      setError("");

      const result = await apiRequest<{
        patientCalled: boolean;
        message: string;
      }>(
        `/api/doctor/sessions/${session.sessionId}/call-next`,
        { method: "POST" }
      );

      await loadDashboard();

      if (!result.patientCalled) {
        setError(result.message || "No eligible patients in queue.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to call next patient."
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function endSession() {
    if (!session) return;

    const confirmed = window.confirm(
      "Are you sure you want to end this session?"
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      setError("");

      await apiRequest(
        `/api/doctor/sessions/${session.sessionId}/end`,
        { method: "POST" }
      );

      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to end session."
      );
    } finally {
      setActionLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("role");
    window.location.href = "/login";
  }

  const currentPatient =
    queue?.queue?.find((p) => p.status === "IN_CONSULTATION") || null;

  const waitingPatients = appointments.filter((p) => {
    if (session?.sessionType === "ONLINE") {
      return p.status === "BOOKED";
    }

    return p.status === "ARRIVED";
  });

  const sessionStarted = session?.status === "IN_PROGRESS";

  const sessionTime = session
    ? `${formatTime(session.startsAt)} – ${formatTime(session.endsAt)}`
    : "—";

  const sessionStatus = session?.status || "NO SESSION";

  return (
    <main className="min-h-screen bg-slate-50">
      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link href="/doctor/dashboard" className="flex items-center">
            <MediChannelLogo />
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-semibold text-slate-600 sm:block">
              Doctor Dashboard
            </span>

            <button
              onClick={logout}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-9">
        {/* WELCOME */}
        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-widest text-blue-600">
            Doctor Workspace
          </p>

          <h2 className="mt-2 text-3xl font-extrabold text-[#102A56] md:text-4xl">
            Welcome, Doctor!
          </h2>

          <p className="mt-2 text-slate-500">
            Manage your sessions, patients and consultations.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="font-semibold text-[#102A56]">
              Loading doctor dashboard...
            </p>
          </div>
        ) : (
          <>
            {/* SUMMARY CARDS */}
            <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Total Patients",
                  value: queue?.totalAppointments ?? 0,
                  icon: "👥",
                },
                {
                  label: "Waiting Patients",
                  value: waitingPatients.length,
                  icon: "⏳",
                },
                {
                  label: "Completed",
                  value: queue?.completedCount ?? 0,
                  icon: "✓",
                },
                {
                  label: "No Show",
                  value: queue?.noShowCount ?? 0,
                  icon: "✕",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-base font-semibold text-slate-500">
                      {item.label}
                    </p>
                    <span className="text-2xl">{item.icon}</span>
                  </div>

                  <p className="mt-3 text-4xl font-extrabold text-[#102A56]">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            {/* SESSION AND CURRENT PATIENT */}
            <div className="mb-7 grid gap-6 lg:grid-cols-3">
              <section className="rounded-2xl bg-gradient-to-br from-[#061C48] to-[#164A91] p-6 text-white shadow-sm lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-blue-200">
                      Today's Session
                    </p>

                    <h3 className="mt-1 text-2xl font-extrabold">
                      {session
                        ? `${session.sessionType} Consultation`
                        : "No Session Scheduled"}
                    </h3>
                  </div>

                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
                    {sessionStatus}
                  </span>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl bg-white/10 p-4">
                    <p className="text-sm text-blue-200">Session Time</p>
                    <p className="mt-1 text-lg font-bold">{sessionTime}</p>
                  </div>

                  <div className="rounded-xl bg-white/10 p-4">
                    <p className="text-sm text-blue-200">Room</p>
                    <p className="mt-1 text-lg font-bold">
                      {session?.roomNumber || "—"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white/10 p-4">
                    <p className="text-sm text-blue-200">Session Type</p>
                    <p className="mt-1 text-lg font-bold">
                      {session?.sessionType || "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  {!session ? (
                    <span className="rounded-lg bg-white/15 px-5 py-3 font-bold">
                      No session available
                    </span>
                  ) : sessionStarted ? (
                    <>
                      <span className="rounded-lg bg-green-400/20 px-4 py-3 font-bold text-green-100">
                        Session Active
                      </span>

                      <button
                        onClick={callNextPatient}
                        disabled={
                          actionLoading ||
                          waitingPatients.length === 0 ||
                          !!currentPatient
                        }
                        className="rounded-lg bg-white px-5 py-3 font-bold text-[#102A56] hover:bg-blue-50 disabled:opacity-50"
                      >
                        {actionLoading ? "Please wait..." : "Call Next Patient"}
                      </button>

                      <button
                        onClick={endSession}
                        disabled={actionLoading}
                        className="rounded-lg border border-white/40 px-5 py-3 font-bold text-white hover:bg-white/10 disabled:opacity-50"
                      >
                        End Session
                      </button>
                    </>
                  ) : session.status === "OPEN" ? (
                    <button
                      onClick={startSession}
                      disabled={actionLoading}
                      className="rounded-lg bg-white px-5 py-3 font-bold text-[#102A56] hover:bg-blue-50 disabled:opacity-50"
                    >
                      {actionLoading ? "Please wait..." : "Start Session"}
                    </button>
                  ) : (
                    <span className="rounded-lg bg-white/15 px-5 py-3 font-bold">
                      {session.status}
                    </span>
                  )}
                </div>
              </section>

              {/* CURRENT PATIENT */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-bold text-[#102A56]">
                  Current Patient
                </h3>

                {currentPatient ? (
                  <>
                    <p className="mt-5 text-sm text-slate-500">
                      Now serving
                    </p>

                    <p className="mt-1 text-4xl font-extrabold text-blue-700">
                      #{currentPatient.appointmentNumber}
                    </p>

                    <p className="mt-3 font-semibold text-[#102A56]">
                      {currentPatient.patientName}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {queue?.sessionType} Appointment
                    </p>

                    <span className="mt-4 inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700">
                      In Consultation
                    </span>
                  </>
                ) : (
                  <div className="mt-5 rounded-xl bg-slate-50 p-5 text-center">
                    <p className="text-3xl">🩺</p>

                    <p className="mt-2 font-semibold text-slate-600">
                      No patient called yet
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Start your session to begin.
                    </p>
                  </div>
                )}
              </section>
            </div>

            {/* PATIENT QUEUE */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div>
                  <h3 className="text-xl font-bold text-[#102A56]">
                    Patient Queue
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Patients scheduled for this session
                  </p>
                </div>

                <span className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-bold text-blue-700">
                  {waitingPatients.length} Waiting
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Queue No.</th>
                      <th className="px-5 py-4">Patient Name</th>
                      <th className="px-5 py-4">Time</th>
                      <th className="px-5 py-4">Type</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {appointments.length > 0 ? (
                      appointments.map((patient) => (
                        <tr
                          key={patient.appointmentId}
                          className="hover:bg-slate-50"
                        >
                          <td className="px-5 py-4 font-extrabold text-[#102A56]">
                            #{patient.appointmentNumber}
                          </td>

                          <td className="px-5 py-4 font-semibold text-slate-700">
                            {patient.patientName}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {formatTime(patient.estimatedTime)}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {session?.sessionType || "—"}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-bold ${
                                patient.status === "COMPLETED"
                                  ? "bg-green-100 text-green-700"
                                  : patient.status === "NO_SHOW" ||
                                    patient.status === "CANCELLED"
                                  ? "bg-red-100 text-red-700"
                                  : patient.status === "IN_CONSULTATION"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {displayStatus(patient.status)}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            {patient.status === "IN_CONSULTATION" ? (
                              <Link
                                href={`/doctor/consultation?appointmentId=${patient.appointmentId}`}
                                className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
                              >
                                Open Consultation
                              </Link>
                            ) : (
                              <span className="text-xs text-slate-400">
                                —
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-5 py-10 text-center text-slate-400"
                        >
                          No appointments found for this session.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* QUICK ACTION */}
        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          {currentPatient ? (
            <Link
              href={`/doctor/consultation?appointmentId=${currentPatient.appointmentId}`}
              className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm hover:border-blue-300"
            >
              <p className="text-2xl">💻</p>

              <h3 className="mt-2 font-bold text-[#102A56]">
                Online Consultation
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Open the current patient's consultation page.
              </p>
            </Link>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-100 p-5">
              <p className="text-2xl">💻</p>

              <h3 className="mt-2 font-bold text-slate-500">
                Online Consultation
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Call a patient first to start consultation.
              </p>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Patient records, queue information and session controls are
          loaded from the MediChannel backend.
        </p>
      </div>

      <footer className="bg-[#061C48] px-5 py-6 text-center text-sm text-blue-100">
        © 2026 MediChannel - Lanka Care Hospital. All rights reserved.
      </footer>
    </main>
  );
}