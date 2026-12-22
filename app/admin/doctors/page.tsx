"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

type Specialisation = {
  specialisationId: number;
  name: string;
  description?: string;
};

export default function AdminDoctorsPage() {
  const router = useRouter();

  const [specialisations, setSpecialisations] = useState<Specialisation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    email: "",
    temporaryPassword: "",
    fullName: "",
    slmcRegistrationNumber: "",
    specialisationId: "",
    qualifications: "",
    consultationFee: "",
    bio: "",
  });

  useEffect(() => {
    async function loadSpecialisations() {
      try {
        const data = await apiRequest<any>("/api/admin/specialisations");
        setSpecialisations(Array.isArray(data) ? data : data.content ?? []);
      } catch {
        setMessage("Could not load specialisations. Please check the API.");
      } finally {
        setLoading(false);
      }
    }

    loadSpecialisations();
  }, []);

  function updateField(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      await apiRequest("/api/admin/users/doctors", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          specialisationId: Number(form.specialisationId),
          consultationFee: Number(form.consultationFee),
        }),
      });

      setMessage("Doctor account created successfully!");
      setForm({
        email: "",
        temporaryPassword: "",
        fullName: "",
        slmcRegistrationNumber: "",
        specialisationId: "",
        qualifications: "",
        consultationFee: "",
        bio: "",
      });
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Failed to create doctor."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-5xl">
        <button
          onClick={() => router.push("/admin/dashboard")}
          className="mb-6 text-sm font-semibold text-blue-700 hover:underline"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-8 rounded-2xl bg-gradient-to-r from-[#102A56] to-blue-600 p-8 text-white">
          <p className="text-sm font-semibold tracking-widest text-blue-200">
            MEDICHANNEL ADMINISTRATION
          </p>
          <h1 className="mt-3 text-3xl font-bold">Doctor Management</h1>
          <p className="mt-2 text-blue-100">
            Create and register new hospital doctor accounts.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white p-6 shadow-sm md:p-9"
        >
          <h2 className="mb-6 text-xl font-bold text-slate-800">
            Register New Doctor
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Doctor Full Name
              </label>
              <input
                name="fullName"
                value={form.fullName}
                onChange={updateField}
                required
                maxLength={150}
                placeholder="Enter full name"
                className="w-full rounded-lg border p-3 text-slate-900 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={updateField}
                required
                maxLength={254}
                placeholder="doctor@example.com"
                className="w-full rounded-lg border p-3 text-slate-900 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Temporary Password
              </label>
              <input
                type="password"
                name="temporaryPassword"
                value={form.temporaryPassword}
                onChange={updateField}
                required
                minLength={12}
                maxLength={72}
                placeholder="Minimum 12 characters"
                className="w-full rounded-lg border p-3 text-slate-900 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                SLMC Registration Number
              </label>
              <input
                name="slmcRegistrationNumber"
                value={form.slmcRegistrationNumber}
                onChange={updateField}
                required
                maxLength={50}
                placeholder="Enter SLMC number"
                className="w-full rounded-lg border p-3 text-slate-900 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Specialisation
              </label>
              <select
                name="specialisationId"
                value={form.specialisationId}
                onChange={updateField}
                required
                className="w-full rounded-lg border bg-white p-3 text-slate-900 outline-none focus:border-blue-600"
              >
                <option value="">Select specialisation</option>
                {specialisations.map((item) => (
                  <option
                    key={item.specialisationId}
                    value={item.specialisationId}
                  >
                    {item.name}
                  </option>
                ))}
              </select>
              {loading && (
                <p className="mt-1 text-xs text-slate-500">Loading...</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Consultation Fee (LKR)
              </label>
              <input
                type="number"
                name="consultationFee"
                value={form.consultationFee}
                onChange={updateField}
                required
                min="0"
                step="0.01"
                placeholder="Enter fee"
                className="w-full rounded-lg border p-3 text-slate-900 outline-none focus:border-blue-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Qualifications
              </label>
              <input
                name="qualifications"
                value={form.qualifications}
                onChange={updateField}
                required
                placeholder="Enter doctor qualifications"
                className="w-full rounded-lg border p-3 text-slate-900 outline-none focus:border-blue-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Doctor Bio
              </label>
              <textarea
                name="bio"
                value={form.bio}
                onChange={updateField}
                rows={4}
                placeholder="Short description about the doctor (optional)"
                className="w-full rounded-lg border p-3 text-slate-900 outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {message && (
            <p className="mt-5 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={saving || loading}
            className="mt-7 w-full rounded-lg bg-[#102A56] p-4 font-bold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {saving ? "Creating Doctor..." : "Create Doctor Account"}
          </button>
        </form>
      </div>
    </main>
  );
}