"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type Appointment = {
  appointmentId: number;
  sessionId: number;
  doctorId: number;
  doctorName: string;
  roomId: number | null;
  sessionType: string;
  appointmentNumber: number;
  bookingReference: string;
  status: string;
  estimatedTime: string | null;
  sessionStartsAt: string;
};

type QueueData = {
  appointmentId: number;
  sessionId: number;
  appointmentNumber: number;
  nowServingNumber: number;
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

function formatDate(value: string | null) {
  if (!value) return "Not available";

  return new Date(value).toLocaleString("en-LK", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function readableStatus(value: string) {
  return value.replaceAll("_", " ");
}

export default function QueuePage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [queue, setQueue] = useState<QueueData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadAppointments = useCallback(async () => {
    setError("");

    try {
      const data = await apiRequest<Appointment[]>(
        "/api/customer/appointments"
      );

      const active = data.filter((appointment) =>
        ACTIVE_STATUSES.includes(appointment.status)
      );

      setAppointments(active);

      if (active.length === 0) {
        setSelectedId(null);
        setQueue(null);
        return;
      }

      setSelectedId((previous) => {
        if (
          previous !== null &&
          active.some((appointment) =>
            appointment.appointmentId === previous
          )
        ) {
          return previous;
        }

        return active[0].appointmentId;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load appointments."
      );
    }
  }, []);

  const loadQueue = useCallback(async (appointmentId: number) => {
    try {
      const data = await apiRequest<QueueData>(
        `/api/customer/appointments/${appointmentId}/queue`
      );

      setQueue(data);
      setError("");
    } catch (err) {
      setQueue(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load queue information."
      );
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function initialLoad() {
      setLoading(true);

      try {
        const data = await apiRequest<Appointment[]>(
          "/api/customer/appointments"
        );

        if (!mounted) return;

        const active = data.filter((appointment) =>
          ACTIVE_STATUSES.includes(appointment.status)
        );

        setAppointments(active);

        if (active.length > 0) {
          const firstId = active[0].appointmentId;
          setSelectedId(firstId);

          const queueData = await apiRequest<QueueData>(
            `/api/customer/appointments/${firstId}/queue`
          );

          if (mounted) setQueue(queueData);
        } else {
          setSelectedId(null);
          setQueue(null);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load queue information."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initialLoad();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (selectedId === null) return;

    loadQueue(selectedId);
  }, [selectedId, loadQueue]);

  async function handleRefresh() {
    setRefreshing(true);
    await loadAppointments();

    if (selectedId !== null) {
      await loadQueue(selectedId);
    }

    setRefreshing(false);
  }

  const selectedAppointment = appointments.find(
    (appointment) => appointment.appointmentId === selectedId
  );

  const progress =
    queue && queue.appointmentNumber > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (queue.nowServingNumber / queue.appointmentNumber) * 100
          )
        )
      : 0;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <p className="font-semibold text-[#102A56]">
          Loading your live queue...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-[#061C48] px-5 py-5 text-white shadow-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <Link href="/dashboard" className="text-xl font-bold">
            MediChannel
            <span className="block text-xs font-normal text-blue-200">
              Lanka Care Hospital
            </span>
          </Link>

          <nav className="flex flex-wrap gap-4 text-sm text-blue-100">
            <Link href="/dashboard" className="hover:text-white">
              Dashboard
            </Link>
            <Link href="/doctors" className="hover:text-white">
              Find Doctors
            </Link>
            <Link href="/appointments" className="hover:text-white">
              My Appointments
            </Link>
            <Link href="/profile" className="hover:text-white">
              My Profile
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-5 py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold text-blue-700">
              PATIENT SERVICES
            </p>
            <h1 className="text-3xl font-bold text-[#102A56]">
              Live Queue Status
            </h1>
            <p className="mt-2 text-slate-600">
              Check your appointment queue information.
            </p>
          </div>

          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="rounded-lg bg-[#102A56] px-5 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "Refresh Queue"}
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {appointments.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
            <div className="mb-4 text-5xl">🩺</div>
            <h2 className="text-xl font-bold text-[#102A56]">
              No Active Appointment
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">
              You do not have an active appointment with a queue number.
              Book an appointment to view your queue status here.
            </p>
            <Link
              href="/book-appointment"
              className="mt-6 inline-block rounded-lg bg-[#102A56] px-6 py-3 text-sm font-bold text-white hover:bg-blue-800"
            >
              Book an Appointment
            </Link>
          </div>
        ) : (
          <>
            {appointments.length > 1 && (
              <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <label
                  htmlFor="appointment"
                  className="mb-2 block text-sm font-bold text-[#102A56]"
                >
                  Select Appointment
                </label>

                <select
                  id="appointment"
                  value={selectedId ?? ""}
                  onChange={(event) =>
                    setSelectedId(Number(event.target.value))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm outline-none focus:border-blue-600"
                >
                  {appointments.map((appointment) => (
                    <option
                      key={appointment.appointmentId}
                      value={appointment.appointmentId}
                    >
                      Appointment #{appointment.appointmentNumber} -{" "}
                      {appointment.doctorName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedAppointment && queue && (
              <>
                <div className="grid gap-5 sm:grid-cols-3">
                  <div className="rounded-2xl bg-[#102A56] p-6 text-white shadow-sm">
                    <p className="text-sm text-blue-200">
                      Your Queue Number
                    </p>
                    <p className="mt-3 text-5xl font-bold">
                      {queue.appointmentNumber}
                    </p>
                    <p className="mt-2 text-sm text-blue-200">
                      Appointment Number
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <p className="text-sm text-slate-500">
                      Now Serving
                    </p>
                    <p className="mt-3 text-5xl font-bold text-[#102A56]">
                      {queue.nowServingNumber}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      Current queue number
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <p className="text-sm text-slate-500">
                      Patients Ahead
                    </p>
                    <p className="mt-3 text-5xl font-bold text-blue-700">
                      {queue.patientsAhead}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      Before your turn
                    </p>
                  </div>
                </div>

                <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-bold text-[#102A56]">
                    Queue Progress
                  </h2>

                  <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="mt-3 flex justify-between text-xs text-slate-500">
                    <span>Now serving: {queue.nowServingNumber}</span>
                    <span>Your number: {queue.appointmentNumber}</span>
                  </div>
                </div>

                <div className="mt-6 grid gap-5 md:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="mb-4 text-lg font-bold text-[#102A56]">
                      Appointment Details
                    </h2>

                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">Doctor</span>
                        <span className="text-right font-semibold">
                          {selectedAppointment.doctorName}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">
                          Consultation Type
                        </span>
                        <span className="font-semibold">
                          {selectedAppointment.sessionType}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">Room</span>
                        <span className="font-semibold">
                          {selectedAppointment.roomId ?? "Online"}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">
                          Booking Reference
                        </span>
                        <span className="max-w-[60%] break-all text-right font-semibold">
                          {selectedAppointment.bookingReference}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">
                          Session Starts
                        </span>
                        <span className="text-right font-semibold">
                          {formatDate(selectedAppointment.sessionStartsAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="mb-4 text-lg font-bold text-[#102A56]">
                      Queue Information
                    </h2>

                    <div className="space-y-4 text-sm">
                      <div>
                        <p className="text-slate-500">
                          Estimated Appointment Time
                        </p>
                        <p className="mt-1 text-xl font-bold text-[#102A56]">
                          {formatDate(queue.estimatedTime)}
                        </p>
                      </div>

                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">
                          Session Delay
                        </span>
                        <span className="font-semibold">
                          {queue.delayMinutes} minutes
                        </span>
                      </div>

                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">
                          Appointment Status
                        </span>
                        <span className="font-semibold text-blue-700">
                          {readableStatus(queue.appointmentStatus)}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3">
                        <span className="text-slate-500">
                          Session Status
                        </span>
                        <span className="font-semibold">
                          {readableStatus(queue.sessionStatus)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="mt-6 rounded-xl bg-blue-50 p-4 text-sm leading-6 text-blue-900">
                  Queue information is loaded from the MediChannel server.
                  Press Refresh Queue to retrieve the latest available status.
                </p>
              </>
            )}

            {selectedAppointment && !queue && !error && (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                <p className="font-semibold text-[#102A56]">
                  Loading queue information...
                </p>
              </div>
            )}
          </>
        )}
      </section>

      <footer className="mt-10 bg-[#061C48] px-5 py-6 text-center text-sm text-blue-100">
        © 2026 MediChannel - Lanka Care Hospital. All rights reserved.
      </footer>
    </main>
  );
}