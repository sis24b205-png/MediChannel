"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

type MedicalRecord = {
  consultationId: number;
  appointmentId: number;
  sessionId: number;
  doctorId: number;
  doctorName: string;
  diagnosis: string | null;
  advice: string | null;
  prescription: string | null;
  startedAt: string | null;
  endedAt: string | null;
};

function formatDate(value: string | null) {
  if (!value) return "Not available";

  return new Date(value).toLocaleDateString("en-LK", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function MedicalRecordsPage() {
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadRecords() {
      try {
        setLoading(true);
        setError("");

        const data = await apiRequest<MedicalRecord[]>(
          "/api/customer/consultations"
        );

        setRecords(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load medical records."
        );
      } finally {
        setLoading(false);
      }
    }

    loadRecords();
  }, []);

  return (
    <main className="min-h-screen bg-[#f3f6fc] text-[#102A56]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-2xl font-bold">
              MediChannel
            </h1>
            <p className="text-xs font-semibold tracking-[0.2em] text-slate-500">
              YOUR HEALTH, OUR PRIORITY
            </p>
          </div>

          <a
            href="/patient/dashboard"
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold hover:bg-slate-50"
          >
            ← Dashboard
          </a>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8">
          <p className="mb-2 text-sm font-bold uppercase tracking-wider text-blue-600">
            Patient Portal / Health Records
          </p>

          <h2 className="text-4xl font-extrabold">
            Medical Records
          </h2>

          <p className="mt-3 text-slate-500">
            View your consultation history, diagnosis,
            medical advice and prescriptions.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-[#102A56] p-6 text-white shadow-sm">
            <p className="text-sm text-blue-100">
              Total Records
            </p>
            <p className="mt-2 text-3xl font-bold">
              {records.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-500">
              Completed Consultations
            </p>
            <p className="mt-2 text-3xl font-bold">
              {records.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-500">
              Latest Record
            </p>
            <p className="mt-2 text-lg font-bold">
              {records.length > 0
                ? formatDate(records[0].endedAt)
                : "No records yet"}
            </p>
          </div>
        </div>

        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-xl font-bold">
            Consultation History
          </h3>

          <button
            onClick={() => window.print()}
            disabled={records.length === 0}
            className="rounded-xl bg-[#102A56] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Print Records
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-700" />
            <p className="font-medium text-slate-500">
              Loading your medical records...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
            <p className="font-bold">Unable to load records</p>
            <p className="mt-2 text-sm">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white"
            >
              Try Again
            </button>
          </div>
        ) : records.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mb-4 text-5xl">📋</div>
            <h3 className="text-xl font-bold">
              No Medical Records Yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Your completed consultation summaries and
              prescriptions will appear here.
            </p>
            <a
              href="/doctors"
              className="mt-6 inline-block rounded-xl bg-[#102A56] px-6 py-3 text-sm font-semibold text-white hover:bg-blue-900"
            >
              Find a Doctor
            </a>
          </div>
        ) : (
          <div className="space-y-5">
            {records.map((record) => (
              <article
                key={record.consultationId}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                      Consultation #{record.consultationId}
                    </p>

                    <h4 className="mt-2 text-xl font-bold">
                      Dr. {record.doctorName}
                    </h4>

                    <p className="mt-1 text-sm text-slate-500">
                      Appointment #{record.appointmentId}
                    </p>
                  </div>

                  <span className="rounded-full bg-green-100 px-4 py-2 text-xs font-bold text-green-700">
                    COMPLETED
                  </span>
                </div>

                <div className="grid gap-5 pt-5 md:grid-cols-2">
                  <div className="rounded-xl bg-blue-50 p-5">
                    <h5 className="mb-2 font-bold text-[#102A56]">
                      Diagnosis
                    </h5>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                      {record.diagnosis || "No diagnosis recorded."}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-5">
                    <h5 className="mb-2 font-bold text-[#102A56]">
                      Medical Advice
                    </h5>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                      {record.advice || "No advice recorded."}
                    </p>
                  </div>

                  <div className="rounded-xl bg-indigo-50 p-5 md:col-span-2">
                    <h5 className="mb-2 font-bold text-[#102A56]">
                      Prescription
                    </h5>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                      {record.prescription || "No prescription recorded."}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-6 border-t border-slate-100 pt-4 text-sm text-slate-500">
                  <p>
                    Started: {formatDate(record.startedAt)}
                  </p>
                  <p>
                    Completed: {formatDate(record.endedAt)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-sm text-slate-400">
        © 2026 MediChannel | Lanka Care Hospital
      </footer>
    </main>
  );
}