"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError, protectedRequest } from "@/lib/api-client";

interface BackendAppointment {
  appointmentId: number;
  sessionId: number;
  doctorId: number;
  doctorName: string;
  appointmentNumber: number;
  bookingReference: string;
  sessionType: string;
  status: string;
  estimatedTime: string;
  sessionStartsAt: string;
}

interface BackendDoctor {
  doctorId: number;
  fullName: string;
  specialisationName: string;
}

interface BackendQueue {
  appointmentId: number;
  sessionId: number;
  appointmentNumber: number;
  nowServingNumber: number | null;
  patientsAhead: number;
  delayMinutes: number;
  appointmentStatus: string;
  sessionStatus: string;
  estimatedTime: string;
}

function MediChannelLogo() {
  return (
    <svg viewBox="0 0 100 100" className="h-11 w-11" fill="none">
      <path
        d="M50 87 C40 78 9 55 9 33 C9 15 31 7 50 29 C69 7 91 15 91 33 C91 55 60 78 50 87Z"
        stroke="#102A56"
        strokeWidth="7"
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

function QueueIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
      <path
        d="M4 6H20M4 12H20M4 18H20"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="2" cy="6" r="1" fill="currentColor" />
      <circle cx="2" cy="12" r="1" fill="currentColor" />
      <circle cx="2" cy="18" r="1" fill="currentColor" />
    </svg>
  );
}

