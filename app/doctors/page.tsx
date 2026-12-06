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

function MediChannelLogo({
  size = "h-16 w-16",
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
  return `Rs. ${Number(value).toLocaleString("en-LK")}`;
}

export default function FindDoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [search, setSearch] = useState("");
  const [speciality, setSpeciality] = useState("All Specialisations");
  const [consultationType, setConsultationType] = useState("ALL");
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
            const sessions = await apiRequest<ApiSession[]>(
              `/api/customer/sessions?doctorId=${item.doctorId}`
            );

            return {
              id: item.doctorId,
              name: item.fullName,
              speciality: item.specialisationName,
              qualification: item.qualifications || "Qualification not available",
              slmc: item.slmcRegistrationNumber || "Not available",
              fee: Number(item.consultationFee || 0),
              image: getDoctorImage(item.specialisationName),
              about: item.bio || "Doctor profile information is not available.",
              sessions: sessions || [],
            };
          })
        );

        if (active) {
          console.log("API Doctors Response:", apiDoctors);
          console.log("Doctors Count:", apiDoctors.length);
          console.log("Mapped Doctors:", doctorList);
          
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

  const specialities = useMemo(() => {
    return [
      "All Specialisations",
      ...Array.from(
        new Set(doctors.map((doctor) => doctor.speciality).filter(Boolean))
      ),
    ];
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doctor) => {
      const matchesSearch =
        doctor.name.toLowerCase().includes(search.toLowerCase()) ||
        doctor.speciality.toLowerCase().includes(search.toLowerCase());

      const matchesSpeciality =
        speciality === "All Specialisations" ||
        doctor.speciality === speciality;

      const matchesType =
        consultationType === "ALL" ||
        doctor.sessions.some(
          (session) =>
            session.sessionType === consultationType &&
            session.status === "OPEN" &&
            session.availableSlots > 0
        );

      return matchesSearch && matchesSpeciality && matchesType;
    });
  }, [doctors, search, speciality, consultationType]);

  return (
    <main className="min-h-screen bg-[#F1F6FF]">
      <header className="sticky top-0 z-40 border-b border-blue-100 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 md:px-10">
          <Link href="/" className="flex items-center gap-2">
            <MediChannelLogo size="h-12 w-12" />
            <span className="text-xl font-extrabold tracking-tight text-[#102A56] md:text-2xl">
              Medi<span className="text-blue-600">Channel</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <Link href="/">Home</Link>
            <Link href="/doctors" className="text-blue-700">
              Find Doctors
            </Link>
            <Link href="/dashboard">Dashboard</Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden rounded-lg px-4 py-2 text-sm font-bold text-[#102A56] hover:bg-blue-50 sm:block"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-[#082D69] px-4 py-2.5 text-sm font-bold text-white shadow-md hover:bg-blue-800"
            >
              Register
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-r from-[#061C48] via-[#063879] to-[#0877D8] px-5 py-8 text-white md:py-10">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-blue-300/10 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-cyan-300/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <h1 className="text-3xl font-extrabold leading-tight md:text-4xl">
            Find the Right Doctor,
            <br />
            Feel Better, <span className="text-cyan-300">Live Better.</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 md:text-base">
            Discover experienced doctors and book your hospital or online
            consultation with ease.
          </p>

          <div className="mt-5 flex flex-wrap gap-5 text-xs font-semibold text-blue-100 md:text-sm">
            <span>✓ Experienced Doctors</span>
            <span>✓ Easy Appointments</span>
            <span>✓ Online Consultations</span>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-5 max-w-7xl px-5">
        <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-lg shadow-blue-900/10 md:p-5">
          <div className="mb-4">
            <h2 className="text-lg font-extrabold text-[#102A56]">
              Search for a Doctor
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Find the right specialist for your healthcare needs.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#102A56]">
                Doctor Name or Specialisation
              </label>
              <div className="flex h-11 items-center gap-2 rounded-xl border border-blue-200 px-3 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100">
                <span className="text-lg text-blue-600">⌕</span>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search doctor..."
                  className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#102A56]">
                Specialisation
              </label>
              <select
                value={speciality}
                onChange={(e) => setSpeciality(e.target.value)}
                className="h-11 w-full rounded-xl border border-blue-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-600"
              >
                {specialities.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#102A56]">
                Consultation Type
              </label>
              <select
                value={consultationType}
                onChange={(e) => setConsultationType(e.target.value)}
                className="h-11 w-full rounded-xl border border-blue-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-600"
              >
                <option value="ALL">All Types</option>
                <option value="PHYSICAL">Physical Consultation</option>
                <option value="ONLINE">Online Consultation</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-[#102A56]">
              Our Specialist Doctors
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Professional care from experienced medical specialists.
            </p>
          </div>

          {!loading && !error && (
            <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-bold text-blue-800">
              {filteredDoctors.length} Doctors Found
            </span>
          )}
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white px-5 py-16 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-700" />
            <p className="mt-4 font-semibold text-[#102A56]">
              Loading doctors and sessions...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-white px-5 py-12 text-center">
            <h3 className="text-xl font-bold text-red-700">
              Unable to Load Doctors
            </h3>
            <p className="mt-3 text-sm text-slate-600">{error}</p>
            <p className="mt-2 text-xs text-slate-500">
              Please make sure you are logged in and the backend is running.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-[#082D69] px-5 py-2.5 text-sm font-bold text-white"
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
              onClick={() => {
                setSearch("");
                setSpeciality("All Specialisations");
                setConsultationType("ALL");
              }}
              className="mt-5 rounded-lg bg-[#082D69] px-5 py-2.5 text-sm font-bold text-white"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDoctors.map((doctor) => {
              const openSessions = doctor.sessions.filter(
                (session) =>
                  session.status === "OPEN" &&
                  session.availableSlots > 0 &&
                  new Date(session.bookingClosesAt).getTime() > Date.now()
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

                    <div className="mt-4 space-y-2 text-sm text-slate-600">
                      <div className="flex justify-between gap-2">
                        <span>Registration</span>
                        <span className="text-right font-semibold text-[#102A56]">
                          {doctor.slmc}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span>Consultation Fee</span>
                        <span className="font-extrabold text-blue-700">
                          {formatFee(doctor.fee)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl bg-blue-50 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#102A56]">
                          Available Sessions
                        </span>
                        <span className="text-xs font-bold text-emerald-700">
                          {openSessions.length} Sessions
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {openSessions.reduce(
                          (total, session) =>
                            total + session.availableSlots,
                          0
                        )}{" "}
                        appointment slots available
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
                          href={`/book-appointment?sessionId=${openSessions[0].sessionId}`}
                          className="rounded-xl bg-[#082D69] py-3 text-center text-sm font-bold text-white transition hover:bg-blue-800"
                        >
                          Book Now
                        </Link>
                      ) : (
                        <button
                          disabled
                          className="cursor-not-allowed rounded-xl bg-slate-300 py-3 text-sm font-bold text-slate-600"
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

      {selectedDoctor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#061C48]/70 p-4 backdrop-blur-sm"
          onClick={() => setSelectedDoctor(null)}
        >
          <div
            className="my-auto w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-[#061C48] to-[#0877D8] px-6 py-4 text-white">
              <h2 className="text-lg font-extrabold">Doctor Details</h2>
              <button
                onClick={() => setSelectedDoctor(null)}
                className="text-2xl leading-none"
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
                  className="h-24 w-24 rounded-xl object-cover object-top"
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

              <p className="mt-5 text-sm leading-6 text-slate-600">
                {selectedDoctor.about}
              </p>

              <div className="mt-5 rounded-xl bg-blue-50 p-3">
                <p className="text-xs text-slate-500">Consultation Fee</p>
                <p className="mt-1 font-bold text-blue-700">
                  {formatFee(selectedDoctor.fee)}
                </p>
              </div>

              <h4 className="mt-6 font-extrabold text-[#102A56]">
                Available Sessions
              </h4>

              <div className="mt-3 space-y-3">
                {selectedDoctor.sessions.length === 0 ? (
                  <p className="text-sm text-slate-500">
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
                        className="rounded-xl border border-blue-100 p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#102A56]">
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

                        <p className="mt-1 text-sm font-bold text-blue-700">
                          {formatFee(session.fee)}
                        </p>

                        {canBook ? (
                          <Link
                            href={`/book-appointment?sessionId=${session.sessionId}`}
                            className="mt-3 block rounded-lg bg-[#082D69] py-2.5 text-center text-sm font-bold text-white hover:bg-blue-800"
                          >
                            Book This Session
                          </Link>
                        ) : (
                          <p className="mt-3 text-xs font-semibold text-red-600">
                            This session is not currently available for booking.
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

      <footer className="bg-[#061C48] px-5 py-8 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 md:flex-row">
          <Link href="/" className="flex items-center gap-2">
            <MediChannelLogo size="h-10 w-10" />
            <span className="text-xl font-extrabold">
              Medi<span className="text-cyan-300">Channel</span>
            </span>
          </Link>

          <p className="text-center text-xs text-blue-200">
            © 2026 MediChannel · Lanka Care Hospital, Colombo
          </p>

          <Link
            href="/"
            className="text-sm font-semibold text-blue-200 hover:text-white"
          >
            Back to Home ↑
          </Link>
        </div>
      </footer>
    </main>
  );
}