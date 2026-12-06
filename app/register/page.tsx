"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

type RegisterResponse = {
  message?: string;
};

function MediChannelLogo({ size = "h-12 w-12" }: { size?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`${size} shrink-0`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M50 84C40 75 15 57 15 35C15 20 34 12 50 31C66 12 85 20 85 35C85 57 60 75 50 84Z"
        stroke="#2563EB"
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path
        d="M22 49H37L44 36L54 62L63 45L69 49H79"
        stroke="#102A56"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Register() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [nic, setNic] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("MALE");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    const nicPattern = /^([0-9]{9}[VX]|[0-9]{12})$/i;
    if (!nicPattern.test(nic.trim())) {
      setError("Please enter a valid Sri Lankan NIC number.");
      return;
    }

    if (!dob || new Date(dob) >= new Date(new Date().toDateString())) {
      setError("Please select a valid date of birth in the past.");
      return;
    }

    if (!/^07[0-9]{8}$/.test(phone.trim())) {
      setError("Please enter a valid phone number (07XXXXXXXX).");
      return;
    }

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (!address.trim()) {
      setError("Please enter your address.");
      return;
    }

    if (password.length < 8 || password.length > 72) {
      setError("Password must contain between 8 and 72 characters.");
      return;
    }

    if (
      !/[A-Za-z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9\s]/.test(password)
    ) {
      setError("Password must include a letter, number and special character.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Password and Confirm Password do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await apiRequest<RegisterResponse>(
        "/api/auth/register",
        {
          method: "POST",
          body: JSON.stringify({
            fullName: fullName.trim(),
            nic: nic.trim().toUpperCase(),
            dateOfBirth: dob,
            gender,
            phone: phone.trim(),
            email: email.trim(),
            address: address.trim(),
            password,
          }),
        }
      );

      setSuccess(response?.message || "Registration successful! Redirecting to login...");

      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100";

  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8">
      <div className="mx-auto grid min-h-[850px] max-w-6xl overflow-hidden rounded-3xl bg-white shadow-2xl lg:grid-cols-2">

        {/* LEFT SIDE */}
        <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#102A56] via-[#173D78] to-blue-700 p-8 text-white md:p-12">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10" />
          <div className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-blue-400/20" />

          <div className="relative z-10">
            <div className="mb-12 flex items-center gap-3">
              <div className="rounded-2xl bg-white p-2">
                <MediChannelLogo />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-wide">
                  MediChannel
                </h1>
                <p className="text-xs text-blue-100">
                  Your Health, Our Priority
                </p>
              </div>
            </div>

            <p className="mb-4 text-sm font-semibold uppercase tracking-[3px] text-blue-200">
              Welcome Aboard!
            </p>

            <h2 className="max-w-lg text-4xl font-extrabold leading-tight md:text-5xl">
              Your Journey to Better Health Starts Here.
            </h2>

            <p className="mt-6 max-w-md text-base leading-7 text-blue-100">
              Create your patient account and enjoy a simpler way to find
              doctors, book appointments and manage your healthcare.
            </p>

            <div className="mt-12 rounded-2xl border border-white/20 bg-white/10 p-6 backdrop-blur-sm">
              <h3 className="text-lg font-bold">Healthcare made easier</h3>
              <p className="mt-2 text-sm leading-6 text-blue-100">
                Book appointments, check your queue and stay connected with
                your healthcare providers in one place.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-3xl font-extrabold">40+</p>
                  <p className="mt-1 text-sm text-blue-100">Visiting Doctors</p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-3xl font-extrabold">15</p>
                  <p className="mt-1 text-sm text-blue-100">Specialities</p>
                </div>
              </div>
            </div>
          </div>

          <p className="relative z-10 mt-12 text-xs text-blue-200">
            © 2026 MediChannel. All rights reserved.
          </p>
        </section>

        {/* RIGHT SIDE - REGISTRATION FORM */}
        <section className="flex items-center justify-center p-6 md:p-10">
          <div className="w-full max-w-xl">
            <div className="mb-8">
              <div className="mb-4 flex items-center gap-3 lg:hidden">
                <MediChannelLogo size="h-10 w-10" />
                <h2 className="text-xl font-extrabold text-[#102A56]">
                  MediChannel
                </h2>
              </div>

              <h2 className="text-3xl font-extrabold text-[#102A56]">
                Create Your Account
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Register as a patient to get started.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className={labelClass}>Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>NIC Number</label>
                <input
                  type="text"
                  required
                  value={nic}
                  onChange={(e) => setNic(e.target.value)}
                  placeholder="Enter your NIC number"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Date of Birth</label>
                  <input
                    type="date"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Gender</label>
                  <select
                    required
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className={inputClass}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={labelClass}>Phone Number</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="07XXXXXXXX"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@email.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Address</label>
                <textarea
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter your address"
                  rows={2}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    className={`${inputClass} pr-20`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-700"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  8–72 characters, including a letter, number and symbol.
                </p>
              </div>

              <div>
                <label className={labelClass}>Confirm Password</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your password"
                    className={`${inputClass} pr-20`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-700"
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {success && (
                <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                  {success}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#102A56] py-4 text-sm font-bold text-white shadow-lg shadow-blue-900/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Creating Account..." : "Create My Account"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => router.push("/login")}
                className="font-bold text-blue-700 hover:underline"
              >
                Login
              </button>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}