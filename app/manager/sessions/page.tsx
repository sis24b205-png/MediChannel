"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type Doctor = {
  doctorId: number;
  fullName: string;
};

type Session = {
  sessionId: number;
  doctorId: number;
  roomId: number | null;
  startsAt: string;
  endsAt: string;
  sessionType: "PHYSICAL" | "ONLINE";
  maxPatients: number;
  minutesPerPatient: number;
  fee: number;
  status: string;
  delayMinutes?: number;
  lastIssuedNumber?: number;
  nowServingNumber?: number;
};

type PageResponse<T> = {
  content?: T[];
};

function getItems<T>(response: T[] | PageResponse<T>): T[] {
  if (Array.isArray(response)) return response;
  return response?.content ?? [];
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString();
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ManagerSessionsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [type, setType] = useState<"PHYSICAL" | "ONLINE">("PHYSICAL");
  const [roomId, setRoomId] = useState("");
  const [maxPatients, setMaxPatients] = useState("20");
  const [minutesPerPatient, setMinutesPerPatient] = useState("10");
  const [fee, setFee] = useState("2500");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [doctorResponse, sessionResponse] = await Promise.all([
        apiRequest<Doctor[] | PageResponse<Doctor>>(
          "/api/manager/doctors?page=0&size=100"
        ),
        apiRequest<Session[] | PageResponse<Session>>(
          "/api/manager/sessions?page=0&size=100"
        ),
      ]);

      setDoctors(getItems(doctorResponse));
      setSessions(getItems(sessionResponse));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load data."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const openCount = sessions.filter((s) => s.status === "OPEN").length;
  const physicalCount = sessions.filter(
    (s) => s.sessionType === "PHYSICAL"
  ).length;
  const onlineCount = sessions.filter(
    (s) => s.sessionType === "ONLINE"
  ).length;

  function clearForm() {
    setDoctorId("");
    setDate("");
    setStartTime("");
    setEndTime("");
    setType("PHYSICAL");
    setRoomId("");
    setMaxPatients("20");
    setMinutesPerPatient("10");
    setFee("2500");
    setMessage("");
  }

  async function createSession(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!doctorId || !date || !startTime || !endTime || !fee) {
      setMessage("Please complete all required fields.");
      return;
    }

    if (endTime <= startTime) {
      setMessage("End time must be later than start time.");
      return;
    }

    if (type === "PHYSICAL" && !roomId.trim()) {
      setMessage("Room ID is required for physical sessions.");
      return;
    }

    const max = Number(maxPatients);
    const minutes = Number(minutesPerPatient);
    const consultationFee = Number(fee);
    const room = type === "PHYSICAL" ? Number(roomId) : null;

    if (!Number.isInteger(max) || max < 1 || max > 60) {
      setMessage("Maximum patients must be between 1 and 60.");
      return;
    }

    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 30) {
      setMessage("Minutes per patient must be between 5 and 30.");
      return;
    }

    if (!Number.isFinite(consultationFee) || consultationFee < 0) {
      setMessage("Enter a valid consultation fee.");
      return;
    }

    if (type === "PHYSICAL" && (!Number.isInteger(room) || room! <= 0)) {
      setMessage("Room ID must be a numeric ID, for example 1.");
      return;
    }

    const payload = {
      doctorId: Number(doctorId),
      roomId: room,
      startsAt: new Date(`${date}T${startTime}:00`).toISOString(),
      endsAt: new Date(`${date}T${endTime}:00`).toISOString(),
      sessionType: type,
      maxPatients: max,
      minutesPerPatient: minutes,
      fee: consultationFee,
    };

    setSaving(true);

    try {
      await apiRequest<Session>("/api/manager/sessions", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setMessage("Session created successfully!");
      clearForm();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create session."
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(sessionId: number, status: string) {
    setError("");
    setMessage("");

    try {
      await apiRequest<Session>(
        `/api/manager/sessions/${sessionId}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      setMessage("Session status updated.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update status."
      );
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-20 border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102A56] text-2xl font-bold text-white">
              +
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#102A56]">
                MediChannel
              </h1>
              <p className="text-xs text-slate-500">Manager Portal</p>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-semibold text-slate-600 sm:block">
              Hospital Manager
            </span>
            <button
              onClick={() => {
                localStorage.removeItem("accessToken");
                localStorage.removeItem("role");
                window.location.href = "/login";
              }}
              className="rounded-lg bg-[#102A56] px-4 py-2 text-sm font-bold text-white"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-7 lg:grid-cols-[240px_1fr]">
        <aside className="h-fit rounded-2xl border bg-white p-4 shadow-sm">
          <p className="mb-4 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Manager Menu
          </p>
          <div className="space-y-2">
            {[
              ["Overview", "📊", "/manager/dashboard"],
              ["Appointments", "📅", "/manager/appointments"],
              ["Doctors", "👨‍⚕️", "/doctor/dashboard"],
              ["Sessions", "🏥", "/manager/sessions"],
              ["Reports", "📈", "/manager/reports"],
            ].map(([name, icon, href]) => (
              <Link
                key={name}
                href={href}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                  name === "Sessions"
                    ? "bg-[#102A56] text-white"
                    : "text-slate-600 hover:bg-blue-50"
                }`}
              >
                <span>{icon}</span>
                {name}
              </Link>
            ))}
          </div>
          <div className="mt-6 border-t pt-5">
            <p className="px-3 text-xs font-bold uppercase text-slate-400">
              Other Portals
            </p>
            <Link
              href="/patient/dashboard"
              className="mt-3 block rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-blue-50"
            >
              Patient Dashboard
            </Link>
            <Link
              href="/doctor/dashboard"
              className="block rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-blue-50"
            >
              Doctor Dashboard
            </Link>
          </div>
        </aside>

        <main className="min-w-0">
          <div className="mb-7">
            <p className="text-sm font-bold uppercase tracking-wider text-blue-700">
              Lanka Care Hospital
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-[#102A56]">
              Session Management
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Create, organise and manage doctor consultation sessions.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-semibold text-blue-700">
              {message}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Total Sessions", sessions.length, "📅", "bg-blue-50 text-blue-700"],
              ["Open Sessions", openCount, "🟢", "bg-green-50 text-green-700"],
              ["Physical Sessions", physicalCount, "🏥", "bg-indigo-50 text-indigo-700"],
              ["Online Sessions", onlineCount, "💻", "bg-amber-50 text-amber-700"],
            ].map(([title, value, icon, color]) => (
              <div key={String(title)} className="rounded-2xl border bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className={`rounded-xl p-3 text-2xl ${color}`}>
                    {icon}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">
                    Session overview
                  </span>
                </div>
                <p className="mt-5 text-sm text-slate-500">{title}</p>
                <p className="mt-1 text-3xl font-extrabold text-[#102A56]">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <section className="mt-6 rounded-2xl border bg-white p-5 shadow-sm sm:p-7">
            <h3 className="text-xl font-bold text-[#102A56]">
              + Create New Session
            </h3>
            <p className="mb-6 mt-1 text-sm text-slate-500">
              Enter the doctor and consultation session details.
            </p>

            <form onSubmit={createSession} className="space-y-6">
              <div>
                <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-blue-700">
                  Doctor Information
                </h4>
                <label className="mb-2 block text-sm font-semibold">
                  Select Doctor *
                </label>
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  required
                  className="w-full rounded-xl border px-4 py-3 text-sm"
                >
                  <option value="">Choose a doctor</option>
                  {doctors.map((doctor) => (
                    <option key={doctor.doctorId} value={doctor.doctorId}>
                      {doctor.fullName} (ID: {doctor.doctorId})
                    </option>
                  ))}
                </select>
                {doctors.length === 0 && !loading && (
                  <p className="mt-2 text-xs text-amber-700">
                    No doctors found. Check the manager doctors API.
                  </p>
                )}
              </div>

              <div>
                <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-blue-700">
                  Session Type
                </h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  {(["PHYSICAL", "ONLINE"] as const).map((sessionType) => (
                    <button
                      key={sessionType}
                      type="button"
                      onClick={() => {
                        setType(sessionType);
                        setRoomId("");
                      }}
                      className={`rounded-xl border p-5 text-left ${
                        type === sessionType
                          ? "border-blue-600 bg-blue-50 ring-2 ring-blue-100"
                          : "border-slate-200"
                      }`}
                    >
                      <span className="text-2xl">
                        {sessionType === "PHYSICAL" ? "🏥" : "💻"}
                      </span>
                      <p className="mt-2 font-bold text-[#102A56]">
                        {sessionType === "PHYSICAL" ? "Physical Session" : "Online Session"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {sessionType === "PHYSICAL"
                          ? "Consultation at hospital"
                          : "Virtual consultation"}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-blue-700">
                  Date and Time
                </h4>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Session Date *
                    </label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                      className="w-full rounded-xl border px-4 py-3 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      {type === "PHYSICAL" ? "Room ID *" : "Session Location"}
                    </label>
                    {type === "PHYSICAL" ? (
                      <input
                        type="number"
                        min="1"
                        value={roomId}
                        onChange={(e) => setRoomId(e.target.value)}
                        placeholder="Enter numeric Room ID (e.g. 1)"
                        required
                        className="w-full rounded-xl border px-4 py-3 text-sm"
                      />
                    ) : (
                      <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700">
                        Online Consultation
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Start Time *
                    </label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      required
                      className="w-full rounded-xl border px-4 py-3 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      End Time *
                    </label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      required
                      className="w-full rounded-xl border px-4 py-3 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div>
                <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-blue-700">
                  Booking Configuration
                </h4>
                <div className="grid gap-5 sm:grid-cols-3">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Maximum Patients *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="60"
                      value={maxPatients}
                      onChange={(e) => setMaxPatients(e.target.value)}
                      required
                      className="w-full rounded-xl border px-4 py-3 text-sm"
                    />
                    <p className="mt-1 text-xs text-slate-400">1–60 patients</p>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Minutes Per Patient *
                    </label>
                    <input
                      type="number"
                      min="5"
                      max="30"
                      value={minutesPerPatient}
                      onChange={(e) => setMinutesPerPatient(e.target.value)}
                      required
                      className="w-full rounded-xl border px-4 py-3 text-sm"
                    />
                    <p className="mt-1 text-xs text-slate-400">5–30 minutes</p>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Consultation Fee (LKR) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={fee}
                      onChange={(e) => setFee(e.target.value)}
                      required
                      className="w-full rounded-xl border px-4 py-3 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-end gap-3 border-t pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={clearForm}
                  className="rounded-xl border px-6 py-3 text-sm font-bold text-slate-600"
                >
                  Clear Form
                </button>
                <button
                  type="submit"
                  disabled={saving || doctors.length === 0}
                  className="rounded-xl bg-[#102A56] px-7 py-3 text-sm font-bold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : "+ Create Session"}
                </button>
              </div>
            </form>
          </section>

          <section className="mt-6 rounded-2xl border bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-[#102A56]">
                  Existing Sessions
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Sessions loaded from the hospital database.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700">
                  {sessions.length} Sessions
                </span>
                <button
                  onClick={loadData}
                  className="rounded-lg border px-4 py-2 text-sm font-semibold"
                >
                  Refresh
                </button>
              </div>
            </div>

            {loading ? (
              <p className="py-10 text-center text-slate-500">
                Loading sessions...
              </p>
            ) : sessions.length === 0 ? (
              <div className="rounded-xl border border-dashed px-5 py-12 text-center">
                <div className="text-4xl">📅</div>
                <h4 className="mt-4 font-bold text-[#102A56]">
                  No Sessions Available
                </h4>
                <p className="mt-2 text-sm text-slate-500">
                  Create a new session using the form above.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {sessions.map((session) => {
                  const doctor = doctors.find(
                    (d) => d.doctorId === session.doctorId
                  );

                  return (
                    <div
                      key={session.sessionId}
                      className="rounded-xl border p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                            {session.sessionType}
                          </span>
                          <h4 className="mt-3 text-lg font-bold text-[#102A56]">
                            {doctor?.fullName ?? `Doctor ID: ${session.doctorId}`}
                          </h4>
                          <p className="mt-1 text-sm text-slate-500">
                            {formatDate(session.startsAt)} · {formatTime(session.startsAt)} – {formatTime(session.endsAt)}
                          </p>
                        </div>
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                          {session.status}
                        </span>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-4 border-t pt-4 sm:grid-cols-3">
                        <div>
                          <p className="text-xs text-slate-400">Room</p>
                          <p className="mt-1 text-sm font-semibold">
                            {session.roomId ?? "Online"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">Maximum Patients</p>
                          <p className="mt-1 text-sm font-semibold">
                            {session.maxPatients}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">Minutes / Patient</p>
                          <p className="mt-1 text-sm font-semibold">
                            {session.minutesPerPatient} minutes
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">Consultation Fee</p>
                          <p className="mt-1 text-sm font-semibold">
                            LKR {Number(session.fee).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-3 border-t pt-4">
                        <label className="text-xs font-semibold text-slate-500">
                          Update Status
                        </label>
                        <select
                          value={session.status}
                          onChange={(e) =>
                            updateStatus(session.sessionId, e.target.value)
                          }
                          className="rounded-lg border px-3 py-2 text-xs font-semibold"
                        >
                          <option value="SCHEDULED">Scheduled</option>
                          <option value="OPEN">Open</option>
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>

      <footer className="bg-[#102A56] px-5 py-6 text-center text-sm text-blue-100">
        © 2026 MediChannel – Lanka Care Hospital. All rights reserved.
      </footer>
    </div>
  );
}