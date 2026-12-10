"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

async function registerPatient(data: {
  fullName: string;
  nic: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string;
  address: string;
  password: string;
}) {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message ||
        result?.error ||
        `Registration failed (${response.status})`
    );
  }

  return result;
}

/* SAME HEART LOGO AS HOME PAGE */

function MedicalLogo() {
  return (
    <div className="flex items-center gap-3">
      <svg
        viewBox="0 0 100 100"
        className="h-16 w-16 shrink-0"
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

      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">
          Medi<span className="text-[#60C7F2]">Channel</span>
        </h1>
        <p className="text-sm font-medium tracking-wide text-blue-100">
          LANKA CARE HOSPITAL
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    const form = e.currentTarget;
    const formData = new FormData(form);

    const fullName = String(formData.get("fullName") || "").trim();
    const nic = String(formData.get("nic") || "").trim();
    const dateOfBirth = String(formData.get("dateOfBirth") || "");
    const gender = String(formData.get("gender") || "");
    const phone = String(formData.get("phone") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const address = String(formData.get("address") || "").trim();
    const password = String(formData.get("password") || "");
    const confirmPassword = String(
      formData.get("confirmPassword") || ""
    );

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!/^(07[0-9]{8})$/.test(phone)) {
      setError("Enter a valid phone number (07XXXXXXXX).");
      return;
    }

    if (!/^(?:[0-9]{9}[VX]|[0-9]{12})$/i.test(nic)) {
      setError("Enter a valid NIC number.");
      return;
    }

    if (password.length < 8 || password.length > 72) {
      setError("Password must contain 8 to 72 characters.");
      return;
    }

    setLoading(true);

    try {
      await registerPatient({
        fullName,
        nic: nic.toUpperCase(),
        dateOfBirth,
        gender,
        phone,
        email,
        address,
        password,
      });

      setSuccess("Account created successfully! Redirecting to login...");

      form.reset();

      setTimeout(() => {
        router.push("/patient/login");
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
    "w-full rounded-xl border border-[#c8dcf7] bg-[#f4f8ff] px-4 py-3.5 text-sm text-[#102A56] outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100";

  const labelClass =
    "mb-2 block text-sm font-bold text-[#102A56]";

  return (
    <main className="min-h-screen bg-[#edf3fb] p-3 sm:p-6">
      <div className="mx-auto grid min-h-[850px] max-w-[1450px] overflow-hidden rounded-2xl bg-white shadow-2xl lg:grid-cols-[0.85fr_1.15fr]">

        {/* LEFT BLUE PANEL */}

        <section className="relative flex flex-col overflow-hidden bg-gradient-to-br from-[#061d50] via-[#073d83] to-[#0879d0] px-7 py-8 text-white sm:px-12 sm:py-10">

          <div className="absolute -left-32 top-48 h-80 w-80 rounded-full border-[45px] border-white/5" />

          <div className="absolute -right-36 top-64 h-96 w-96 rounded-full border-[55px] border-white/5" />

          <div className="relative z-10">
            <Link href="/" className="inline-block">
              <MedicalLogo />
            </Link>
          </div>

          <div className="relative z-10 mt-10 flex flex-1 flex-col items-center justify-center text-center">

            {/* DOCTOR PHOTO */}

            <div className="relative h-64 w-64 overflow-hidden rounded-full border-[7px] border-[#13b9ff] bg-white shadow-2xl sm:h-80 sm:w-80">
              <img
                src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=800&q=90"
                alt="Healthcare professional"
                className="h-full w-full object-cover object-center"
              />
            </div>

            <h2 className="mt-8 text-3xl font-extrabold sm:text-4xl">
              Create Your Account
            </h2>

            <p className="mt-4 max-w-md text-base leading-7 text-blue-100">
              Register as a patient and book your appointments with ease.
              Your health is our priority.
            </p>
          </div>

          {/* BOTTOM FEATURE CARDS */}

          <div className="relative z-10 mt-8 grid grid-cols-2 gap-4">

            <div className="rounded-2xl border border-blue-300/40 bg-white/10 p-4 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="text-4xl">◷</span>
                <div>
                  <h3 className="text-2xl font-extrabold">24/7</h3>
                  <p className="text-xs text-blue-100">Easy access</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-blue-300/40 bg-white/10 p-4 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="text-4xl">♡</span>
                <div>
                  <h3 className="text-2xl font-extrabold">Care</h3>
                  <p className="text-xs text-blue-100">Focused on you</p>
                </div>
              </div>
            </div>

          </div>

          <p className="relative z-10 mt-8 text-center text-xs text-blue-200">
            © 2026 MediChannel | Lanka Care Hospital
          </p>

        </section>

        {/* RIGHT WHITE REGISTER FORM */}

        <section className="bg-white px-6 py-9 sm:px-10 lg:px-12">

          <div className="mb-8">
            <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-600">
              PATIENT REGISTRATION
            </p>

            <h2 className="mt-3 text-3xl font-extrabold text-[#102A56] sm:text-4xl">
              Create Account
            </h2>

            <p className="mt-3 text-sm text-slate-500">
              Fill in your details to get started with MediChannel.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* FULL NAME */}

            <div>
              <label className={labelClass}>Full Name</label>
              <input
                name="fullName"
                type="text"
                required
                maxLength={150}
                placeholder="Enter your full name"
                className={inputClass}
              />
            </div>

            {/* NIC AND DOB */}

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>NIC Number</label>
                <input
                  name="nic"
                  type="text"
                  required
                  maxLength={12}
                  placeholder="Enter your NIC"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Date of Birth</label>
                <input
                  name="dateOfBirth"
                  type="date"
                  required
                  className={inputClass}
                />
              </div>
            </div>

            {/* GENDER AND PHONE */}

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Gender</label>
                <select
                  name="gender"
                  required
                  defaultValue=""
                  className={inputClass}
                >
                  <option value="" disabled>
                    Select gender
                  </option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Phone Number</label>
                <input
                  name="phone"
                  type="tel"
                  required
                  maxLength={10}
                  placeholder="07XXXXXXXX"
                  className={inputClass}
                />
              </div>
            </div>

            {/* EMAIL */}

            <div>
              <label className={labelClass}>Email Address</label>
              <input
                name="email"
                type="email"
                required
                maxLength={254}
                placeholder="example@email.com"
                className={inputClass}
              />
            </div>

            {/* ADDRESS */}

            <div>
              <label className={labelClass}>Home Address</label>
              <textarea
                name="address"
                required
                maxLength={500}
                rows={3}
                placeholder="Enter your complete address"
                className={inputClass}
              />
            </div>

            {/* PASSWORD */}

            <div>
              <label className={labelClass}>Password</label>

              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={72}
                  placeholder="Create a strong password"
                  className={`${inputClass} pr-20`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-extrabold text-blue-700"
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>

              <p className="mt-2 text-xs text-blue-600">
                Minimum 8 characters with a letter, number and symbol.
              </p>
            </div>

            {/* CONFIRM PASSWORD */}

            <div>
              <label className={labelClass}>Confirm Password</label>

              <div className="relative">
                <input
                  name="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  required
                  placeholder="Enter your password again"
                  className={`${inputClass} pr-20`}
                />

                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-extrabold text-blue-700"
                >
                  {showConfirm ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>

            {/* ERROR MESSAGE */}

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* SUCCESS MESSAGE */}

            {success && (
              <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                {success}
              </div>
            )}

            {/* SUBMIT BUTTON */}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-[#0751ae] to-[#082c78] py-4 text-base font-extrabold text-white shadow-lg shadow-blue-900/20 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "CREATING ACCOUNT..."
                : "CREATE MY ACCOUNT  →"}
            </button>

          </form>

          {/* LOGIN LINK */}

          <div className="mt-7 border-t border-slate-100 pt-6 text-center">
            <p className="text-sm text-slate-500">
              Already have an account?{" "}
              <Link
                href="/patient/login"
                className="font-extrabold text-blue-700 hover:underline"
              >
                Sign In
              </Link>
            </p>
          </div>

        </section>
      </div>
    </main>
  );
}