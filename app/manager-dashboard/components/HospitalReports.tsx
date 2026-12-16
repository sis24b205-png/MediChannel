"use client";

import { useEffect, useState } from "react";
import { protectedRequest } from "@/lib/api-client";

interface ReportData {
  reportDate: string;
  timezone: string;
  currency: string;

  summary: {
    total_doctors: number;
    total_patients: number;
    total_sessions: number;
    total_appointments: number;
    approved_feedback: number;
    paid_appointments: number;
    total_revenue: number;
    today_sessions: number;
    today_appointments: number;
    today_revenue: number;
  };

  appointmentTrends: {
    session_date: string;
    total_appointments: number;
    cancelled_appointments: number;
    non_cancelled_appointments: number;
  }[];

  appointmentsByType: {
    session_type: string;
    total_appointments: number;
    cancelled_appointments: number;
    non_cancelled_appointments: number;
  }[];

  noShowStatistics: {
    completed_count: number;
    no_show_count: number;
    no_show_percentage: number;
  };

  revenueByDate: {
    payment_date: string;
    paid_appointments: number;
    gross_collected_lkr: number;
    cash_collected_lkr: number;
    card_collected_lkr: number;
  }[];

  topDoctors: {
    doctor_id: number;
    doctor_name: string;
    non_cancelled_appointments: number;
  }[];

  doctorRatings: {
    doctor_id: number;
    doctor_name: string;
    approved_feedback_count: number;
    average_rating: number | null;
  }[];

  todaySessions: {
    session_id: number;
    doctor_name: string;
    session_type: string;
    room_number: string | null;
    starts_at: string;
    ends_at: string;
    delay_minutes: number;
    status: string;
    max_patients: number;
    last_issued_number: number;
    unissued_numbers: number;
    now_serving_number: number | null;
    non_cancelled_appointments: number;
  }[];
}

const panelClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

