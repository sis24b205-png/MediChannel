"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type Specialisation = {
  specialisationId: number;
  name: string;
  description: string | null;
};

type Doctor = {
  doctorId: number;
  fullName: string;
  specialisationId: number;
  specialisationName: string;
  qualifications: string | null;
  consultationFee: number | null;
  bio: string | null;
};

type Session = {
  sessionId: number;
  doctorId: number;
  doctorName: string;
  sessionType: string;
  startsAt: string;
  endsAt: string;
  availableSlots: number;
  fee: number;
  status: string;
};

function MedicalLogo() {
  return (
    <Link href="/patient/Home" className="flex items-center gap-3">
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

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-LK", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function BookAppointmentPage() {
  const [specialisations, setSpecialisations] = useState<Specialisation[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);

  const [specialityId, setSpecialityId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [sessionType, setSessionType] = useState("PHYSICAL");
  const [selectedSession, setSelectedSession] = useState("");
  const [reason, setReason] = useState("");

  const [today, setToday] = useState("");
  const [loadingSpecialities, setLoadingSpecialities] = useState(true);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [booking, setBooking] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const now = new Date();

    const localDate = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");

    setToday(localDate);
    setDate(localDate);
  }, []);

  useEffect(() => {
    async function loadSpecialisations() {
      try {
        setError("");

        const data = await apiRequest<Specialisation[]>(
          "/api/customer/specialisations"
        );

        setSpecialisations(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load specialisations."
        );
      } finally {
        setLoadingSpecialities(false);
      }
    }

    loadSpecialisations();
  }, []);

  useEffect(() => {
    if (!specialityId) {
      setDoctors([]);
      setDoctorId("");
      setSessions([]);
      setSelectedSession("");
      return;
    }

    let active = true;

    async function loadDoctors() {
      setLoadingDoctors(true);
      setError("");
      setDoctorId("");
      setSessions([]);
      setSelectedSession("");

      try {
        const data = await apiRequest<Doctor[]>(
          `/api/customer/doctors?specialisationId=${encodeURIComponent(
            specialityId
          )}`
        );

        if (active) {
          setDoctors(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load doctors."
          );

          setDoctors([]);
        }
      } finally {
        if (active) {
          setLoadingDoctors(false);
        }
      }
    }

    loadDoctors();

    return () => {
      active = false;
    };
  }, [specialityId]);

  useEffect(() => {
    if (!doctorId || !date) {
      setSessions([]);
      setSelectedSession("");
      return;
    }

    let active = true;

    async function loadSessions() {
      setLoadingSessions(true);
      setError("");
      setSelectedSession("");

      const params = new URLSearchParams({
        doctorId,
        sessionType,
        date,
      });

      try {
        const data = await apiRequest<Session[]>(
          `/api/customer/sessions?${params.toString()}`
        );

        if (active) {
          setSessions(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load sessions."
          );

          setSessions([]);
        }
      } finally {
        if (active) {
          setLoadingSessions(false);
        }
      }
    }

    loadSessions();

    return () => {
      active = false;
    };
  }, [doctorId, date, sessionType]);

  async function handleBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedSession) {
      setError("Please select an available session.");
      return;
    }

    if (!reason.trim()) {
      setError("Please enter the reason for your appointment.");
      return;
    }

    setBooking(true);

    try {
      await apiRequest<unknown>("/api/customer/appointments", {
        method: "POST",
        body: JSON.stringify({
          sessionId: Number(selectedSession),
          reason: reason.trim(),
        }),
      });

      setSuccess("Your appointment has been booked successfully!");

      setReason("");
      setSelectedSession("");

      const params = new URLSearchParams({
        doctorId,
        sessionType,
        date,
      });

      const updatedSessions = await apiRequest<Session[]>(
        `/api/customer/sessions?${params.toString()}`
      );

      setSessions(updatedSessions);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Appointment booking failed."
      );
    } finally {
      setBooking(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F4F7FC]">
      {/* Header */}
      <header className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <MedicalLogo />

          <nav className="hidden items-center gap-7 text-sm font-medium text-gray-600 md:flex">
            <Link
              href="/patient/Home"
              className="transition hover:text-[#102A56]"
            >
              Home
            </Link>

            <Link
              href="/patient/find/doctors"
              className="transition hover:text-[#102A56]"
            >
              Find Doctors
            </Link>

            <Link
              href="/patient/dashboard"
              className="transition hover:text-[#102A56]"
            >
              Dashboard
            </Link>

            <Link
              href="/patient/appointments"
              className="transition hover:text-[#102A56]"
            >
              My Appointments
            </Link>
          </nav>

          <Link
            href="/patient/dashboard"
            className="rounded-lg bg-[#102A56] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#183D75]"
          >
            My Dashboard
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#102A56]">
        <div className="absolute inset-0 opacity-15">
          <div className="absolute -right-20 -top-32 h-96 w-96 rounded-full border-[45px] border-white" />
          <div className="absolute -bottom-48 left-1/3 h-96 w-96 rounded-full border-[45px] border-white" />
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-5 py-12 md:grid-cols-2 md:py-16">
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[3px] text-blue-200">
              MediChannel Healthcare
            </p>

            <h2 className="max-w-xl text-3xl font-bold leading-tight text-white md:text-5xl">
              Book Your Doctor Appointment
            </h2>

            <p className="mt-5 max-w-lg text-sm leading-7 text-blue-100 md:text-base">
              Choose your preferred doctor, select an available session and
              book your appointment easily.
            </p>

            <div className="mt-7 flex flex-wrap gap-3 text-sm text-white">
              <span className="rounded-full border border-white/30 px-4 py-2">
                ✓ Easy Booking
              </span>

              <span className="rounded-full border border-white/30 px-4 py-2">
                ✓ Trusted Doctors
              </span>
            </div>
          </div>

          <div className="hidden md:block">
            <img
              src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1000&q=85"
              alt="Doctor consulting a patient"
              className="h-64 w-full rounded-3xl object-cover shadow-2xl"
            />
          </div>
        </div>
      </section>

      {/* Booking Form */}
      <section className="mx-auto max-w-7xl px-5 py-10 md:py-14">
        <div className="mb-7">
          <p className="text-sm font-bold uppercase tracking-widest text-[#2471C8]">
            Appointment
          </p>

          <h2 className="mt-2 text-2xl font-bold text-[#102A56] md:text-3xl">
            Appointment Details
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Complete the details below to find and book an available session.
          </p>
        </div>

        <div className="grid items-start gap-7 lg:grid-cols-[1.6fr_0.8fr]">
          <form
            onSubmit={handleBooking}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-8"
          >
            {/* Specialisation */}
            <div className="mb-6">
              <label className="mb-2 block text-sm font-semibold text-[#102A56]">
                Medical Speciality
              </label>

              <select
                value={specialityId}
                onChange={(e) => setSpecialityId(e.target.value)}
                required
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#2471C8] focus:ring-2 focus:ring-blue-100"
              >
                <option value="">
                  {loadingSpecialities
                    ? "Loading specialities..."
                    : "Select a speciality"}
                </option>

                {specialisations.map((item) => (
                  <option
                    key={item.specialisationId}
                    value={item.specialisationId}
                  >
                    {item.name}
                  </option>
                ))}
              </select>

              {!loadingSpecialities && specialisations.length === 0 && (
                <p className="mt-2 text-xs text-orange-600">
                  No specialities found. Please check the backend data.
                </p>
              )}
            </div>

            {/* Doctor */}
            <div className="mb-6">
              <label className="mb-2 block text-sm font-semibold text-[#102A56]">
                Select Doctor
              </label>

              <select
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                disabled={!specialityId || loadingDoctors}
                required
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#2471C8] disabled:bg-gray-100"
              >
                <option value="">
                  {!specialityId
                    ? "First select a speciality"
                    : loadingDoctors
                    ? "Loading doctors..."
                    : "Select a doctor"}
                </option>

                {doctors.map((item) => (
                  <option key={item.doctorId} value={item.doctorId}>
                    {item.fullName} — {item.specialisationName}
                  </option>
                ))}
              </select>

              {specialityId && !loadingDoctors && doctors.length === 0 && (
                <p className="mt-2 text-xs text-orange-600">
                  No doctors available for this speciality.
                </p>
              )}
            </div>

            {/* Date */}
            <div className="mb-6">
              <label className="mb-2 block text-sm font-semibold text-[#102A56]">
                Appointment Date
              </label>

              <input
                type="date"
                value={date}
                min={today || undefined}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#2471C8] focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Session Type */}
            <div className="mb-6">
              <label className="mb-3 block text-sm font-semibold text-[#102A56]">
                Consultation Type
              </label>

              <div className="grid grid-cols-2 gap-3">
                {["PHYSICAL", "ONLINE"].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSessionType(type)}
                    className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                      sessionType === type
                        ? "border-[#102A56] bg-[#102A56] text-white"
                        : "border-gray-200 bg-white text-gray-600 hover:border-[#102A56]"
                    }`}
                  >
                    {type === "PHYSICAL" ? "🏥 Physical" : "💻 Online"}
                  </button>
                ))}
              </div>
            </div>

            {/* Available Sessions */}
            <div className="mb-6">
              <label className="mb-3 block text-sm font-semibold text-[#102A56]">
                Available Sessions
              </label>

              {!doctorId && (
                <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                  Select a doctor to see available sessions.
                </p>
              )}

              {loadingSessions && (
                <p className="rounded-xl bg-blue-50 p-4 text-sm text-blue-700">
                  Loading available sessions...
                </p>
              )}

              {!loadingSessions && doctorId && sessions.length === 0 && (
                <p className="rounded-xl bg-orange-50 p-4 text-sm text-orange-700">
                  No available sessions found for this selection.
                </p>
              )}

              <div className="space-y-3">
                {sessions.map((session) => {
                  const isSelected =
                    selectedSession === String(session.sessionId);

                  return (
                    <button
                      key={session.sessionId}
                      type="button"
                      disabled={
                        session.availableSlots <= 0 ||
                        session.status !== "OPEN"
                      }
                      onClick={() =>
                        setSelectedSession(String(session.sessionId))
                      }
                      className={`w-full rounded-xl border p-4 text-left transition ${
                        isSelected
                          ? "border-[#2471C8] bg-blue-50 ring-2 ring-blue-100"
                          : "border-gray-200 bg-white hover:border-blue-300"
                      } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#102A56]">
                          {formatDateTime(session.startsAt)}
                        </span>

                        <span className="text-sm font-bold text-[#2471C8]">
                          LKR {Number(session.fee).toLocaleString("en-LK")}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-gray-500">
                        {session.availableSlots} available slot(s)
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {session.sessionType} · {session.status}
                      </p>

                      {isSelected && (
                        <p className="mt-2 text-xs font-bold text-[#2471C8]">
                          ✓ Selected
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Reason */}
            <div className="mb-7">
              <label className="mb-2 block text-sm font-semibold text-[#102A56]">
                Reason for Appointment
              </label>

              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
                maxLength={1000}
                rows={4}
                placeholder="Briefly describe why you need this appointment..."
                className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-700 outline-none placeholder:text-gray-400 focus:border-[#2471C8] focus:ring-2 focus:ring-blue-100"
              />

              <p className="mt-1 text-right text-xs text-gray-400">
                {reason.length}/1000
              </p>
            </div>

            {/* Error */}
            {error && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* Success */}
            {success && (
              <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                {success}

                <p className="mt-2">
                  <Link
                    href="/patient/appointments"
                    className="font-bold underline"
                  >
                    View My Appointments
                  </Link>
                </p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={booking || !selectedSession}
              className="w-full rounded-xl bg-[#102A56] px-6 py-4 text-sm font-bold text-white shadow-lg shadow-blue-900/10 transition hover:bg-[#1B4179] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {booking ? "Booking Appointment..." : "Book Appointment →"}
            </button>

            <p className="mt-4 text-center text-xs text-gray-400">
              Your appointment request will be submitted securely.
            </p>
          </form>

          {/* Side Information */}
          <aside className="space-y-5">
            <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=900&q=85"
                alt="Healthcare professional"
                className="h-56 w-full object-cover"
              />

              <div className="p-6">
                <h3 className="text-lg font-bold text-[#102A56]">
                  Quality Healthcare
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Connect with healthcare professionals and choose an
                  appointment session that suits your needs.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-bold text-[#102A56]">
                Booking Guide
              </h3>

              <div className="mt-5 space-y-5">
                {[
                  [
                    "01",
                    "Choose Speciality",
                    "Select the medical speciality you need.",
                  ],
                  [
                    "02",
                    "Select Doctor",
                    "Choose a doctor from the available list.",
                  ],
                  [
                    "03",
                    "Choose Session",
                    "Select a date and available session.",
                  ],
                  [
                    "04",
                    "Confirm Booking",
                    "Enter your reason and submit your booking.",
                  ],
                ].map(([number, title, description]) => (
                  <div key={number} className="flex gap-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-[#2471C8]">
                      {number}
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-[#102A56]">
                        {title}
                      </h4>

                      <p className="mt-1 text-xs leading-5 text-gray-500">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#102A56] p-6 text-white">
              <p className="text-sm font-semibold">Need assistance?</p>

              <p className="mt-2 text-xs leading-6 text-blue-100">
                If you have trouble booking an appointment, please contact
                the hospital support team.
              </p>
            </div>
          </aside>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white px-5 py-6 text-center text-xs text-gray-500">
        © 2026 MediChannel. All rights reserved.
      </footer>
    </main>
  );
}