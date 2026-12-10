"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

type Appointment = {
  appointmentId: number;
  doctorName: string;
  status: string;
  sessionType: string;
};

type QueueData = {
  appointmentId: number;
  sessionId: number;
  appointmentNumber: number;
  nowServingNumber: number | null;
  patientsAhead: number;
  delayMinutes: number;
  appointmentStatus: string;
  sessionStatus: string;
  estimatedTime: string | null;
};

const ACTIVE_STATUSES = [
  "BOOKED",
  "ARRIVED",
  "IN_CONSULTATION",
];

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

function formatStatus(status: string | null | undefined) {
  return (status || "UNKNOWN").replaceAll("_", " ");
}

function StatusLabel({ status }: { status: string }) {
  return (
    <span className="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700">
      {formatStatus(status)}
    </span>
  );
}

export default function QueuePage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [queue, setQueue] = useState<QueueData | null>(null);

  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [error, setError] = useState("");

  // Load active appointments
  useEffect(() => {
    async function loadAppointments() {
      setLoadingAppointments(true);
      setError("");

      try {
        const data = await apiRequest<Appointment[]>(
          "/api/customer/appointments"
        );

        const active = (Array.isArray(data) ? data : []).filter(
          (appointment) =>
            ACTIVE_STATUSES.includes(appointment.status)
        );

        setAppointments(active);

        if (active.length > 0) {
          setSelectedId(active[0].appointmentId);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load appointments."
        );
      } finally {
        setLoadingAppointments(false);
      }
    }

    loadAppointments();
  }, []);

  // Load queue information
  const loadQueue = useCallback(async () => {
    if (selectedId === null) return;

    setLoadingQueue(true);
    setError("");

    try {
      const data = await apiRequest<QueueData>(
        `/api/customer/appointments/${selectedId}/queue`
      );

      setQueue(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load queue information."
      );
    } finally {
      setLoadingQueue(false);
    }
  }, [selectedId]);

  // Automatic refresh every 15 seconds
  useEffect(() => {
    if (selectedId === null) {
      setQueue(null);
      return;
    }

    loadQueue();

    const interval = window.setInterval(() => {
      loadQueue();
    }, 15000);

    return () => window.clearInterval(interval);
  }, [selectedId, loadQueue]);

  const selectedAppointment = appointments.find(
    (appointment) =>
      appointment.appointmentId === selectedId
  );

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-[#102a56]">

      {/* HEADER */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-9">

          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102a56] text-white">
              <svg viewBox="0 0 64 64" fill="none" className="h-9 w-9">
                <path
                  d="M32 54S6 39 6 21C6 8 23 3 32 17C41 3 58 8 58 21C58 39 32 54 32 54Z"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  d="M12 29H23L28 20L35 39L41 27L45 29H53"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div>
              <h1 className="text-xl font-extrabold">
                MediChannel
              </h1>
              <p className="text-[9px] font-semibold tracking-[2px] text-slate-400">
                YOUR HEALTH, OUR PRIORITY
              </p>
            </div>
          </Link>

          <Link
            href="/dashboard"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50"
          >
            ← Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-5 py-9 md:px-9">

        {/* PAGE TITLE */}
        <section>
          <p className="text-sm font-semibold text-blue-600">
            PATIENT PORTAL / LIVE QUEUE
          </p>

          <h2 className="mt-2 text-3xl font-extrabold md:text-4xl">
            Live Queue Status
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            Track your appointment and check your queue position.
          </p>
        </section>

        {/* APPOINTMENT SELECTOR */}
        {!loadingAppointments && appointments.length > 0 && (
          <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <label
              htmlFor="appointment"
              className="text-sm font-bold text-slate-600"
            >
              Select Appointment
            </label>

            <select
              id="appointment"
              value={selectedId ?? ""}
              onChange={(event) => {
                setSelectedId(Number(event.target.value));
                setQueue(null);
              }}
              className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 md:max-w-xl"
            >
              {appointments.map((appointment) => (
                <option
                  key={appointment.appointmentId}
                  value={appointment.appointmentId}
                >
                  Appointment #{appointment.appointmentId} - Dr.{" "}
                  {appointment.doctorName.replace(/^Dr\.\s*/i, "")}
                </option>
              ))}
            </select>
          </section>
        )}

        {/* LOADING APPOINTMENTS */}
        {loadingAppointments && (
          <div className="rounded-2xl bg-white py-16 text-center shadow-sm">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-[#17477f]" />
            <p className="mt-5 text-sm font-semibold text-slate-500">
              Loading your appointments...
            </p>
          </div>
        )}

        {/* NO ACTIVE APPOINTMENTS */}
        {!loadingAppointments &&
          appointments.length === 0 &&
          !error && (
            <section className="rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 text-3xl">
                📅
              </div>

              <h3 className="mt-6 text-xl font-extrabold">
                No Active Appointments
              </h3>

              <p className="mx-auto mt-3 max-w-md text-sm text-slate-500">
                You do not have an active appointment to track right now.
                Book an appointment to view your queue status.
              </p>

              <Link
                href="/book-appointment"
                className="mt-7 inline-flex rounded-xl bg-[#102a56] px-6 py-3 font-bold text-white hover:bg-[#17477f]"
              >
                Book Appointment
              </Link>
            </section>
          )}

        {/* ERROR */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {error}

            <button
              onClick={() => {
                if (selectedId !== null) {
                  loadQueue();
                } else {
                  window.location.reload();
                }
              }}
              className="ml-3 underline"
            >
              Try Again
            </button>
          </div>
        )}

        {/* QUEUE INFORMATION */}
        {selectedAppointment && (
          <section className="space-y-6">

            {/* APPOINTMENT DETAILS */}
            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-blue-600">
                    APPOINTMENT #{selectedAppointment.appointmentId}
                  </p>

                  <h3 className="mt-2 text-xl font-extrabold">
                    {selectedAppointment.doctorName.startsWith("Dr.")
                      ? selectedAppointment.doctorName
                      : `Dr. ${selectedAppointment.doctorName}`}
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    {selectedAppointment.sessionType === "ONLINE"
                      ? "Online Consultation"
                      : "Physical Consultation"}
                  </p>
                </div>

                <StatusLabel status={selectedAppointment.status} />
              </div>
            </div>

            {/* QUEUE LOADING */}
            {loadingQueue && !queue && (
              <div className="rounded-2xl bg-white py-12 text-center shadow-sm">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-[#17477f]" />
                <p className="mt-4 text-sm text-slate-500">
                  Loading live queue...
                </p>
              </div>
            )}

            {/* QUEUE CARDS */}
            {queue && (
              <>
                {/* TOKEN NUMBER */}
                <div className="rounded-2xl bg-[#102a56] p-7 text-white shadow-lg md:p-9">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-blue-200">
                        YOUR TOKEN NUMBER
                      </p>

                      <h3 className="mt-3 text-6xl font-extrabold">
                        #{queue.appointmentNumber}
                      </h3>

                      <p className="mt-3 text-sm text-blue-100">
                        Please wait for your token to be called.
                      </p>
                    </div>

                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/10 text-4xl">
                      🎫
                    </div>
                  </div>
                </div>

                {/* QUEUE SUMMARY */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">

                  {/* NOW SERVING */}
                  <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <p className="text-sm font-semibold text-slate-500">
                      Now Serving
                    </p>

                    <h3 className="mt-4 text-4xl font-extrabold text-[#17477f]">
                      #{queue.nowServingNumber ?? "—"}
                    </h3>

                    <p className="mt-2 text-xs text-slate-400">
                      Current token number
                    </p>
                  </div>

                  {/* PEOPLE AHEAD */}
                  <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <p className="text-sm font-semibold text-slate-500">
                      People Ahead
                    </p>

                    <h3 className="mt-4 text-4xl font-extrabold text-[#17477f]">
                      {queue.patientsAhead ?? 0}
                    </h3>

                    <p className="mt-2 text-xs text-slate-400">
                      Patients before you
                    </p>
                  </div>

                  {/* ESTIMATED TIME */}
                  <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <p className="text-sm font-semibold text-slate-500">
                      Estimated Time
                    </p>

                    <h3 className="mt-4 text-3xl font-extrabold text-[#17477f]">
                      {formatTime(queue.estimatedTime)}
                    </h3>

                    <p className="mt-2 text-xs text-slate-400">
                      Expected consultation time
                    </p>
                  </div>
                </div>

                {/* QUEUE STATUS */}
                <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-extrabold">
                    Queue Information
                  </h3>

                  <div className="mt-5 space-y-4">
                    <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                      <span className="text-sm text-slate-500">
                        Appointment Status
                      </span>

                      <span className="text-sm font-bold">
                        {formatStatus(queue.appointmentStatus)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                      <span className="text-sm text-slate-500">
                        Session Status
                      </span>

                      <span className="text-sm font-bold">
                        {formatStatus(queue.sessionStatus)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4">
                      <span className="text-sm text-slate-500">
                        Current Delay
                      </span>

                      <span className="text-sm font-bold">
                        {queue.delayMinutes ?? 0} minutes
                      </span>
                    </div>
                  </div>

                  <p className="mt-6 rounded-xl bg-blue-50 p-4 text-xs leading-6 text-blue-800">
                    Queue information refreshes automatically every 15
                    seconds. Estimated time may change depending on
                    consultation progress.
                  </p>

                  <button
                    onClick={loadQueue}
                    disabled={loadingQueue}
                    className="mt-5 rounded-xl border border-[#17477f] px-5 py-3 text-sm font-bold text-[#17477f] hover:bg-blue-50 disabled:opacity-50"
                  >
                    {loadingQueue ? "Refreshing..." : "↻ Refresh Queue"}
                  </button>
                </div>
              </>
            )}
          </section>
        )}

        {/* FOOTER */}
        <footer className="py-4 text-center text-xs text-slate-400">
          © 2026 MediChannel | Lanka Care Hospital
        </footer>

      </main>
    </div>
  );
}