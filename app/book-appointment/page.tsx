"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiRequest } from "@/lib/api";

type ApiDoctor = {
  doctorId: number;
  fullName: string;
  specialisationId: number;
  specialisationName: string;
  slmcRegistrationNumber: string;
  qualifications: string;
  consultationFee: number;
  bio: string;
};

type ApiSession = {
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
};

type BookingResponse = {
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
  estimatedTime: string | null;
  sessionStartsAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    timeZone: "Asia/Colombo",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-GB", {
    timeZone: "Asia/Colombo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatFee(value: number) {
  return `Rs. ${Number(value).toLocaleString("en-LK")}`;
}

function MediChannelLogo({
  size = "h-12 w-12",
}: {
  size?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`${size} shrink-0`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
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

function BookingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const sessionIdParam = searchParams.get("sessionId");

  const [doctors, setDoctors] = useState<ApiDoctor[]>([]);
  const [sessions, setSessions] = useState<ApiSession[]>([]);
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [booking, setBooking] = useState<BookingResponse | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        setLoading(true);
        setError("");

        const [doctorData, sessionData] = await Promise.all([
          apiRequest<ApiDoctor[]>("/api/customer/doctors"),
          apiRequest<ApiSession[]>("/api/customer/sessions"),
        ]);

        if (active) {
          setDoctors(doctorData || []);
          setSessions(sessionData || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load appointment details."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, []);

  const selectedSession = sessions.find(
    (session) =>
      String(session.sessionId) === sessionIdParam
  );

  const selectedDoctor = selectedSession
    ? doctors.find(
        (doctor) => doctor.doctorId === selectedSession.doctorId
      )
    : undefined;

  const sessionStart =
    selectedSession?.effectiveStartsAt || selectedSession?.startsAt;

  const sessionEnd =
    selectedSession?.effectiveEndsAt || selectedSession?.endsAt;

  const sessionCanBook = Boolean(
    selectedSession &&
      selectedSession.status === "OPEN" &&
      selectedSession.availableSlots > 0 &&
      sessionStart &&
      new Date(sessionStart).getTime() > Date.now() &&
      selectedSession.bookingClosesAt &&
      new Date(selectedSession.bookingClosesAt).getTime() > Date.now()
  );

  async function handleBooking() {
    if (!selectedSession) {
      setError("Please select a valid appointment session.");
      return;
    }

    if (!sessionCanBook) {
      setError("This session is no longer available for booking.");
      return;
    }

    if (reason.trim().length < 5) {
      setError("Please enter a reason with at least 5 characters.");
      return;
    }

    if (reason.trim().length > 1000) {
      setError("Your reason cannot exceed 1000 characters.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const result = await apiRequest<BookingResponse>(
        "/api/customer/appointments",
        {
          method: "POST",
          body: JSON.stringify({
            sessionId: selectedSession.sessionId,
            reason: reason.trim(),
          }),
        }
      );

      setBooking(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Appointment booking failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F1F6FF]">
      <header className="border-b border-blue-100 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 md:px-10">
          <Link href="/" className="flex items-center gap-2">
            <MediChannelLogo />
            <span className="text-xl font-extrabold text-[#102A56]">
              Medi<span className="text-blue-600">Channel</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <Link href="/">Home</Link>
            <Link href="/doctors">Find Doctors</Link>
            <Link href="/dashboard">Dashboard</Link>
          </nav>

          <Link
            href="/my-appointments"
            className="rounded-lg bg-[#082D69] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
          >
            My Appointments
          </Link>
        </div>
      </header>

      <section className="bg-gradient-to-r from-[#061C48] via-[#063879] to-[#0877D8] px-5 py-9 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold text-cyan-200">
            MEDICHANNEL APPOINTMENT SYSTEM
          </p>
          <h1 className="mt-2 text-3xl font-extrabold md:text-4xl">
            Book Your Appointment
          </h1>
          <p className="mt-3 text-sm text-blue-100">
            Choose your consultation and confirm your appointment easily.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-10">
        {loading ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-700" />
            <p className="mt-4 font-semibold text-[#102A56]">
              Loading appointment details...
            </p>
          </div>
        ) : error && !selectedSession ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
            <h2 className="text-xl font-bold text-red-700">
              Unable to Load Appointment
            </h2>
            <p className="mt-3 text-sm text-slate-600">{error}</p>
            <Link
              href="/doctors"
              className="mt-6 inline-block rounded-lg bg-[#082D69] px-6 py-3 text-sm font-bold text-white"
            >
              Find Doctors
            </Link>
          </div>
        ) : !sessionIdParam || !selectedSession || !selectedDoctor ? (
          <div className="rounded-2xl border border-blue-100 bg-white p-8 text-center shadow-sm">
            <div className="text-5xl">📅</div>
            <h2 className="mt-4 text-2xl font-extrabold text-[#102A56]">
              Select an Appointment Session
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              Please go to Find Doctors and choose an available session before
              booking.
            </p>
            <Link
              href="/doctors"
              className="mt-6 inline-block rounded-xl bg-[#082D69] px-6 py-3 text-sm font-bold text-white hover:bg-blue-800"
            >
              Find Available Sessions
            </Link>
          </div>
        ) : (
          <div className="grid gap-7 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-6">
              <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-xl">
                    👨‍⚕️
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-[#102A56]">
                      Doctor Information
                    </h2>
                    <p className="text-xs text-slate-500">
                      Your selected specialist
                    </p>
                  </div>
                </div>

                <h3 className="text-lg font-extrabold text-[#102A56]">
                  {selectedDoctor.fullName}
                </h3>
                <p className="mt-1 text-sm font-semibold text-blue-700">
                  {selectedDoctor.specialisationName}
                </p>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500">Qualifications</span>
                    <span className="text-right font-semibold text-[#102A56]">
                      {selectedDoctor.qualifications || "Not available"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500">SLMC Registration</span>
                    <span className="text-right font-semibold text-[#102A56]">
                      {selectedDoctor.slmcRegistrationNumber || "Not available"}
                    </span>
                  </div>
                </div>

                {selectedDoctor.bio && (
                  <p className="mt-4 border-t border-blue-100 pt-4 text-sm leading-6 text-slate-600">
                    {selectedDoctor.bio}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-100 text-xl">
                    📅
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-[#102A56]">
                      Session Information
                    </h2>
                    <p className="text-xs text-slate-500">
                      Your selected consultation session
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between gap-3">
                    <span className="text-sm text-slate-500">Date</span>
                    <span className="text-right text-sm font-bold text-[#102A56]">
                      {formatDate(sessionStart!)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-sm text-slate-500">Time</span>
                    <span className="text-right text-sm font-bold text-[#102A56]">
                      {formatTime(sessionStart!)}
                      {sessionEnd && ` – ${formatTime(sessionEnd)}`}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-sm text-slate-500">
                      Consultation Type
                    </span>
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                      {selectedSession.sessionType === "ONLINE"
                        ? "Online"
                        : "Physical"}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-sm text-slate-500">Location</span>
                    <span className="text-right text-sm font-bold text-[#102A56]">
                      {selectedSession.sessionType === "ONLINE"
                        ? "Online Consultation"
                        : selectedSession.roomId
                          ? `Room ${selectedSession.roomId}`
                          : "Hospital"}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-sm text-slate-500">
                      Available Slots
                    </span>
                    <span className="text-sm font-bold text-emerald-700">
                      {selectedSession.availableSlots}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-sm text-slate-500">Session ID</span>
                    <span className="text-sm font-semibold text-[#102A56]">
                      {selectedSession.sessionId}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="h-fit rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-xl">
                  📝
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-[#102A56]">
                    Confirm Booking
                  </h2>
                  <p className="text-xs text-slate-500">
                    Enter your consultation reason
                  </p>
                </div>
              </div>

              <label
                htmlFor="reason"
                className="mb-2 block text-sm font-bold text-[#102A56]"
              >
                Reason for Consultation
              </label>

              <textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={5}
                maxLength={1000}
                placeholder="Briefly explain why you need this consultation..."
                className="w-full resize-none rounded-xl border border-blue-200 p-4 text-sm text-slate-700 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />

              <p className="mt-1 text-right text-xs text-slate-400">
                {reason.length}/1000 characters
              </p>

              <div className="mt-6 rounded-xl bg-blue-50 p-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Consultation Fee</span>
                  <span className="font-bold text-[#102A56]">
                    {formatFee(selectedSession.fee)}
                  </span>
                </div>
                <div className="mt-3 flex justify-between border-t border-blue-200 pt-3">
                  <span className="font-extrabold text-[#102A56]">
                    Total
                  </span>
                  <span className="text-xl font-extrabold text-blue-700">
                    {formatFee(selectedSession.fee)}
                  </span>
                </div>
              </div>

              {error && (
                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {!sessionCanBook && (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  This session is not currently available for booking. Please
                  select another session.
                </div>
              )}

              <button
                onClick={handleBooking}
                disabled={
                  submitting ||
                  !sessionCanBook ||
                  reason.trim().length < 5
                }
                className="mt-6 w-full rounded-xl bg-[#082D69] px-5 py-4 text-sm font-extrabold text-white shadow-lg transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {submitting ? "Booking..." : "Confirm Appointment"}
              </button>

              <p className="mt-4 text-center text-xs leading-5 text-slate-500">
                Your appointment will be saved securely in MediChannel.
              </p>

              <Link
                href="/doctors"
                className="mt-4 block text-center text-sm font-semibold text-blue-700 hover:underline"
              >
                ← Choose Another Doctor
              </Link>
            </div>
          </div>
        )}
      </section>

      {booking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061C48]/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-700">
              ✓
            </div>

            <h2 className="mt-5 text-2xl font-extrabold text-[#102A56]">
              Appointment Booked!
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Your appointment has been successfully saved.
            </p>

            <div className="mt-6 rounded-xl bg-blue-50 p-5 text-left">
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500">Booking Reference</span>
                <span className="font-extrabold text-blue-800">
                  {booking.bookingReference}
                </span>
              </div>

              <div className="mt-3 flex justify-between gap-3 text-sm">
                <span className="text-slate-500">Appointment Number</span>
                <span className="font-bold text-[#102A56]">
                  {booking.appointmentNumber}
                </span>
              </div>

              <div className="mt-3 flex justify-between gap-3 text-sm">
                <span className="text-slate-500">Doctor</span>
                <span className="text-right font-bold text-[#102A56]">
                  {booking.doctorName}
                </span>
              </div>

              <div className="mt-3 flex justify-between gap-3 text-sm">
                <span className="text-slate-500">Consultation</span>
                <span className="font-bold text-[#102A56]">
                  {booking.sessionType === "ONLINE" ? "Online" : "Physical"}
                </span>
              </div>

              <div className="mt-3 flex justify-between gap-3 text-sm">
                <span className="text-slate-500">Payment Status</span>
                <span className="font-bold text-amber-700">
                  {booking.paymentStatus}
                </span>
              </div>

              <div className="mt-3 flex justify-between gap-3 border-t border-blue-200 pt-3 text-sm">
                <span className="font-bold text-[#102A56]">Fee</span>
                <span className="font-extrabold text-blue-700">
                  {formatFee(booking.bookedFee)}
                </span>
              </div>
            </div>

            <button
              onClick={() => router.push("/my-appointments")}
              className="mt-6 w-full rounded-xl bg-[#082D69] px-5 py-3.5 text-sm font-bold text-white hover:bg-blue-800"
            >
              View My Appointments
            </button>

            <Link
              href="/dashboard"
              className="mt-4 block text-sm font-semibold text-blue-700 hover:underline"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      )}

      <footer className="bg-[#061C48] px-5 py-7 text-center text-xs text-blue-200">
        © 2026 MediChannel · Lanka Care Hospital, Colombo
      </footer>
    </main>
  );
}

export default function BookAppointmentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F1F6FF] text-[#102A56]">
          Loading appointment page...
        </div>
      }
    >
      <BookingContent />
    </Suspense>
  );
}