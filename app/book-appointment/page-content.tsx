"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ApiError, protectedRequest } from "@/lib/api-client";

interface BackendDoctor {
  doctorId: number;
  fullName: string;
  specialisationId: number;
  specialisationName: string;
  slmcRegistrationNumber: string;
  qualifications: string | null;
  consultationFee: number;
  bio: string | null;
}

interface BackendSession {
  sessionId: number;
  doctorId: number;
  doctorName: string;
  roomId: number | null;
  sessionType: "PHYSICAL" | "ONLINE";
  startsAt: string;
  endsAt: string;
  effectiveStartsAt: string;
  effectiveEndsAt: string;
  bookingClosesAt: string;
  maxPatients: number;
  availableSlots: number;
  minutesPerPatient: number;
  delayMinutes: number;
  fee: number;
  status: string;
}

interface BackendAppointment {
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
  bookedFee: number;
  estimatedTime: string;
  sessionStartsAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
}

function getSessionDate(value: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

function formatSessionTime(value: string) {
  return new Date(value).toLocaleTimeString("en-LK", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Colombo",
  });
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
      <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="2" />
      <path d="M7 3V7M17 3V7M3 10H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
      <path d="M12 7V12L16 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function BookingContent() {
const searchParams = useSearchParams();
const requestedSessionId = searchParams.get("sessionId");

const [doctors, setDoctors] = useState<BackendDoctor[]>([]);
const [sessions, setSessions] = useState<BackendSession[]>([]);

const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(null);
const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);

const [consultationType, setConsultationType] = useState("");
const [selectedDate, setSelectedDate] = useState("");
const [selectedTime, setSelectedTime] = useState("");

const [reason, setReason] = useState("");

const [loading, setLoading] = useState(true);
const [submitting, setSubmitting] = useState(false);
const [error, setError] = useState("");

const [bookingConfirmed, setBookingConfirmed] = useState(false);
const [bookingReference, setBookingReference] = useState("");

const [bookingResult, setBookingResult] =
  useState<BackendAppointment | null>(null);

const doctor = doctors.find(
  (item) => item.doctorId === selectedDoctorId
);

const selectedSession = sessions.find(
  (item) => item.sessionId === selectedSessionId
);

