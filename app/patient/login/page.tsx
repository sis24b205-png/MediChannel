"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

interface LoginResponse {
  accessToken: string;
  expiresIn: number;
  role: string;
  mustChangePassword: boolean;
}

/* MEDICHANNEL HEART LOGO */

function MedicalLogo() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white shadow-lg">
        <svg
          viewBox="0 0 100 100"
          className="h-14 w-14"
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
      </div>

      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Medi<span className="text-[#60C7F2]">Channel</span>
        </h1>
        <p className="text-xs font-semibold tracking-[1.5px] text-blue-100">
          LANKA CARE HOSPITAL
        </p>
      </div>
    </div>
  );
}

/* LOGIN PAGE */

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");

    localStorage.removeItem("accessToken");
    localStorage.removeItem("role");

    try {
      const data = await apiRequest<LoginResponse>(
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("role", data.role);

      if (data.mustChangePassword) {
        setError(
          "Your account requires a password change. Please contact the administrator."
        );
        return;
      }

      switch (data.role.toUpperCase()) {
        case "CUSTOMER":
          router.push("/patient/dashboard");
          break;

        case "DOCTOR":
          router.push("/doctor/dashboard");
          break;

        case "MANAGER":
          router.push("/manager/dashboard");
          break;

        case "ADMIN":
          router.push("/admin/dashboard");
          break;

        default:
          setError(
            "Unknown account role. Please contact the administrator."
          );

          localStorage.removeItem("accessToken");
          localStorage.removeItem("role");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#102A56] text-white">

      {/* NAVIGATION */}

      <nav className="flex items-center justify-between border-b border-blue-300/20 px-5 py-5 sm:px-8 md:px-12">

        <Link href="/patient/home" aria-label="Patient Home">
          <MedicalLogo />
        </Link>

        <Link
          href="/patient/home"
          className="rounded-xl border border-blue-300/30 px-4 py-3 text-sm font-semibold text-blue-200 transition hover:bg-white/10 hover:text-white"
        >
          ← Back to Home
        </Link>

      </nav>

      {/* MAIN SECTION */}

      <section className="mx-auto grid min-h-[calc(100vh-150px)] max-w-7xl items-center gap-12 px-6 py-12 lg:grid-cols-2 lg:px-12">

        {/* LEFT WELCOME SECTION */}

        <div>

          <span className="inline-block rounded-full border border-blue-300/30 bg-blue-400/10 px-5 py-2 text-sm font-semibold text-blue-200">
            ♥ Your Trusted Healthcare Partner
          </span>

          <h2 className="mt-8 text-4xl font-extrabold leading-tight md:text-6xl">
            Better Healthcare.
            <span className="mt-3 block text-blue-400">
              Easier Appointments.
            </span>
          </h2>

          <p className="mt-7 max-w-lg text-base leading-8 text-blue-100/80">
            Welcome to MediChannel. Find experienced doctors, book
            appointments and manage your healthcare journey easily
            through one simple platform.
          </p>

          {/* STATISTICS */}

          <div className="mt-10 grid max-w-lg grid-cols-3 gap-4">

            <div className="rounded-2xl border border-blue-300/20 bg-[#173765] p-4">
              <h3 className="text-2xl font-extrabold text-white">
                40+
              </h3>
              <p className="mt-2 text-xs text-blue-200">
                Visiting Doctors
              </p>
            </div>

            <div className="rounded-2xl border border-blue-300/20 bg-[#173765] p-4">
              <h3 className="text-2xl font-extrabold text-white">
                15
              </h3>
              <p className="mt-2 text-xs text-blue-200">
                Specialities
              </p>
            </div>

            <div className="rounded-2xl border border-blue-300/20 bg-[#173765] p-4">
              <h3 className="text-2xl font-extrabold text-white">
                120+
              </h3>
              <p className="mt-2 text-xs text-blue-200">
                Weekly Sessions
              </p>
            </div>

          </div>

          {/* HEALTHCARE MESSAGE */}

          <div className="mt-10 flex items-center gap-4">

            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/20 text-2xl text-blue-300">
              ♥
            </div>

            <div>
              <p className="font-bold text-white">
                Your Health, Our Priority
              </p>
              <p className="text-sm text-blue-200">
                Healthcare made simple and accessible.
              </p>
            </div>

          </div>

        </div>

        {/* LOGIN CARD */}

        <div className="mx-auto w-full max-w-md rounded-3xl border border-blue-300/20 bg-[#173765] p-7 shadow-2xl shadow-black/20 sm:p-10">

          {/* LOGIN CARD HEADER */}

          <div className="mb-8 text-center">

            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-white shadow-lg">

              <svg
                viewBox="0 0 100 100"
                className="h-16 w-16"
                xmlns="http://www.w3.org/2000/svg"
                aria-label="MediChannel Heart Logo"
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

            </div>

            <p className="text-sm font-bold uppercase tracking-widest text-blue-300">
              Welcome Back
            </p>

            <h2 className="mt-2 text-3xl font-extrabold text-white">
              Sign In
            </h2>

            <p className="mt-3 text-sm text-blue-200">
              Enter your details to access your account.
            </p>

          </div>

          {/* LOGIN FORM */}

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* EMAIL */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-blue-100">
                Email Address
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                required
                autoComplete="email"
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-[#102A56] outline-none placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
            </div>

            {/* PASSWORD */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-blue-100">
                Password
              </label>

              <div className="relative">

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 pr-20 text-[#102A56] outline-none placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-blue-700"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>

              </div>
            </div>

            {/* ERROR MESSAGE */}

            {error && (
              <div className="rounded-xl border border-red-300/30 bg-red-500/10 p-3 text-sm text-red-200">
                {error}
              </div>
            )}

            {/* FORGOT PASSWORD */}

            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-sm font-semibold text-blue-300 hover:text-white"
              >
                Forgot Password?
              </Link>
            </div>

            {/* SIGN IN BUTTON */}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 py-4 font-bold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing In..." : "Sign In →"}
            </button>

          </form>

          {/* REGISTER LINK */}

          <div className="my-7 flex items-center gap-3">

            <div className="h-px flex-1 bg-blue-300/20" />

            <span className="text-xs text-blue-200">
              NEW TO MEDICHANNEL?
            </span>

            <div className="h-px flex-1 bg-blue-300/20" />

          </div>

          <Link
            href="/patient/registration"
            className="block w-full rounded-xl border border-blue-300/40 py-3.5 text-center font-bold text-white transition hover:bg-blue-400/10"
          >
            Create New Account
          </Link>

          <p className="mt-7 text-center text-xs leading-6 text-blue-200/70">
            Your account type and dashboard are identified automatically
            by MediChannel.
          </p>

        </div>

      </section>

      {/* FOOTER */}

      <footer className="border-t border-blue-300/20 px-6 py-5 text-center">

        <p className="text-sm text-blue-200">
          © 2026 MediChannel | Lanka Care Hospital
        </p>

        <p className="mt-1 text-xs text-blue-300/70">
          Better Healthcare. Easier Appointments.
        </p>

      </footer>

    </main>
  );
}