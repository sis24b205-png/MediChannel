"use client";
import Image from "next/image";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api-client";
import {
  dashboardRoutes,
  isUserRole,
  type LoginResult,
} from "@/lib/auth-types";

function MediChannelLogo({ size = "h-16 w-16" }: { size?: string }) {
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

function subscribeToLocation(callback: () => void) {
  window.addEventListener("popstate", callback);

  return () => {
    window.removeEventListener("popstate", callback);
  };
}

function getSessionExpired() {
  return new URLSearchParams(window.location.search)
    .get("reason") === "session-expired";
}

function getServerSessionExpired() {
  return false;
}

export default function LoginPage() {
  const router = useRouter();

  const sessionExpired = useSyncExternalStore(
    subscribeToLocation,
    getSessionExpired,
    getServerSessionExpired
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const result = await apiRequest<LoginResult>(
        "/api/auth/login",
        {
          method: "POST",
          body: {
            email: email.trim(),
            password,
          },
        }
      );

      if (
        !isUserRole(result.role) ||
        typeof result.mustChangePassword !== "boolean"
      ) {
        throw new Error("Invalid authentication response");
      }

      setPassword("");

      if (result.mustChangePassword) {
        router.replace("/change-password");
      } else {
        router.replace(dashboardRoutes[result.role]);
      }

      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        switch (err.status) {
          case 400:
            setError("Please check your email and password.");
            break;
          case 401:
            setError("Invalid email or password.");
            break;
          case 403:
            setError("Unable to access this account.");
            break;
          case 429:
            setError("Too many attempts. Please try again later.");
            break;
          default:
            setError("Unable to sign in. Please try again.");
        }
      } else {
        setError("Unable to sign in. Please try again.");
      }

      setPassword("");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F1F6FF]">

      {/* Header */}
      <header className="flex items-center justify-between bg-white px-5 py-4 shadow-sm md:px-10">
        <Link href="/" className="flex items-center gap-2">
          <MediChannelLogo size="h-14 w-14" />
          <span className="text-2xl font-extrabold tracking-tight text-[#102A56] md:text-3xl">
            Medi<span className="text-blue-600">Channel</span>
          </span>
        </Link>

        <Link
          href="/register"
          className="flex items-center gap-2 font-bold text-blue-700 transition hover:text-blue-900"
        >
          Create Account
          <span className="text-xl">→</span>
        </Link>
      </header>

      {/* Main Section */}
      <section className="grid min-h-[calc(100vh-88px)] lg:grid-cols-2">

        {/* Left Side */}
        <div className="relative flex min-h-[620px] flex-col overflow-hidden bg-gradient-to-br from-[#061C48] via-[#063879] to-[#0877D8] px-7 py-12 text-white md:px-12 lg:min-h-[calc(100vh-88px)]">

          <div className="absolute -right-24 top-10 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl" />
          <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-cyan-300/20 blur-3xl" />

          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-3 rounded-full bg-white px-5 py-3 text-[#102A56] shadow-lg">
              <span className="h-3 w-3 rounded-full bg-emerald-500" />
              <span className="font-bold">Welcome Back</span>
            </div>

            <h1 className="max-w-xl text-4xl font-extrabold leading-tight md:text-5xl">
              Your Health Journey Continues{" "}
              <span className="text-cyan-400">Here.</span>
            </h1>

            <p className="mt-6 max-w-md text-base leading-8 text-blue-100 md:text-lg">
              Manage your appointments, connect with doctors and take care of
              your health with MediChannel.
            </p>

            <div className="mt-9 space-y-5">
              <div className="flex items-center gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-400/30 text-xl">
                  📅
                </span>
                <span className="font-semibold">Book Appointments Easily</span>
              </div>

              <div className="flex items-center gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-400/30 text-xl">
                  ⏱️
                </span>
                <span className="font-semibold">Track Your Queue</span>
              </div>

              <div className="flex items-center gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-400/30 text-xl">
                  ♥
                </span>
                <span className="font-semibold">Get Expert Care</span>
              </div>
            </div>
          </div>

          {/* Doctor Image */}
          <div className="pointer-events-none absolute bottom-0 right-0 h-[48%] w-[75%] overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-t from-[#0877D8]/30 to-transparent" />
            <Image width={900} height={675}
              src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=900&auto=format&fit=crop"
              alt="Doctor"
              className="h-full w-full object-cover object-top opacity-95"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#063879] via-transparent to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0877D8]/20 via-transparent to-transparent" />
          </div>
        </div>

        {/* Right Side */}
        <div className="flex items-center justify-center px-5 py-12 md:px-10 lg:px-12">

          <div className="w-full max-w-xl rounded-[30px] border border-blue-100 bg-white px-6 py-9 shadow-[0_15px_50px_rgba(37,99,235,0.12)] md:px-12 md:py-10">

            {/* Logo */}
            <div className="mb-7 text-center">
              <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-blue-50">
                <MediChannelLogo size="h-24 w-24" />
              </div>

              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#102A56]">
                Medi<span className="text-blue-600">Channel</span>
              </h2>

              <p className="mt-2 font-medium text-slate-600">
                Better Healthcare. Easier Appointments.
              </p>
            </div>

            {/* Heading */}
            <div className="mb-7 text-center">
              <h3 className="text-3xl font-extrabold text-[#102A56]">
                Sign In
              </h3>
              <p className="mt-2 text-slate-500">
                Enter your details to access your account.
              </p>
            </div>

            {sessionExpired && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
              >
                <p className="font-bold">Session Expired</p>
                <p className="mt-1">
                  Your session has expired. Please log in again to continue.
                </p>
              </div>
            )}
            {/* Login Form */}
            <form onSubmit={handleLogin} className="space-y-5">

              {/* Email */}
              <div>
                <label className="mb-2 block text-sm font-bold text-[#102A56]">
                  Email Address
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-blue-200 px-4 transition focus-within:border-blue-600 focus-within:ring-4 focus-within:ring-blue-100">
                  <svg className="h-6 w-6 shrink-0 text-[#102A56]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>

                  <input
                    type="email"
                    required
                    autoComplete="username"
                    maxLength={254}
                    disabled={loading}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="h-14 w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="mb-2 block text-sm font-bold text-[#102A56]">
                  Password
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-blue-200 px-4 transition focus-within:border-blue-600 focus-within:ring-4 focus-within:ring-blue-100">
                  <svg className="h-6 w-6 shrink-0 text-[#102A56]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="4" y="10" width="16" height="11" rx="2" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                    <path d="M12 14v3" />
                  </svg>

                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    maxLength={72}
                    disabled={loading}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-14 w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
                  />

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => setShowPassword(!showPassword)}
                    className="shrink-0 text-sm font-bold text-blue-600 hover:text-blue-800"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {/* Error message */}
              {error && (
                <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              {/* Login Button */}
              <button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#082D69] py-4 text-lg font-bold text-white shadow-lg shadow-blue-900/20 transition hover:-translate-y-0.5 hover:bg-[#061F4B] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>↪</span>
                {loading ? "Signing in..." : "Login"}
              </button>

            </form>

            {/* Create Account */}
            <p className="mt-8 text-center text-sm text-slate-600">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="font-bold text-blue-600 hover:underline"
              >
                Create Account
              </Link>
            </p>

          </div>
        </div>
      </section>
    </main>
  );
}