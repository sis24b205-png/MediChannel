"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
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

type ApiSpecialisation = {
  specialisationId: number;
  name: string;
  description?: string;
};

type ApiSession = {
  sessionId: number;
  doctorId: number;
  doctorName: string;
  roomId: number | null;
  sessionType: "PHYSICAL" | "ONLINE";
  startsAt: string;
  endsAt: string;
  bookingClosesAt: string;
  availableSlots: number;
  fee: number;
  status: string;
};

type Doctor = {
  id: number;
  name: string;
  speciality: string;
  qualification: string;
  slmc: string;
  fee: number;
  image: string;
  about: string;
  sessions: ApiSession[];
};

const doctorImages: Record<string, string> = {
  cardiology:
    "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=700&q=85",
  neurology:
    "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=700&q=85",
  paediatrics:
    "https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=700&q=85",
  dermatology:
    "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=700&q=85",
  orthopaedics:
    "https://images.unsplash.com/photo-1591604021695-0c69b7c05981?w=700&q=85",
  "general medicine":
    "https://images.unsplash.com/photo-1622902046580-2b47f47f5471?w=700&q=85",
};

function getDoctorImage(speciality: string) {
  return (
    doctorImages[speciality.toLowerCase()] ||
    "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=700&q=85"
  );
}