useEffect(() => {
  const controller = new AbortController();

  async function loadBookingData() {
    setLoading(true);
    setError("");

    try {
      const [doctorData, sessionData] = await Promise.all([
        protectedRequest<BackendDoctor[]>(
          "customer/doctors",
          { signal: controller.signal }
        ),
        protectedRequest<BackendSession[]>(
          "customer/sessions",
          { signal: controller.signal }
        ),
      ]);

      if (controller.signal.aborted) return;

      const availableSessions = sessionData
        .filter(
          (session) =>
            session.status === "OPEN" &&
            session.availableSlots > 0 &&
            new Date(session.bookingClosesAt).getTime() > Date.now()
        )
        .sort(
          (a, b) =>
            new Date(a.effectiveStartsAt).getTime() -
            new Date(b.effectiveStartsAt).getTime()
        );

      setDoctors(doctorData);
      setSessions(availableSessions);

      const initialSession = requestedSessionId
        ? availableSessions.find(
            (session) =>
              String(session.sessionId) === requestedSessionId
          )
        : undefined;

      setSelectedDoctorId(null);
      setSelectedSessionId(null);
      setConsultationType("");
      setSelectedDate("");
      setSelectedTime("");

      if (initialSession) {
        setSelectedDoctorId(initialSession.doctorId);
        setSelectedSessionId(initialSession.sessionId);
        setSelectedDate(
          getSessionDate(initialSession.effectiveStartsAt)
        );

        setSelectedTime(String(initialSession.sessionId));

        setConsultationType(
          initialSession.sessionType === "ONLINE"
            ? "Online"
            : "Physical"
        );
      } else if (requestedSessionId) {
        setError(
          "The selected session is no longer available. Please select another session."
        );
      }
    } catch (err) {
      if (controller.signal.aborted) return;

      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load booking details."
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  void loadBookingData();

  return () => controller.abort();
}, [requestedSessionId]);

  const doctorSessions = sessions.filter(
  (session) => session.doctorId === selectedDoctorId
);

const filteredSessions = doctorSessions.filter(
  (session) =>
    session.sessionType === consultationType.toUpperCase()
);

const dates = Array.from(
  new Set(
    filteredSessions.map((session) =>
      getSessionDate(session.effectiveStartsAt)
    )
  )
).map((value) => ({
  value,
  label: new Date(value + "T00:00:00").toLocaleDateString(
    "en-GB",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  ),
}));

const times = filteredSessions
  .filter(
    (session) =>
      getSessionDate(session.effectiveStartsAt) === selectedDate
  )
  .map((session) => ({
    value: String(session.sessionId),
    label:
      formatSessionTime(session.effectiveStartsAt) +
      " - " +
      formatSessionTime(session.effectiveEndsAt),
    availableSlots: session.availableSlots,
  }));

  function handleDoctorChange(doctorId: number | null) {
  setSelectedDoctorId(doctorId);
  setConsultationType("");
  setSelectedDate("");
  setSelectedTime("");
  setSelectedSessionId(null);
  setError("");
}

function handleConsultationChange(type: string) {
  setConsultationType(type);
  setSelectedDate("");
  setSelectedTime("");
  setSelectedSessionId(null);
  setError("");
}

function handleDateChange(date: string) {
  setSelectedDate(date);
  setSelectedTime("");
  setSelectedSessionId(null);
  setError("");
}

function handleTimeChange(value: string) {
  const session = filteredSessions.find(
    (item) =>
      String(item.sessionId) === value &&
      getSessionDate(item.effectiveStartsAt) === selectedDate
  );

  setSelectedTime(session ? value : "");
  setSelectedSessionId(session?.sessionId ?? null);
  setError("");
}

  const formattedDate = selectedDate
  ? new Date(
      selectedDate + "T00:00:00"
    ).toLocaleDateString("en-GB", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  : "Not selected";

const formattedTime = selectedSession
  ? formatSessionTime(selectedSession.effectiveStartsAt) +
    " - " +
    formatSessionTime(selectedSession.effectiveEndsAt)
  : "Not selected";

  async function handleBooking() {
  if (submitting || bookingConfirmed || bookingResult) return;

  setError("");

  if (!doctor || !selectedSession) {
    setError("Please select a doctor and an available session.");
    return;
  }

  if (
    selectedSession.status !== "OPEN" ||
    selectedSession.availableSlots <= 0
  ) {
    setError("This session is no longer available.");
    return;
  }

  if (!reason.trim() || reason.trim().length > 1000) {
    setError("Please enter a valid reason for your visit.");
    return;
  }

  setSubmitting(true);

  try {
    const result = await protectedRequest<BackendAppointment>(
      "customer/appointments",
      {
        method: "POST",
        body: {
          sessionId: selectedSession.sessionId,
          reason: reason.trim(),
        },
      }
    );

    setBookingResult(result);
    setBookingReference(result.bookingReference);
    setBookingConfirmed(true);

  } catch (err) {
    setError(
      err instanceof ApiError
        ? err.message
        : "Unable to confirm booking. Please try again."
    );
  } finally {
    setSubmitting(false);
  }
}

  if (loading) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50">
      <p className="text-lg font-bold text-[#102A56]">
        Loading booking details...
      </p>
    </main>
  );
}

  return (
    <main className="min-h-screen bg-slate-50 font-sans text-slate-800">
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2">
            <svg viewBox="0 0 100 100" className="h-11 w-11" fill="none">
              <path d="M50 87 C40 78 9 55 9 33 C9 15 31 7 50 29 C69 7 91 15 91 33 C91 55 60 78 50 87Z" stroke="#102A56" strokeWidth="7" strokeLinejoin="round" />
              <path d="M12 51 H31 L40 39 L49 67 L58 32 L66 51 H77" stroke="#2563EB" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M75 15 V31 M67 23 H83" stroke="#2563EB" strokeWidth="5" strokeLinecap="round" />
            </svg>
            <span className="text-xl font-extrabold sm:text-2xl">
              <span className="text-[#102A56]">Medi</span>
              <span className="text-blue-600">Channel</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-bold text-[#102A56] md:flex">
            <Link href="/">Home</Link>
            <Link href="/doctors">Find Doctors</Link>
            <Link href="/appointments">My Appointments</Link>
            <Link href="/dashboard">Dashboard</Link>
          </nav>

          <Link href="/dashboard" className="rounded-xl bg-[#102A56] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800">
            My Dashboard
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-r from-[#061C48] via-[#102A56] to-[#07549A] px-6 py-12 text-white md:py-16">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blue-300/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-cyan-200">
            MediChannel Appointment System
          </p>
          <h1 className="text-4xl font-extrabold md:text-5xl">
            Book Appointment
          </h1>
          <p className="mt-3 text-lg text-blue-100">
            {doctor
              ? `Schedule your appointment with ${doctor.fullName}`
              : "Select a doctor and book your appointment"}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-8">
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700"
          >
            {error}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <label
            htmlFor="booking-doctor"
            className="mb-3 block font-bold text-[#102A56]"
          >
            Select Doctor
          </label>

          <select
            id="booking-doctor"
            value={selectedDoctorId ?? ""}
            disabled={submitting || bookingConfirmed}
            onChange={(e) =>
              handleDoctorChange(
                e.target.value ? Number(e.target.value) : null
              )
            }
            className="w-full rounded-xl border border-slate-300 bg-white p-4 text-sm font-semibold text-[#102A56] outline-none focus:border-blue-500"
          >
            <option value="">Choose a doctor</option>

            {doctors.map((item) => (
              <option
                key={item.doctorId}
                value={item.doctorId}
              >
                {item.fullName} - {item.specialisationName}
              </option>
            ))}
          </select>

          {doctors.length === 0 && (
            <p className="mt-3 text-sm text-slate-500">
              No doctors available.
            </p>
          )}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-7 px-5 py-10 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="grid gap-6 sm:grid-cols-[220px_1fr]">
            <div className="flex h-64 w-full items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-slate-100 sm:h-72">
              <svg
                viewBox="0 0 24 24"
                className="h-24 w-24 text-blue-300"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 22v-2a8 8 0 0 1 16 0v2" />
              </svg>
            </div>

            <div className="flex flex-col justify-center">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-extrabold text-[#102A56]">
                  {doctor?.fullName ?? "Please select a doctor"}
                </h2>
                {doctor && <span className="text-blue-600">✓</span>}
              </div>

              <p className="mt-2 font-semibold text-blue-700">
                {doctor?.qualifications ?? (doctor ? "Not available" : "Not selected")}
              </p>

              <div className="my-4 border-t border-slate-200" />

              <div className="space-y-3 text-sm">
                <p className="flex justify-between gap-3">
                  <span className="text-slate-500">Speciality</span>
                  <span className="font-bold text-[#102A56]">
                    {doctor?.specialisationName ?? "Not selected"}
                  </span>
                </p>
                <p className="flex justify-between gap-3">
                  <span className="text-slate-500">Experience</span>
                  <span className="font-bold text-[#102A56]">{"Not available"}</span>
                </p>
                <p className="flex justify-between gap-3">
                  <span className="text-slate-500">Registration</span>
                  <span className="font-bold text-[#102A56]">{doctor?.slmcRegistrationNumber ?? "Not selected"}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-sky-50 p-5">
            <h3 className="font-extrabold text-[#102A56]">
              <span className="mr-2 text-blue-600">ⓘ</span>
              About Doctor
            </h3>
            <p className="mt-2 leading-7 text-slate-700">
              {doctor?.bio ?? (doctor ? "No description available." : "Select a doctor to view details.")}
            </p>
          </div>

          <div className="mt-7">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-[#102A56]">
              <CalendarIcon />
              Available Sessions
            </h3>

            {!doctor ? (
              <p className="mb-4 text-sm text-slate-500">
                Please select a doctor first.
              </p>
            ) : doctorSessions.length === 0 ? (
              <p className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
                No available sessions for this doctor.
              </p>
            ) : !consultationType ? (
              <p className="mb-4 text-sm text-slate-500">
                Please select a consultation type.
              </p>
            ) : dates.length === 0 ? (
              <p className="mb-4 text-sm text-slate-500">
                No available dates for this consultation type.
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {dates.map((date) => (
                <button
                  key={date.value}
                  type="button"
                  onClick={() => handleDateChange(date.value)}
                  disabled={submitting || bookingConfirmed}
                  className={`rounded-xl border p-3 text-center text-sm font-bold transition ${
                    selectedDate === date.value
                      ? "border-[#102A56] bg-[#102A56] text-white shadow-lg"
                      : "border-slate-200 bg-white text-[#102A56] hover:border-blue-400 hover:bg-blue-50"
                  }`}
                >
                  <span className="block">
                    {new Date(date.value + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short" })}
                  </span>
                  <span className="mt-1 block text-xl">
                    {new Date(date.value + "T00:00:00").getDate()}
                  </span>
                  <span className="block text-xs">
                    {new Date(date.value + "T00:00:00").toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 bg-gradient-to-r from-[#061C48] to-[#102A56] px-6 py-5 text-white">
            <CalendarIcon />
            <h2 className="text-xl font-extrabold">Appointment Details</h2>
          </div>

          <div className="space-y-6 p-5 sm:p-7">
            <div>
              <label className="mb-3 block font-bold text-[#102A56]">
                Consultation Type
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleConsultationChange("Online")}
                    disabled={
                      submitting ||
                      bookingConfirmed ||
                      !doctorSessions.some(
                        (session) => session.sessionType === "ONLINE"
                      )
                    }
                  className={`rounded-xl border p-4 text-sm font-bold transition ${
                    consultationType === "Online"
                      ? "border-blue-700 bg-blue-700 text-white shadow-lg"
                      : "border-slate-200 text-[#102A56] hover:bg-blue-50"
                  }`}
                >
                  <span className="mb-1 block text-xl">▣</span>
                  Online Consultation
                </button>
                <button
                  type="button"
                  onClick={() => handleConsultationChange("Physical")}
                  disabled={
                    submitting ||
                    bookingConfirmed ||
                    !doctorSessions.some(
                      (session) => session.sessionType === "PHYSICAL"
                    )
                  }
                  className={`rounded-xl border p-4 text-sm font-bold transition ${
                    consultationType === "Physical"
                      ? "border-blue-700 bg-blue-700 text-white shadow-lg"
                      : "border-slate-200 text-[#102A56] hover:bg-blue-50"
                  }`}
                >
                  <span className="mb-1 block text-xl">♟</span>
                  Physical Consultation
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block font-bold text-[#102A56]">
                Select Date
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-slate-300 px-4 focus-within:border-blue-500">
                <CalendarIcon />
                <select
                  value={selectedDate}
                onChange={(e) => handleDateChange(e.target.value)}
                disabled={
                  submitting || bookingConfirmed || dates.length === 0
                }
                  className="h-12 w-full bg-transparent text-sm font-semibold text-slate-800 outline-none"
                >
                  <option value="">Select available date</option>
                  {dates.map((date) => (
                    <option key={date.value} value={date.value}>
                      {date.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block font-bold text-[#102A56]">
                Select Time
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-slate-300 px-4 focus-within:border-blue-500">
                <ClockIcon />
                <select
                  value={selectedTime}
                  onChange={(e) => handleTimeChange(e.target.value)}
                  disabled={
                    submitting || bookingConfirmed || times.length === 0
                  }
                  className="h-12 w-full bg-transparent text-sm font-semibold text-slate-800 outline-none"
                >
                  <option value="">Select available session</option>
                    {times.map((time) => (
                      <option key={time.value} value={time.value}>
                        {time.label} ({time.availableSlots} slots available)
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="font-bold text-[#102A56]">Reason for Visit</label>
                <span className="text-xs text-slate-400">{reason.length}/1000</span>
              </div>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={1000}
                disabled={submitting || bookingConfirmed}
                rows={3}
                placeholder="Briefly describe your reason for visit..."
                className="w-full resize-none rounded-xl border border-slate-300 p-4 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
            </div>

            <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-sky-50 p-5">
              <h3 className="mb-4 flex items-center gap-2 font-extrabold text-[#102A56]">
                <span className="text-xl">☑</span>
                Appointment Summary
              </h3>

              <div className="space-y-3 text-sm">
                <p className="flex justify-between gap-3">
                  <span className="text-slate-600">Doctor</span>
                  <span className="text-right font-bold text-[#102A56]">{doctor?.fullName ?? "Not selected"}</span>
                </p>
                <p className="flex justify-between gap-3">
                  <span className="text-slate-600">Speciality</span>
                  <span className="font-bold text-[#102A56]">{doctor?.specialisationName ?? "Not selected"}</span>
                </p>
                <p className="flex justify-between gap-3">
                  <span className="text-slate-600">Consultation</span>
                  <span className="font-bold text-[#102A56]">{consultationType || "Not selected"}</span>
                </p>
                <p className="flex justify-between gap-3">
                  <span className="text-slate-600">Date</span>
                  <span className="font-bold text-[#102A56]">{formattedDate}</span>
                </p>
                <p className="flex justify-between gap-3">
                  <span className="text-slate-600">Time</span>
                  <span className="text-right font-bold text-[#102A56]">{formattedTime}</span>
                </p>
                {selectedSession && (
                <p className="flex justify-between gap-3">
                  <span className="text-slate-600">
                    Available Slots
                  </span>
                  <span className="font-bold text-green-700">
                    {selectedSession.availableSlots}
                  </span>
                </p>
                )}
                <div className="border-t border-blue-200 pt-3">
                  <p className="flex justify-between gap-3 text-base">
                    <span className="font-bold text-[#102A56]">Consultation Fee</span>
                    <span className="font-extrabold text-blue-700">
                      {selectedSession
                        ? `Rs. ${selectedSession.fee.toLocaleString("en-LK", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}`
                        : "Not selected"}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleBooking}
              disabled={
              loading ||
              submitting ||
              bookingConfirmed ||
              bookingResult !== null ||
              !doctor ||
              !selectedSession ||
              !reason.trim()
          }
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#061C48] to-[#102A56] px-6 py-4 font-extrabold text-white shadow-lg transition hover:-translate-y-1 hover:from-blue-800 hover:to-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarIcon />
              {submitting
                ? "Confirming Booking..."
                : bookingResult
                  ? "Booking Completed"
                  : "Confirm Booking"}
            </button>

            <p className="text-center text-xs text-slate-400">
              Please review your appointment details before confirming.
            </p>
          </div>
        </div>
      </section>

      {bookingConfirmed && bookingResult && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#061C48]/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl text-green-600">
              ✓
            </div>
            <h2 className="mt-5 text-2xl font-extrabold text-[#102A56]">
              Booking Confirmed!
            </h2>
            <p className="mt-3 text-slate-500">
              Your appointment has been booked successfully.
            </p>
            <div className="my-6 rounded-2xl bg-blue-50 p-5">
              <p className="text-sm text-slate-500">Booking Reference</p>
              <p className="mt-1 text-2xl font-extrabold tracking-wider text-blue-700">
                {bookingReference}
              </p>
              <p className="mt-3 text-sm font-semibold text-[#102A56]">
                {bookingResult.doctorName}
              </p>

              <p className="mt-1 text-sm text-slate-600">
                {new Date(bookingResult.estimatedTime).toLocaleString(
                  "en-GB",
                  {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Colombo",
                  }
                )}
              </p>

              <p className="mt-3 text-sm font-semibold text-[#102A56]">
                Appointment Number: {bookingResult.appointmentNumber}
              </p>

              <p className="mt-2 text-sm text-slate-600">
                Consultation: {bookingResult.sessionType}
              </p>

              <p className="mt-2 font-bold text-blue-700">
                Rs. {bookingResult.bookedFee.toLocaleString("en-LK")}
              </p>

              <p className="mt-2 text-sm font-semibold text-green-700">
                Booking Status: {bookingResult.status}
              </p>

              <p className="mt-2 text-sm font-semibold text-amber-700">
                Payment Status: {bookingResult.paymentStatus}
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <Link href="/dashboard" className="rounded-xl bg-[#102A56] px-6 py-3 font-bold text-white hover:bg-blue-800">
                Go to Dashboard
              </Link>
              <Link href="/appointments" className="rounded-xl border border-blue-200 px-6 py-3 font-bold text-[#102A56] hover:bg-blue-50">
                My Appointments
              </Link>
              <Link
                href="/doctors"
                className="rounded-xl border border-slate-300 px-6 py-3 font-bold text-slate-600 hover:bg-slate-50"
              >
                Book Another Appointment
              </Link>
                          </div>
                        </div>
                      </div>
                    )}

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

export default function BookAppointment() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-lg font-bold text-[#102A56]">
          Loading appointment...
        </div>
      }
    >
      <BookingContent />
    </Suspense>
  );
}
