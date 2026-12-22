"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function ManagerLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Invalid email or password");
      }

      if (data.role !== "MANAGER") {
        throw new Error("This account is not a Manager account.");
      }

      localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("role", data.role);

      router.push("/manager/sessions");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#071B3A] px-4 py-10">
      <div className="w-full max-w-[520px] rounded-[28px] bg-white px-8 py-10 shadow-2xl sm:px-12">

        <div className="mb-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-cyan-50 px-4 py-2 text-sm font-semibold text-cyan-700">
            <span className="h-2 w-2 rounded-full bg-cyan-500"></span>
            Hospital Management Portal
          </span>

          <h1 className="mt-7 text-3xl font-bold tracking-tight text-[#102a56]">
            Welcome Back!
          </h1>

          <p className="mt-3 leading-7 text-gray-500">
            Login to your Manager account and manage hospital operations.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#18345f]">
              Email Address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="manager@example.com"
              required
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-4 text-gray-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#18345f]">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-4 pr-20 text-gray-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-cyan-700 hover:text-blue-800"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-[#1765c1] to-[#258bdc] py-4 font-bold text-white shadow-lg transition hover:from-[#1055a8] hover:to-[#1478c5] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing In..." : "Sign In to Manager Portal"}
          </button>
        </form>

        <div className="mt-10 text-center">
          <p className="text-xs text-gray-400">
            Secure Hospital Management System
          </p>
          <p className="mt-2 text-sm font-semibold text-[#315b91]">
            Lanka Care Hospital
          </p>
        </div>
      </div>
    </main>
  );
}