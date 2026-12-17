"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type ReceptionAppointment = {
  appointmentId: number;
  sessionId: number;
  patientId: number;
  patientName: string;
  doctorId: number;
  doctorName: string;
  roomId: number | null;
  appointmentNumber: number;
  bookingReference: string;
  sessionType: "PHYSICAL" | "ONLINE";
  status: string;
  paymentStatus: string;
  bookedFee: number;
  estimatedTime: string;
  arrivedAt: string | null;
};

export default function ManagerReceptionPage() {
  const [appointments, setAppointments] =
    useState<ReceptionAppointment[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadAppointments(keyword = search) {
    try {
      setLoading(true);
      setError("");

      const query = keyword.trim()
        ? `?search=${encodeURIComponent(keyword.trim())}`
        : "";

      const result = await apiRequest<ReceptionAppointment[]>(
        `/api/manager/reception/appointments${query}`
      );

      setAppointments(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load appointments."
      );
    } finally {
      setLoading(false);
    }
  }

  async function checkIn(appointmentId: number) {
    try {
      setCheckingIn(appointmentId);
      setError("");
      setMessage("");

      await apiRequest(
        `/api/manager/reception/appointments/${appointmentId}/check-in`,
        { method: "PATCH" }
      );

      setMessage("Patient checked in successfully.");
      await loadAppointments();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to check in patient."
      );
    } finally {
      setCheckingIn(null);
    }
  }

  useEffect(() => {
    void loadAppointments("");
  }, []);

  function formatTime(value: string) {
    return new Date(value).toLocaleTimeString("en-US", {
      timeZone: "Asia/Colombo",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <div>
            <Link
              href="/manager"
              className="text-sm text-blue-600"
            >
              ← Manager Dashboard
            </Link>
            <h1 className="mt-2 text-2xl font-bold text-[#102A56]">
              Reception
            </h1>
            <p className="text-sm text-slate-500">
              Today's patient appointments and check-in
            </p>
          </div>

          <button
            onClick={() => loadAppointments()}
            disabled={loading}
            className="rounded-lg bg-[#102A56] px-4 py-2 text-sm font-semibold text-white"
          >
            Refresh
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-8">
        <div className="mb-6 rounded-xl border bg-white p-5">
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Search Patient
          </label>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadAppointments(search);
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Patient name, booking reference or appointment number"
              className="flex-1 rounded-lg border px-4 py-3 outline-none focus:border-blue-500"
            />

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white"
            >
              Search
            </button>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                void loadAppointments("");
              }}
              className="rounded-lg border px-5 py-3 font-semibold text-slate-600"
            >
              Clear
            </button>
          </form>
        </div>

        {message && (
          <div className="mb-4 rounded-lg bg-green-50 p-4 text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-800">
            Today's Appointments
          </h2>
          <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
            {appointments.length} Appointments
          </span>
        </div>

        {loading ? (
          <div className="rounded-xl bg-white p-8 text-center text-slate-500">
            Loading appointments...
          </div>
        ) : appointments.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-center text-slate-500">
            No appointments found for today.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-white">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-4">Token</th>
                  <th className="p-4">Patient</th>
                  <th className="p-4">Doctor</th>
                  <th className="p-4">Time</th>
                  <th className="p-4">Room</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {appointments.map((appointment) => (
                  <tr key={appointment.appointmentId}>
                    <td className="p-4 font-bold">
                      #{appointment.appointmentNumber}
                    </td>

                    <td className="p-4">
                      <div className="font-semibold text-slate-800">
                        {appointment.patientName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {appointment.bookingReference}
                      </div>
                    </td>

                    <td className="p-4">
                      {appointment.doctorName}
                    </td>

                    <td className="p-4">
                      {formatTime(appointment.estimatedTime)}
                    </td>

                    <td className="p-4">
                      {appointment.roomId
                        ? `Room ${appointment.roomId}`
                        : "Online"}
                    </td>

                    <td className="p-4">
                      {appointment.paymentStatus}
                    </td>

                    <td className="p-4">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">
                        {appointment.status}
                      </span>
                    </td>

                    <td className="p-4">
                      {appointment.sessionType === "PHYSICAL" &&
                      appointment.status === "BOOKED" ? (
                        <button
                          onClick={() =>
                            checkIn(appointment.appointmentId)
                          }
                          disabled={
                            checkingIn === appointment.appointmentId
                          }
                          className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          {checkingIn === appointment.appointmentId
                            ? "Checking in..."
                            : "Mark Arrived"}
                        </button>
                      ) : appointment.status === "ARRIVED" ? (
                        <span className="font-semibold text-green-700">
                          Checked In
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}