function Logo({ size = "h-12 w-12" }: { size?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`${size} shrink-0`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="MediChannel Heart Medical Logo"
    >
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
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    timeZone: "Asia/Colombo",
    day: "numeric",
    month: "short",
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
  return `LKR ${Number(value).toLocaleString("en-LK")}`;
}

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);

  // Specialisation list
  const [specialities, setSpecialities] = useState<string[]>([
    "All Specialisations",
  ]);

  const [search, setSearch] = useState("");
  const [speciality, setSpeciality] = useState("All Specialisations");
  const [consultationType, setConsultationType] = useState("ALL");
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // LOAD SPECIALISATIONS
  useEffect(() => {
    let active = true;

    async function loadSpecialisations() {
      try {
        const data = await apiRequest<ApiSpecialisation[]>(
          "/api/customer/specialisations"
        );

        if (active) {
          const names = Array.isArray(data)
            ? data.map((item) => item.name).filter(Boolean)
            : [];

          setSpecialities([
            "All Specialisations",
            ...Array.from(new Set(names)),
          ]);
        }
      } catch (error) {
        console.error("Unable to load specialisations:", error);
      }
    }

    loadSpecialisations();

    return () => {
      active = false;
    };
  }, []);

  // LOAD DOCTORS AND SESSIONS
  useEffect(() => {
    let active = true;

    async function loadDoctors() {
      try {
        setLoading(true);
        setError("");

        const apiDoctors = await apiRequest<ApiDoctor[]>(
          "/api/customer/doctors"
        );

        const doctorList = await Promise.all(
          apiDoctors.map(async (item) => {
            let sessions: ApiSession[] = [];

            try {
              sessions = await apiRequest<ApiSession[]>(
                `/api/customer/sessions?doctorId=${item.doctorId}`
              );
            } catch (sessionError) {
              console.error(
                `Unable to load sessions for doctor ${item.doctorId}`,
                sessionError
              );
            }

            return {
              id: item.doctorId,
              name: item.fullName,
              speciality: item.specialisationName,
              qualification: item.qualifications || "Not provided",
              slmc: item.slmcRegistrationNumber || "Not provided",
              fee: Number(item.consultationFee || 0),
              image: getDoctorImage(item.specialisationName),
              about:
                item.bio || "Doctor profile information is not available.",
              sessions: sessions || [],
            };
          })
        );

        if (active) {
          setDoctors(doctorList);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load doctors. Please try again."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDoctors();

    return () => {
      active = false;
    };
  }, []);

  // FILTER DOCTORS
  const filteredDoctors = useMemo(() => {
    return doctors.filter((doctor) => {
      const keyword = search.toLowerCase().trim();

      const matchesSearch =
        doctor.name.toLowerCase().includes(keyword) ||
        doctor.speciality.toLowerCase().includes(keyword) ||
        doctor.qualification.toLowerCase().includes(keyword);

      const matchesSpeciality =
        speciality === "All Specialisations" ||
        doctor.speciality === speciality;

      const matchesType =
        consultationType === "ALL" ||
        doctor.sessions.some(
          (session) =>
            session.sessionType === consultationType &&
            session.status === "OPEN" &&
            session.availableSlots > 0 &&
            new Date(session.bookingClosesAt).getTime() > Date.now()
        );

      return matchesSearch && matchesSpeciality && matchesType;
    });
  }, [doctors, search, speciality, consultationType]);

  const clearFilters = () => {
    setSearch("");
    setSpeciality("All Specialisations");
    setConsultationType("ALL");
  };

  const getOpenSessions = (doctor: Doctor) =>
    doctor.sessions.filter(
      (session) =>
        session.status === "OPEN" &&
        session.availableSlots > 0 &&
        new Date(session.bookingClosesAt).getTime() > Date.now()
    );

  return (
    <main className="min-h-screen bg-[#F1F6FF] text-slate-800">
      <header className="sticky top-0 z-40 border-b border-blue-100 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 md:px-10">
          <Link
            href="/patient/dashboard"
            className="flex items-center gap-2 text-[#102A56]"
          >
            <Logo />
            <span className="text-xl font-extrabold md:text-2xl">
              Medi<span className="text-blue-600">Channel</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <Link href="/patient/dashboard" className="hover:text-blue-700">
              Dashboard
            </Link>
            <Link href="/patient/find-doctor" className="text-blue-700">
              Find Doctors
            </Link>
            <Link
              href="/patient/appointments"
              className="hover:text-blue-700"
            >
              My Appointments
            </Link>
          </nav>

          <Link
            href="/patient/dashboard"
            className="rounded-xl bg-[#102A56] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800"
          >
            ← Dashboard
          </Link>
        </div>
      </header>

      {/* HERO SECTION */}

      <section className="relative overflow-hidden bg-gradient-to-r from-[#061C48] via-[#063879] to-[#0877D8] px-5 py-12 text-white md:py-16">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-blue-300/10 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-cyan-300/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-cyan-300">
            Lanka Care Hospital · MediChannel
          </p>

          <h1 className="max-w-2xl text-3xl font-extrabold leading-tight md:text-5xl">
            Find the Right Doctor,
            <br />
            Feel Better, <span className="text-cyan-300">Live Better.</span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-blue-100 md:text-base">
            Discover specialist doctors and book your hospital or online
            consultation easily. Your health deserves the right care.
          </p>

          <div className="mt-6 flex flex-wrap gap-5 text-xs font-semibold text-blue-100 md:text-sm">
            <span>✓ Specialist Doctors</span>
            <span>✓ Easy Appointments</span>
            <span>✓ Online Consultations</span>
          </div>
        </div>
      </section>

      {/* SEARCH FILTERS */}

      <section className="relative z-10 mx-auto -mt-7 max-w-7xl px-5">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xl shadow-blue-900/10 md:p-7">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-[#102A56]">
                Search for a Doctor
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Find the right specialist for your healthcare needs.
              </p>
            </div>
            <span className="hidden rounded-xl bg-blue-50 p-3 text-2xl sm:block">
              🩺
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-xs font-bold text-[#102A56]">
                Doctor Name or Qualification
              </label>

              <div className="flex h-12 items-center gap-3 rounded-xl border border-blue-200 px-4 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100">
                <span className="text-xl text-blue-600">⌕</span>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search doctor..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold text-[#102A56]">
                Specialisation
              </label>

              <select
                value={speciality}
                onChange={(e) => setSpeciality(e.target.value)}
                className="h-12 w-full rounded-xl border border-blue-200 bg-white px-4 text-sm outline-none focus:border-blue-600"
              >
                {specialities.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold text-[#102A56]">
                Consultation Type
              </label>

              <select
                value={consultationType}
                onChange={(e) => setConsultationType(e.target.value)}
                className="h-12 w-full rounded-xl border border-blue-200 bg-white px-4 text-sm outline-none focus:border-blue-600"
              >
                <option value="ALL">All Types</option>
                <option value="PHYSICAL">Physical Consultation</option>
                <option value="ONLINE">Online Consultation</option>
              </select>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-sm font-medium text-slate-500">
              {loading
                ? "Loading doctors..."
                : `${filteredDoctors.length} doctor(s) found`}
            </p>

            <button
              onClick={clearFilters}
              className="rounded-xl border border-blue-200 px-5 py-2.5 text-sm font-bold text-[#102A56] transition hover:bg-blue-50"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </section>

      {/* DOCTOR LIST */}

      <section className="mx-auto max-w-7xl px-5 py-12">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[2px] text-blue-600">
              Meet our specialists
            </p>

            <h2 className="mt-2 text-2xl font-extrabold text-[#102A56] md:text-3xl">
              Our Specialist Doctors
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Professional care from our medical specialists.
            </p>
          </div>

          {!loading && !error && (
            <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-bold text-blue-800">
              {filteredDoctors.length} Doctors Found
            </span>
          )}
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white px-5 py-20 text-center shadow-sm">
            <div className="mx-auto h-11 w-11 animate-spin rounded-full border-4 border-blue-100 border-t-blue-700" />

            <p className="mt-4 font-semibold text-[#102A56]">
              Loading doctors and sessions...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-white px-5 py-14 text-center">
            <div className="text-4xl">⚠️</div>

            <h3 className="mt-3 text-xl font-bold text-red-700">
              Unable to Load Doctors
            </h3>

            <p className="mt-2 text-sm text-slate-600">{error}</p>

            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-[#102A56] px-6 py-3 text-sm font-bold text-white"
            >
              Try Again
            </button>
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="rounded-2xl border border-blue-100 bg-white px-5 py-16 text-center">
            <div className="text-5xl">🔍</div>

            <h3 className="mt-4 text-xl font-bold text-[#102A56]">
              No Doctors Found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              No doctors match your search or filter.
            </p>

            <button
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-[#102A56] px-6 py-3 text-sm font-bold text-white"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDoctors.map((doctor) => {
              const openSessions = getOpenSessions(doctor);

              const totalSlots = openSessions.reduce(
                (sum, session) => sum + session.availableSlots,
                0
              );

              return (
                <article
                  key={doctor.id}
                  className="group overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative h-52 overflow-hidden bg-blue-50">
                    <img
                      src={doctor.image}
                      alt={doctor.name}
                      className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                    />

                    <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-blue-800 shadow">
                      {doctor.speciality}
                    </span>
                  </div>

                  <div className="p-5">
                    <h3 className="text-lg font-extrabold text-[#102A56]">
                      {doctor.name}
                    </h3>

                    <p className="mt-1 text-sm font-medium text-blue-700">
                      {doctor.qualification}
                    </p>

                    <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-slate-500">
                          SLMC Registration
                        </span>

                        <span className="text-right font-semibold text-[#102A56]">
                          {doctor.slmc}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <span className="text-slate-500">
                          Consultation Fee
                        </span>

                        <span className="font-extrabold text-blue-700">
                          {formatFee(doctor.fee)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 rounded-xl bg-blue-50 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#102A56]">
                          Available Sessions
                        </span>

                        <span className="text-xs font-bold text-emerald-700">
                          {openSessions.length} Sessions
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-slate-500">
                        {totalSlots} appointment slots available
                      </p>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <button
                        onClick={() => setSelectedDoctor(doctor)}
                        className="rounded-xl border border-blue-200 py-3 text-sm font-bold text-[#102A56] transition hover:bg-blue-50"
                      >
                        View Details
                      </button>

                      {openSessions.length > 0 ? (
                        <Link
                          href={`/patient/book-appointment?sessionId=${openSessions[0].sessionId}`}
                          className="rounded-xl bg-[#082D69] py-3 text-center text-sm font-bold text-white transition hover:bg-blue-800"
                        >
                          Book Now →
                        </Link>
                      ) : (
                        <button
                          disabled
                          className="cursor-not-allowed rounded-xl bg-slate-200 py-3 text-sm font-bold text-slate-500"
                        >
                          No Sessions
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* DOCTOR DETAILS MODAL */}

      {selectedDoctor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#061C48]/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedDoctor(null)}
        >
          <div
            className="my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-[#061C48] to-[#0877D8] px-6 py-5 text-white">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                  MediChannel profile
                </p>

                <h2 className="mt-1 text-lg font-extrabold">
                  Doctor Details
                </h2>
              </div>

              <button
                onClick={() => setSelectedDoctor(null)}
                className="rounded-full bg-white/15 px-3 py-1 text-2xl hover:bg-white/25"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="p-6">
              <div className="flex items-center gap-4">
                <img
                  src={selectedDoctor.image}
                  alt={selectedDoctor.name}
                  className="h-24 w-24 rounded-2xl object-cover object-top"
                />

                <div>
                  <h3 className="text-xl font-extrabold text-[#102A56]">
                    {selectedDoctor.name}
                  </h3>

                  <p className="mt-1 text-sm font-semibold text-blue-700">
                    {selectedDoctor.speciality}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {selectedDoctor.qualification}
                  </p>
                </div>
              </div>

              <p className="mt-5 text-sm leading-7 text-slate-600">
                {selectedDoctor.about}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-blue-50 p-4">
                  <p className="text-xs text-slate-500">
                    SLMC Registration
                  </p>

                  <p className="mt-1 break-words text-sm font-bold text-[#102A56]">
                    {selectedDoctor.slmc}
                  </p>
                </div>

                <div className="rounded-xl bg-blue-50 p-4">
                  <p className="text-xs text-slate-500">
                    Consultation Fee
                  </p>

                  <p className="mt-1 text-sm font-bold text-blue-700">
                    {formatFee(selectedDoctor.fee)}
                  </p>
                </div>
              </div>

              <h4 className="mt-7 font-extrabold text-[#102A56]">
                Available Sessions
              </h4>

              <div className="mt-3 space-y-3">
                {selectedDoctor.sessions.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                    No sessions are currently listed.
                  </p>
                ) : (
                  selectedDoctor.sessions.map((session) => {
                    const canBook =
                      session.status === "OPEN" &&
                      session.availableSlots > 0 &&
                      new Date(session.bookingClosesAt).getTime() > Date.now();

                    return (
                      <div
                        key={session.sessionId}
                        className="rounded-xl border border-blue-100 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#102A56]">
                            {formatDate(session.startsAt)}
                          </span>

                          <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                            {session.sessionType}
                          </span>
                        </div>

                        <p className="mt-2 text-sm text-slate-600">
                          {formatTime(session.startsAt)} –{" "}
                          {formatTime(session.endsAt)}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {session.roomId
                            ? `Room ID: ${session.roomId}`
                            : "Online consultation"}{" "}
                          · {session.availableSlots} slots available
                        </p>

                        <p className="mt-2 font-bold text-blue-700">
                          {formatFee(session.fee)}
                        </p>

                        {canBook ? (
                          <Link
                            href={`/patient/book-appointment?sessionId=${session.sessionId}`}
                            className="mt-3 block rounded-lg bg-[#082D69] py-3 text-center text-sm font-bold text-white hover:bg-blue-800"
                          >
                            Book This Session
                          </Link>
                        ) : (
                          <p className="mt-3 text-xs font-semibold text-red-600">
                            This session is not currently available for
                            booking.
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}

      <footer className="mt-8 bg-[#061C48] px-5 py-8 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 md:flex-row">
          <Link
            href="/patient/dashboard"
            className="flex items-center gap-2"
          >
            <Logo />

            <span className="text-xl font-extrabold">
              Medi<span className="text-cyan-300">Channel</span>
            </span>
          </Link>

          <p className="text-center text-xs text-blue-200">
            © 2026 MediChannel · Lanka Care Hospital, Colombo
          </p>

          <Link
            href="/patient/dashboard"
            className="text-sm font-semibold text-blue-200 hover:text-white"
          >
            Back to Dashboard ↑
          </Link>
        </div>
      </footer>
    </main>
  );
}