function money(value: number) {
  return `LKR ${value.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    timeZone: "Asia/Colombo",
    day: "2-digit",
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

function ProgressBar({
  value,
  maximum,
  color = "bg-blue-600",
}: {
  value: number;
  maximum: number;
  color?: string;
}) {
  const percentage = Math.max(
    0,
    Math.min(100, (value / Math.max(maximum, 1)) * 100)
  );

  return (
    <div className="h-3 overflow-hidden rounded-full bg-slate-100">
      <div
        className={`h-full rounded-full ${color}`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}

export default function HospitalReports() {
  const [report, setReport] =
    useState<ReportData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReports() {
      try {
        const result = await protectedRequest<ReportData>(
          "manager/dashboard",
          { signal: controller.signal }
        );

        if (!controller.signal.aborted) {
          setReport(result);
          setError("");
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load hospital reports."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadReports();

    return () => controller.abort();
  }, [refreshKey]);

  function refreshReports() {
    setLoading(true);
    setError("");
    setRefreshKey((previous) => previous + 1);
  }

  const summary = report?.summary;

  const cancelledAppointments =
    report?.appointmentsByType.reduce(
      (sum, item) => sum + item.cancelled_appointments,
      0
    ) ?? 0;

  const nonCancelledAppointments =
    report?.appointmentsByType.reduce(
      (sum, item) => sum + item.non_cancelled_appointments,
      0
    ) ?? 0;

  const cashCollected =
    report?.revenueByDate.reduce(
      (sum, item) => sum + item.cash_collected_lkr,
      0
    ) ?? 0;

  const cardCollected =
    report?.revenueByDate.reduce(
      (sum, item) => sum + item.card_collected_lkr,
      0
    ) ?? 0;

  const maximumAppointments = Math.max(
    1,
    ...(report?.appointmentTrends.map(
      (item) => item.total_appointments
    ) ?? [])
  );

  const maximumRevenue = Math.max(
    1,
    ...(report?.revenueByDate.map(
      (item) => item.gross_collected_lkr
    ) ?? [])
  );

  const maximumDoctorAppointments = Math.max(
    1,
    ...(report?.topDoctors.map(
      (item) => item.non_cancelled_appointments
    ) ?? [])
  );

  const stats = [
    {
      label: "Total Appointments",
      value: summary?.total_appointments ?? 0,
      color: "bg-blue-50 text-blue-800",
    },
    {
      label: "Total Revenue",
      value: money(summary?.total_revenue ?? 0),
      color: "bg-green-50 text-green-800",
    },
    {
      label: "Paid Appointments",
      value: summary?.paid_appointments ?? 0,
      color: "bg-purple-50 text-purple-800",
    },
    {
      label: "Cancelled Appointments",
      value: cancelledAppointments,
      color: "bg-red-50 text-red-800",
    },
    {
      label: "Non-cancelled Appointments",
      value: nonCancelledAppointments,
      color: "bg-teal-50 text-teal-800",
    },
    {
      label: "Today's Revenue",
      value: money(summary?.today_revenue ?? 0),
      color: "bg-amber-50 text-amber-800",
    },
  ];

  return (
    <div className="space-y-6">
      <section className={panelClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-[#102A56]">
              Hospital Reports
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Hospital statistics and financial reports
              retrieved from the backend.
            </p>

            {report && (
              <p className="mt-2 text-xs text-slate-500">
                Report Date: {report.reportDate}
                {" | "}
                {report.timezone}
                {" | "}
                {report.currency}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={refreshReports}
            className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh Reports"}
          </button>
        </div>
      </section>

      {loading && (
        <div
          role="status"
          className="rounded-xl bg-blue-50 p-5 text-sm text-blue-700"
        >
          Loading hospital reports...
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {!loading && !error && report && (
        <>
          {/* SUMMARY CARDS */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {stats.map((item) => (
              <div
                key={item.label}
                className={`rounded-xl p-5 ${item.color}`}
              >
                <p className="text-sm font-medium">
                  {item.label}
                </p>

                <p className="mt-2 text-2xl font-extrabold">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {/* APPOINTMENT TRENDS */}
          <section className={panelClass}>
            <h3 className="text-lg font-bold text-[#102A56]">
              Daily Appointment Trends
            </h3>

            <div className="mt-3 flex flex-wrap gap-4 text-xs">
              <span className="font-semibold text-blue-700">
                Blue – Non-cancelled
              </span>

              <span className="font-semibold text-red-600">
                Red – Cancelled
              </span>
            </div>

            <div className="mt-5 space-y-5">
              {report.appointmentTrends.length === 0 && (
                <p className="text-sm text-slate-500">
                  No appointment records available.
                </p>
              )}

              {report.appointmentTrends.map((item) => (
                <div key={item.session_date}>
                  <div className="mb-2 flex justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-600">
                      {formatDate(item.session_date)}
                    </span>

                    <span className="font-bold text-slate-800">
                      {item.total_appointments}
                    </span>
                  </div>

                  <div className="flex h-5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="bg-blue-600"
                      style={{
                        width: `${
                          (item.non_cancelled_appointments /
                            maximumAppointments) *
                          100
                        }%`,
                      }}
                    />

                    <div
                      className="bg-red-500"
                      style={{
                        width: `${
                          (item.cancelled_appointments /
                            maximumAppointments) *
                          100
                        }%`,
                      }}
                    />
                  </div>

                  <p className="mt-1 text-xs text-slate-500">
                    Non-cancelled:{" "}
                    {item.non_cancelled_appointments}
                    {" | "}
                    Cancelled: {item.cancelled_appointments}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            {/* APPOINTMENT TYPES */}
            <section className={panelClass}>
              <h3 className="text-lg font-bold text-[#102A56]">
                Appointments by Type
              </h3>

              <div className="mt-5 space-y-5">
                {report.appointmentsByType.length === 0 && (
                  <p className="text-sm text-slate-500">
                    No appointment type data available.
                  </p>
                )}

                {report.appointmentsByType.map((item) => (
                  <div key={item.session_type}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="font-semibold text-slate-700">
                        {item.session_type}
                      </span>

                      <span className="font-bold">
                        {item.total_appointments}
                      </span>
                    </div>

                    <ProgressBar
                      value={item.total_appointments}
                      maximum={report.summary.total_appointments}
                      color={
                        item.session_type === "ONLINE"
                          ? "bg-blue-600"
                          : "bg-teal-600"
                      }
                    />

                    <p className="mt-2 text-xs text-slate-500">
                      Non-cancelled:{" "}
                      {item.non_cancelled_appointments}
                      {" | "}
                      Cancelled: {item.cancelled_appointments}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* NO SHOW STATISTICS */}
            <section className={panelClass}>
              <h3 className="text-lg font-bold text-[#102A56]">
                Attendance Statistics
              </h3>

              <div className="mt-5 grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-green-50 p-4">
                  <p className="text-sm text-green-700">
                    Completed
                  </p>

                  <p className="mt-2 text-2xl font-bold text-green-800">
                    {report.noShowStatistics.completed_count}
                  </p>
                </div>

                <div className="rounded-xl bg-red-50 p-4">
                  <p className="text-sm text-red-700">
                    No-show
                  </p>

                  <p className="mt-2 text-2xl font-bold text-red-800">
                    {report.noShowStatistics.no_show_count}
                  </p>
                </div>
              </div>

              <p className="mt-5 text-sm font-semibold text-slate-600">
                No-show Rate
              </p>

              <p className="my-2 text-3xl font-extrabold text-red-600">
                {report.noShowStatistics.no_show_percentage}%
              </p>

              <ProgressBar
                value={report.noShowStatistics.no_show_percentage}
                maximum={100}
                color="bg-red-500"
              />

              <p className="mt-3 text-xs text-slate-500">
                Based on completed and no-show appointments.
              </p>
            </section>
          </div>

          {/* FINANCIAL REPORTS */}
          <section className={panelClass}>
            <h3 className="text-lg font-bold text-[#102A56]">
              Revenue Report
            </h3>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-green-50 p-4">
                <p className="text-sm text-green-700">
                  Cash Collected
                </p>

                <p className="mt-2 text-xl font-bold text-green-800">
                  {money(cashCollected)}
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 p-4">
                <p className="text-sm text-blue-700">
                  Card Collected
                </p>

                <p className="mt-2 text-xl font-bold text-blue-800">
                  {money(cardCollected)}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              {report.revenueByDate.length === 0 && (
                <p className="text-sm text-slate-500">
                  No payment records available.
                </p>
              )}

              {report.revenueByDate.map((item) => (
                <div key={item.payment_date}>
                  <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-600">
                      {formatDate(item.payment_date)}
                    </span>

                    <span className="font-bold text-green-700">
                      {money(item.gross_collected_lkr)}
                    </span>
                  </div>

                  <div className="flex h-5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="bg-green-600"
                      style={{
                        width: `${
                          (item.cash_collected_lkr /
                            maximumRevenue) *
                          100
                        }%`,
                      }}
                    />

                    <div
                      className="bg-blue-600"
                      style={{
                        width: `${
                          (item.card_collected_lkr /
                            maximumRevenue) *
                          100
                        }%`,
                      }}
                    />
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    Cash: {money(item.cash_collected_lkr)}
                    {" | "}
                    Card: {money(item.card_collected_lkr)}
                    {" | "}
                    Payments: {item.paid_appointments}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-5 text-xs text-slate-500">
              Revenue represents recorded gross collections,
              not net profit or confirmed bank settlements.
            </p>
          </section>

          {/* DOCTOR PERFORMANCE */}
          <div className="grid gap-6 xl:grid-cols-2">
            <section className={panelClass}>
              <h3 className="text-lg font-bold text-[#102A56]">
                Top Doctors
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Ranked by non-cancelled appointments.
              </p>

              <div className="mt-5 space-y-5">
                {report.topDoctors.length === 0 && (
                  <p className="text-sm text-slate-500">
                    No doctor activity available.
                  </p>
                )}

                {report.topDoctors.map((doctor) => (
                  <div key={doctor.doctor_id}>
                    <div className="mb-2 flex justify-between gap-3 text-sm">
                      <span className="font-semibold text-slate-700">
                        {doctor.doctor_name}
                      </span>

                      <span className="font-bold text-blue-700">
                        {doctor.non_cancelled_appointments}
                      </span>
                    </div>

                    <ProgressBar
                      value={doctor.non_cancelled_appointments}
                      maximum={maximumDoctorAppointments}
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* DOCTOR RATINGS */}
            <section className={panelClass}>
              <h3 className="text-lg font-bold text-[#102A56]">
                Doctor Ratings
              </h3>

              <div className="mt-5 space-y-3">
                {report.doctorRatings.length === 0 && (
                  <p className="text-sm text-slate-500">
                    No doctor rating data available.
                  </p>
                )}

                {report.doctorRatings.map((doctor) => (
                  <div
                    key={doctor.doctor_id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <p className="font-semibold text-slate-800">
                      {doctor.doctor_name}
                    </p>

                    <p className="mt-2 text-sm font-bold text-amber-600">
                      {doctor.average_rating === null
                        ? "Not yet rated"
                        : `★ ${doctor.average_rating.toFixed(2)} / 5`}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Approved Feedback:{" "}
                      {doctor.approved_feedback_count}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* TODAY'S SESSIONS */}
          <section className={panelClass}>
            <h3 className="text-lg font-bold text-[#102A56]">
              Today&apos;s Sessions
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Includes all session statuses.
            </p>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    {[
                      "Session",
                      "Doctor",
                      "Type",
                      "Room",
                      "Start",
                      "End",
                      "Delay",
                      "Bookings",
                      "Status",
                    ].map((heading) => (
                      <th key={heading} className="p-3">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {report.todaySessions.length === 0 && (
                    <tr>
                      <td
                        colSpan={9}
                        className="p-5 text-center text-slate-500"
                      >
                        No sessions scheduled for today.
                      </td>
                    </tr>
                  )}

                  {report.todaySessions.map((session) => (
                    <tr
                      key={session.session_id}
                      className="border-b border-slate-100"
                    >
                      <td className="p-3">
                        #{session.session_id}
                      </td>

                      <td className="p-3 font-medium">
                        {session.doctor_name}
                      </td>

                      <td className="p-3">
                        {session.session_type}
                      </td>

                      <td className="p-3">
                        {session.room_number ?? "Online"}
                      </td>

                      <td className="p-3">
                        {formatTime(session.starts_at)}
                      </td>

                      <td className="p-3">
                        {formatTime(session.ends_at)}
                      </td>

                      <td className="p-3">
                        {session.delay_minutes} min
                      </td>

                      <td className="p-3">
                        {session.non_cancelled_appointments}
                        {" / "}
                        {session.max_patients}
                      </td>

                      <td className="p-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            session.status === "CANCELLED"
                              ? "bg-red-50 text-red-700"
                              : session.status === "COMPLETED"
                                ? "bg-green-50 text-green-700"
                                : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {session.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <p className="text-center text-xs text-slate-500">
            Reports generated using MediChannel backend data.
            All displayed times use Sri Lanka time.
          </p>
        </>
      )}
    </div>
  );
}