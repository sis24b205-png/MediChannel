"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

type Consultation = {
  appointmentId?: number;
  patientName?: string;
  appointmentNumber?: number;
  reason?: string | null;
  status?: string;
  diagnosis?: string | null;
  advice?: string | null;
  prescription?: string | null;
  startedAt?: string | null;
  endedAt?: string | null;
};

export default function DoctorConsultationPage() {
  const router = useRouter();

  const [appointmentId, setAppointmentId] = useState<number | null>(null);
  const [consultation, setConsultation] = useState<Consultation | null>(null);

  const [diagnosis, setDiagnosis] = useState("");
  const [advice, setAdvice] = useState("");
  const [prescription, setPrescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = Number(params.get("appointmentId"));

    if (!id || !Number.isInteger(id) || id <= 0) {
      setError("Invalid appointment ID.");
      setLoading(false);
      return;
    }

    setAppointmentId(id);
  }, []);

  useEffect(() => {
    if (!appointmentId) return;

    async function loadConsultation() {
      try {
        setLoading(true);
        setError("");

        const data = await apiRequest<Consultation>(
          `/api/doctor/appointments/${appointmentId}/consultation`
        );

        setConsultation(data);
        setDiagnosis(data.diagnosis || "");
        setAdvice(data.advice || "");
        setPrescription(data.prescription || "");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load consultation details."
        );
      } finally {
        setLoading(false);
      }
    }

    loadConsultation();
  }, [appointmentId]);

  async function saveConsultation() {
    if (!appointmentId) return;

    if (!diagnosis.trim()) {
      setError("Please enter the diagnosis before saving.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      await apiRequest(
        `/api/doctor/appointments/${appointmentId}/consultation`,
        {
          method: "PUT",
          body: JSON.stringify({
            diagnosis,
            advice,
            prescription,
          }),
        }
      );

      setMessage("Consultation details saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save consultation."
      );
    } finally {
      setSaving(false);
    }
  }

  async function completeConsultation() {
    if (!appointmentId) return;

    if (!diagnosis.trim()) {
      setError("Please enter and save the diagnosis first.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to complete this consultation?"
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");

      // Save the latest consultation details first.
      await apiRequest(
        `/api/doctor/appointments/${appointmentId}/consultation`,
        {
          method: "PUT",
          body: JSON.stringify({
            diagnosis,
            advice,
            prescription,
          }),
        }
      );

      // Complete the consultation.
      await apiRequest(
        `/api/doctor/appointments/${appointmentId}/complete`,
        {
          method: "POST",
        }
      );

      window.alert("Consultation completed successfully.");
      router.push("/doctor/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete consultation."
      );
    } finally {
      setSaving(false);
    }
  }

  async function markNoShow() {
    if (!appointmentId) return;

    const confirmed = window.confirm(
      "Are you sure you want to mark this patient as No Show?"
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");

      await apiRequest(
        `/api/doctor/appointments/${appointmentId}/no-show`,
        {
          method: "POST",
        }
      );

      window.alert("Patient marked as No Show.");
      router.push("/doctor/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark patient as No Show."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-semibold text-[#102A56]">
          Loading consultation...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <div>
            <h1 className="text-xl font-extrabold text-[#102A56]">
              MediChannel
            </h1>
            <p className="text-xs text-slate-500">
              Lanka Care Hospital
            </p>
          </div>

          <Link
            href="/doctor/dashboard"
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-9">
        <div className="mb-7">
          <p className="text-sm font-bold uppercase tracking-widest text-blue-600">
            Doctor Workspace
          </p>

          <h2 className="mt-2 text-3xl font-extrabold text-[#102A56]">
            Patient Consultation
          </h2>

          <p className="mt-2 text-slate-500">
            Review patient information and record consultation details.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
            {message}
          </div>
        )}

        {consultation && (
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-xl font-bold text-[#102A56]">
              Patient Information
            </h3>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-sm text-slate-500">Patient Name</p>
                <p className="mt-1 font-bold text-slate-800">
                  {consultation.patientName || "Patient"}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Appointment Number</p>
                <p className="mt-1 font-bold text-slate-800">
                  #{consultation.appointmentNumber ?? appointmentId}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Appointment ID</p>
                <p className="mt-1 font-bold text-slate-800">
                  {appointmentId}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Status</p>
                <p className="mt-1 font-bold text-blue-700">
                  {consultation.status || "In Consultation"}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-blue-50 p-4">
              <p className="text-sm font-bold text-[#102A56]">
                Reason for Visit
              </p>
              <p className="mt-2 text-sm text-slate-700">
                {consultation.reason || "No reason provided."}
              </p>
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-xl font-bold text-[#102A56]">
            Consultation Details
          </h3>

          <div className="mt-6 space-y-6">
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                Diagnosis *
              </label>

              <textarea
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                rows={4}
                placeholder="Enter the patient's diagnosis..."
                className="w-full rounded-xl border border-slate-300 p-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                Doctor's Advice
              </label>

              <textarea
                value={advice}
                onChange={(e) => setAdvice(e.target.value)}
                rows={4}
                placeholder="Enter medical advice and recommendations..."
                className="w-full rounded-xl border border-slate-300 p-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                Prescription
              </label>

              <textarea
                value={prescription}
                onChange={(e) => setPrescription(e.target.value)}
                rows={4}
                placeholder="Enter prescribed medicines and instructions..."
                className="w-full rounded-xl border border-slate-300 p-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-3 border-t border-slate-100 pt-6">
            <button
              onClick={saveConsultation}
              disabled={saving || !appointmentId}
              className="rounded-xl bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Please wait..." : "Save Consultation"}
            </button>

            <button
              onClick={completeConsultation}
              disabled={saving || !appointmentId}
              className="rounded-xl bg-green-600 px-6 py-3 font-bold text-white hover:bg-green-700 disabled:opacity-50"
            >
              Complete Consultation
            </button>

            <button
              onClick={markNoShow}
              disabled={saving || !appointmentId}
              className="rounded-xl border border-red-200 bg-white px-6 py-3 font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              Mark No Show
            </button>
          </div>
        </section>
      </div>

      <footer className="mt-10 bg-[#061C48] px-5 py-6 text-center text-sm text-blue-100">
        © 2026 MediChannel - Lanka Care Hospital. All rights reserved.
      </footer>
    </main>
  );
}