export default function LiveQueuePage() {
  const [showNotification, setShowNotification] = useState(true);

  const [appointments, setAppointments] = useState<BackendAppointment[]>([]);
  const [doctors, setDoctors] = useState<BackendDoctor[]>([]);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<number | null>(null);
  const [queue, setQueue] = useState<BackendQueue | null>(null);

  const [loading, setLoading] = useState(true);
  const [queueLoading, setQueueLoading] = useState(false);
  const [error, setError] = useState("");
  const [queueError, setQueueError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

    useEffect(() => {
    const controller = new AbortController();

    async function loadInitialData() {
      setLoading(true);
      setError("");

      try {
        const [appointmentData, doctorData] = await Promise.all([
          protectedRequest<BackendAppointment[]>(
            "customer/appointments",
            { signal: controller.signal }
          ),
          protectedRequest<BackendDoctor[]>(
            "customer/doctors",
            { signal: controller.signal }
          ),
        ]);

        const activeAppointments = appointmentData
          .filter((item) =>
            ["BOOKED", "ARRIVED", "IN_CONSULTATION"].includes(
              item.status
            )
          )
          .sort(
            (a, b) =>
              new Date(a.estimatedTime).getTime() -
              new Date(b.estimatedTime).getTime()
          );

       if (!controller.signal.aborted) {
        setAppointments(activeAppointments);
        setDoctors(doctorData);

        setQueueLoading(activeAppointments.length > 0);

        setSelectedAppointmentId(
          activeAppointments[0]?.appointmentId ?? null
        );
      }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Unable to load appointment details."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadInitialData();

    return () => controller.abort();
  }, []);

  useEffect(() => {
  if (selectedAppointmentId === null) {
    return;
  }

  const controller = new AbortController();
  let requestInProgress = false;

  async function loadQueue() {
    if (requestInProgress || controller.signal.aborted) {
      return;
    }

    requestInProgress = true;

    try {
      const data = await protectedRequest<BackendQueue>(
        `customer/appointments/${selectedAppointmentId}/queue`,
        { signal: controller.signal }
      );

      if (!controller.signal.aborted) {
        setQueue(data);
        setQueueError("");
        setLastUpdated(new Date());
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setQueueError(
          err instanceof ApiError
            ? err.message
            : "Unable to update queue status."
        );
      }
    } finally {
      requestInProgress = false;

      if (!controller.signal.aborted) {
        setQueueLoading(false);
      }
    }
  }

  void loadQueue();

  const interval = window.setInterval(() => {
    void loadQueue();
  }, 15000);

  return () => {
    controller.abort();
    window.clearInterval(interval);
  };
}, [selectedAppointmentId]);

const selectedAppointment = appointments.find(
  (item) => item.appointmentId === selectedAppointmentId
);

const selectedDoctor = doctors.find(
  (item) => item.doctorId === selectedAppointment?.doctorId
);

const currentQueue =
  queue?.nowServingNumber ?? null;

const patientQueue =
  queue?.appointmentNumber ??
  selectedAppointment?.appointmentNumber ??
  null;

const patientsAhead = queue?.patientsAhead ?? null;

const delayMinutes = queue?.delayMinutes ?? null;

const estimatedTime = queue?.estimatedTime
  ? new Date(queue.estimatedTime).toLocaleTimeString(
      "en-LK",
      {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Colombo",
      }
    )
  : "Not available";

const appointmentDate = selectedAppointment
  ? new Date(
      selectedAppointment.sessionStartsAt
    ).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Colombo",
    })
  : "Not available";

const appointmentStatus =
  queue?.appointmentStatus ?? "UNKNOWN";

const progressStep =
  appointmentStatus === "COMPLETED"
    ? 4
    : appointmentStatus === "IN_CONSULTATION"
    ? 3
    : appointmentStatus === "ARRIVED"
    ? 2
    : appointmentStatus === "BOOKED"
    ? 1
    : 0;

const progressLabel =
  appointmentStatus === "BOOKED"
    ? "Booked"
    : appointmentStatus === "ARRIVED"
    ? "Waiting"
    : appointmentStatus === "IN_CONSULTATION"
    ? "In Consultation"
    : appointmentStatus === "COMPLETED"
    ? "Completed"
    : appointmentStatus === "CANCELLED"
    ? "Cancelled"
    : appointmentStatus === "NO_SHOW"
    ? "No Show"
    : "Not available";

const sessionStatus =
  queue?.sessionStatus ?? "UNKNOWN";

const consultationType =
  selectedAppointment?.sessionType === "ONLINE"
    ? "Online Consultation"
    : selectedAppointment?.sessionType === "PHYSICAL"
    ? "Physical Consultation"
    : "Not available";

  return (
    <main className="min-h-screen bg-slate-50 font-sans text-slate-800">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2">
            <MediChannelLogo />
            <span className="text-xl font-extrabold sm:text-2xl">
              <span className="text-[#102A56]">Medi</span>
              <span className="text-blue-600">Channel</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-bold text-[#102A56] md:flex">
            <Link href="/" className="hover:text-blue-600">Home</Link>
            <Link href="/doctors" className="hover:text-blue-600">Find Doctors</Link>
            <Link href="/appointments" className="hover:text-blue-600">My Appointments</Link>
            <Link href="/dashboard" className="hover:text-blue-600">Dashboard</Link>
            <Link href="/queue" className="text-blue-600">Live Queue</Link>
          </nav>

          <Link
            href="/dashboard"
            className="rounded-xl bg-[#102A56] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
          >
            Dashboard
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-r from-[#061C48] via-[#102A56] to-[#07549A] px-6 py-12 text-white md:py-16">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blue-300/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-cyan-200">
            MediChannel Patient Services
          </p>

          <h1 className="text-4xl font-extrabold md:text-5xl">
            Live Queue Status
          </h1>

          <p className="mt-3 max-w-2xl text-lg text-blue-100">
            Track your appointment queue in real time and know when your
            consultation is approaching.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10">
        {/* Appointment selector */}
      {!loading && !error && appointments.length > 0 && (
        <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <label
            htmlFor="queue-appointment"
            className="mb-2 block text-sm font-bold text-[#102A56]"
          >
            Select Your Appointment
          </label>

          <select
            id="queue-appointment"
            value={selectedAppointmentId ?? ""}
            onChange={(event) => {
              setQueue(null);
              setQueueLoading(true);
              setQueueError("");
              setLastUpdated(null);
              setShowNotification(true);
              setSelectedAppointmentId(Number(event.target.value));
            }}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-blue-600"
          >
            {appointments.map((item) => (
              <option
                key={item.appointmentId}
                value={item.appointmentId}
              >
                {item.doctorName} - Queue {item.appointmentNumber}
                {" - "}
                {new Date(item.sessionStartsAt).toLocaleDateString(
                  "en-GB",
                  { timeZone: "Asia/Colombo" }
                )}
              </option>
            ))}
          </select>
        </div>
      )}
      {/* Loading state */}
{loading && (
  <div className="mb-7 rounded-2xl border border-blue-200 bg-blue-50 p-6 text-center">
    <p className="font-semibold text-blue-700">
      Loading your appointments...
    </p>
  </div>
)}

{/* Initial error */}
{!loading && error && (
  <div className="mb-7 rounded-2xl border border-red-200 bg-red-50 p-6">
    <p className="font-semibold text-red-700">
      {error}
    </p>

    <button
      onClick={() => window.location.reload()}
      className="mt-3 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white"
    >
      Try Again
    </button>
  </div>
)}

        {/* No active appointments */}
        {!loading && !error && appointments.length === 0 && (
          <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-xl font-extrabold text-[#102A56]">
              No Active Appointments
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              You do not have any active appointments to track.
            </p>

            <Link
              href="/doctors"
              className="mt-5 inline-block rounded-xl bg-[#102A56] px-5 py-3 text-sm font-bold text-white"
            >
              Find Doctors
            </Link>
          </div>
        )}

        {/* Queue loading */}
        {!loading && !error && queueLoading && (
          <div className="mb-7 rounded-2xl border border-blue-200 bg-blue-50 p-5 text-center">
            <p className="font-semibold text-blue-700">
              Loading live queue status...
            </p>
          </div>
        )}

        {/* Queue error */}
        {queueError && (
          <div className="mb-7 rounded-2xl border border-red-200 bg-red-50 p-5">
            <p className="font-semibold text-red-700">
              {queueError}
            </p>

            <p className="mt-2 text-sm text-red-600">
              Queue status could not be refreshed.
              Please check your connection.
            </p>
          </div>
        )}
        {/* Notification */}
        {showNotification &&
          !loading &&
          !error &&
          !queueError &&
          queue &&
          queue.appointmentId === selectedAppointmentId &&
            ["BOOKED", "ARRIVED"].includes(queue.appointmentStatus) && (
          <div className="mb-7 flex items-start justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50 p-4">
            <div className="flex gap-3">
              <span className="text-2xl">🔔</span>
              <div>
                <h3 className="font-extrabold text-[#102A56]">
                  Queue Update
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  {sessionStatus !== "IN_PROGRESS"
                    ? `Your appointment number is ${patientQueue}. Please check your estimated consultation time.`
                    : patientsAhead === 0
                    ? `Your appointment number is ${patientQueue}. Please stay ready for your consultation.`
                    : `There are ${patientsAhead} patients ahead of you. Your appointment number is ${patientQueue}.`}
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowNotification(false)}
              className="text-xl font-bold text-slate-500 hover:text-slate-800"
              aria-label="Close notification"
            >
              ×
            </button>
          </div>
        )}

        {!loading &&
        !error &&
        !queueLoading &&
        !queueError &&
        selectedAppointment &&
        queue &&
        queue.appointmentId === selectedAppointmentId && (
          <>
        {/* Appointment information */}
        <div className="mb-7 grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl bg-gradient-to-br from-[#061C48] to-[#174B91] p-7 text-white shadow-lg lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-blue-200">
                  YOUR APPOINTMENT NUMBER
                </p>
                <h2 className="mt-3 text-6xl font-extrabold tracking-wider">
                  {patientQueue ?? "—"}
                </h2>
              </div>

              <div className="rounded-2xl border border-white/20 bg-white/10 p-4 text-center">
                <span className="text-3xl">🎫</span>
                <p className="mt-1 text-xs font-bold text-blue-100">
                  Booking Reference
                </p>
                <p className="mt-1 font-extrabold">{selectedAppointment?.bookingReference ?? "Not available"}</p>
              </div>
            </div>

            <div className="mt-7 border-t border-white/20 pt-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-blue-200">Doctor</p>
                  <p className="mt-1 font-bold">{selectedAppointment?.doctorName ?? "Not available"}</p>
                </div>
                <div>
                  <p className="text-sm text-blue-200">Speciality</p>
                  <p className="mt-1 font-bold">{selectedDoctor?.specialisationName ?? "Not available"}</p>
                </div>
                <div>
                  <p className="text-sm text-blue-200">Date</p>
                  <p className="mt-1 font-bold">{appointmentDate}</p>
                </div>
                <div>
                  <p className="text-sm text-blue-200">Consultation Type</p>
                  <p className="mt-1 font-bold">{consultationType}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Waiting time */}
          <div className="flex flex-col justify-center rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-3xl">
              ⏱️
            </div>

            <p className="mt-5 font-semibold text-slate-500">
              Estimated Consultation Time
            </p>

            <h2 className="mt-2 text-4xl font-extrabold text-[#102A56]">
              {estimatedTime}
            </h2>

            <p className="mt-2 text-sm font-semibold text-slate-600">
              Delay: {delayMinutes ?? "—"} min
            </p>

            <p className="mt-3 text-sm text-slate-500">
              Based on the current queue progress. Actual waiting time may
              change.
            </p>
          </div>
        </div>

        {/* Queue stats */}
        <div className="mb-8 grid gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-slate-500">
              Currently Calling
            </p>
            <h3 className="mt-3 text-4xl font-extrabold text-blue-700">
              {currentQueue ?? "—"}
            </h3>
            <p className="mt-2 text-xs text-slate-500">
              {currentQueue === null
                ? "No patient currently called"
                : "Current patient"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-slate-500">
              Patients Ahead
            </p>
            <h3 className="mt-3 text-4xl font-extrabold text-amber-600">
              {patientsAhead ?? "—"}
            </h3>
            <p className="mt-2 text-xs text-slate-500">
              Patients before your turn
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-slate-500">
              Session Status
            </p>

            <h3 className="mt-3 text-2xl font-extrabold text-green-600">
              {sessionStatus.replace(/_/g, " ")}
            </h3>

            <p className="mt-2 text-xs text-slate-500">
              Current consultation session status
            </p>
          </div>
        </div>
        {/* Queue progress */}
        <div className="mb-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-[#102A56]">
                Your Queue Progress
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Follow your position in the consultation queue.
              </p>
            </div>

            <span
              className={`rounded-full px-4 py-2 text-sm font-bold ${
                progressStep === 4
                  ? "bg-green-100 text-green-700"
                  : progressStep === 0
                  ? "bg-slate-100 text-slate-600"
                  : "bg-blue-100 text-blue-700"
              }`}
            >
              {progressLabel}
            </span>
          </div>

          <div className="mt-8">
            <div className="relative flex items-center justify-between">

              <div className="absolute left-0 right-0 top-5 h-2 rounded-full bg-slate-200" />

              <div
                className="absolute left-0 top-5 h-2 rounded-full bg-blue-600 transition-all duration-500"
                style={{
                  width: `${Math.max(0, progressStep - 1) * (100 / 3)}%`,
                }}
              />

              {["Booked", "In Queue", "Your Turn", "Completed"].map(
                (label, index) => (
                  <div
                    key={label}
                    className="relative z-10 flex flex-col items-center"
                  >
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-full text-xl font-bold ${
                        progressStep > index + 1 ||
                        progressStep === 4
                          ? "bg-green-500 text-white"
                          : progressStep === index + 1
                          ? "bg-blue-600 text-white"
                          : "border-4 border-slate-200 bg-white text-slate-400"
                      }`}
                    >
                      {progressStep > index + 1 ||
                      progressStep === 4
                        ? "✓"
                        : index + 1}
                    </div>

                    <p
                      className={`mt-3 text-xs font-bold ${
                        progressStep >= index + 1
                          ? "text-blue-700"
                          : "text-slate-500"
                      }`}
                    >
                      {label}
                    </p>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
        {/* Queue activity */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#061C48] to-[#102A56] px-6 py-5 text-white">
            <div>
              <h2 className="text-xl font-extrabold">
                Your Queue Status
              </h2>

              <p className="mt-1 text-sm text-blue-200">
                Latest available queue information
              </p>
            </div>

            <QueueIcon />
          </div>

          <div className="divide-y divide-slate-100">
            <div className="flex items-center justify-between gap-4 p-5">
              <p className="font-semibold text-slate-600">
                Appointment Status
              </p>

              <span className="rounded-full bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700">
                {progressLabel}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 p-5">
              <p className="font-semibold text-slate-600">
                Session Status
              </p>

              <span className="font-bold text-[#102A56]">
                {sessionStatus.replace(/_/g, " ")}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 p-5">
              <p className="font-semibold text-slate-600">
                Last Updated
              </p>

              <span className="text-sm font-bold text-[#102A56]">
                {lastUpdated
                  ? lastUpdated.toLocaleTimeString("en-LK", {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                      hour12: true,
                      timeZone: "Asia/Colombo",
                    })
                  : "Not updated yet"}
              </span>
            </div>

            <div className="bg-blue-50 p-5">
              <p className="text-sm font-semibold text-blue-700">
                {queueError
                  ? "Automatic refresh failed. Displayed data may be outdated."
                  : "Queue information refreshes automatically every 15 seconds."}
              </p>
            </div>
          </div>
        </div>
            </>
        )}
        {/* Help section */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl bg-blue-50 p-6 sm:flex-row">
          <div>
            <h3 className="font-extrabold text-[#102A56]">
              Need Assistance?
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Contact the hospital reception if you need help with your queue.
            </p>
          </div>

          <Link
            href="/appointments"
            className="rounded-xl bg-[#102A56] px-5 py-3 text-sm font-bold text-white hover:bg-blue-800"
          >
            My Appointments
          </Link>
        </div>
      </section>

      <footer className="bg-[#081B38] px-6 py-8 text-center text-sm text-blue-200">
        <p className="text-xl font-extrabold text-white">
          Medi<span className="text-blue-400">Channel</span>
        </p>
        <p className="mt-2">Better Healthcare. Easier Appointments.</p>
        <p className="mt-4">© 2026 MediChannel. All rights reserved.</p>
      </footer>
    </main>
  );
}
