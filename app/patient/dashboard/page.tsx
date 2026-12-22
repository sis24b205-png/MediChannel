"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const navItems = [
  { label: "Dashboard", icon: "dashboard", href: "/patient/dashboard" },
  { label: "Find Doctors", icon: "search", href: "/patient/find/doctors" },
  { label: "Book Appointment", icon: "calendar", href: "/patient/book-appointment" },
  { label: "My Appointments", icon: "appointments", href: "/patient/appointments" },
  { label: "Medical Records", icon: "records", href: "/patient/medical-records" },
  { label: "Notifications", icon: "bell", href: "/patient/notifications" },
  { label: "My Profile", icon: "user", href: "/patient/profile" },
];

const quickActions = [
  {
    title: "Book Appointment",
    description: "Schedule your hospital visit",
    icon: "calendar",
    href: "/patient/book-appointment",
    color: "bg-blue-50 text-blue-700",
  },
  {
    title: "Find Doctors",
    description: "Find the right specialist",
    icon: "search",
    href: "/patient/find/doctors",
    color: "bg-violet-50 text-violet-700",
  },
  {
    title: "Medical Records",
    description: "View your health records",
    icon: "records",
    href: "/patient/medical-records",
    color: "bg-emerald-50 text-emerald-700",
  },
  {
    title: "My Profile",
    description: "Manage your personal details",
    icon: "user",
    href: "/patient/profile",
    color: "bg-orange-50 text-orange-700",
  },
];

function MedicalLogo() {
  return (
    <Link href="/patient/home" className="flex items-center gap-3">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center">
        <svg viewBox="0 0 100 100" className="h-12 w-12">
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
        <p className="text-xl font-extrabold tracking-tight text-white">
          Medi<span className="text-[#60C7F2]">Channel</span>
        </p>
        <p className="text-[9px] font-semibold tracking-[2px] text-blue-200">
          LANKA CARE HOSPITAL
        </p>
      </div>
    </Link>
  );
}

function Icon({
  name,
  size = 23,
}: {
  name: string;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="8" height="8" rx="2" />
          <rect x="14" y="3" width="7" height="5" rx="2" />
          <rect x="14" y="11" width="7" height="10" rx="2" />
          <rect x="3" y="14" width="8" height="7" rx="2" />
        </svg>
      );

    case "search":
      return (
        <svg {...common}>
          <circle cx="10.8" cy="10.8" r="7" />
          <path d="m16 16 5 5" />
        </svg>
      );

    case "calendar":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M7 3v4M17 3v4M3 10h18M12 13v5M9.5 15.5h5" />
        </svg>
      );

    case "appointments":
      return (
        <svg {...common}>
          <rect x="4" y="3" width="16" height="18" rx="3" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </svg>
      );

    case "records":
      return (
        <svg {...common}>
          <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <path d="M12 11v6M9 14h6" />
        </svg>
      );

    case "bell":
      return (
        <svg {...common}>
          <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
        </svg>
      );

    case "user":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );

    case "logout":
      return (
        <svg {...common}>
          <path d="M10 17l5-5-5-5M15 12H3" />
          <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
        </svg>
      );

    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
        </svg>
      );
  }
}

export default function DashboardPage() {
  const [name, setName] = useState("Patient");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    const savedName = localStorage.getItem("fullName");

    if (savedName) {
      setName(savedName);
    }
  }, []);

  function logout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("role");
    localStorage.removeItem("fullName");

    window.location.href = "/patient/login";
  }

  function handleSearch() {
    const query = searchText.trim();

    if (query) {
      window.location.href = `/patient/find/doctors?search=${encodeURIComponent(query)}`;
    } else {
      window.location.href = "/patient/find/doctors";
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-[#102a56]">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside className="hidden w-[270px] shrink-0 flex-col bg-[#082653] px-5 py-8 text-white lg:flex">
          <div className="mb-12 px-2">
            <MedicalLogo />
          </div>

          <p className="mb-4 px-4 text-[10px] font-bold uppercase tracking-[2px] text-blue-300">
            Main Menu
          </p>

          <nav className="flex-1 space-y-2">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-4 rounded-xl px-4 py-3.5 transition ${
                  item.label === "Dashboard"
                    ? "bg-[#24558d] text-white shadow-lg"
                    : "text-blue-100 hover:bg-[#173e70]"
                }`}
              >
                <Icon name={item.icon} />
                <span className="text-sm font-semibold">
                  {item.label}
                </span>
              </Link>
            ))}
          </nav>

          <div className="mt-8 border-t border-blue-300/20 pt-6">
            <button
              onClick={logout}
              className="flex w-full items-center gap-4 rounded-xl px-4 py-3 text-blue-100 hover:bg-[#173e70]"
            >
              <Icon name="logout" />
              <span className="text-sm font-semibold">Logout</span>
            </button>
          </div>
        </aside>

        {/* MAIN AREA */}
        <main className="min-w-0 flex-1">

          {/* TOP HEADER */}
          <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 md:px-9">
            <div className="flex flex-1 items-center gap-3 lg:max-w-[520px]">
              <button
                onClick={() => setMobileMenu(!mobileMenu)}
                className="rounded-lg bg-blue-50 p-2 lg:hidden"
                aria-label="Toggle menu"
              >
                <span className="text-xl">☰</span>
              </button>

              <div className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                <Icon name="search" size={20} />

                <input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleSearch();
                    }
                  }}
                  placeholder="Search doctors, specialities..."
                  className="w-full text-sm outline-none"
                />

                <button
                  onClick={handleSearch}
                  className="rounded-lg bg-[#102A56] px-3 py-2 text-xs font-bold text-white hover:bg-[#17477f]"
                >
                  Search
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/patient/notifications"
                className="relative rounded-full p-2 hover:bg-blue-50"
                aria-label="Notifications"
              >
                <Icon name="bell" size={24} />
                <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />
              </Link>

              <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#17477f] text-white">
                  <Icon name="user" size={24} />
                </div>

                <div className="hidden sm:block">
                  <p className="max-w-[140px] truncate text-sm font-bold">
                    {name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Patient Account
                  </p>
                </div>
              </div>
            </div>
          </header>

          {/* MOBILE MENU */}
          {mobileMenu && (
            <div className="border-b border-slate-200 bg-[#082653] p-4 text-white lg:hidden">
              <div className="mb-5">
                <MedicalLogo />
              </div>

              {navItems.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenu(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 hover:bg-white/10"
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                </Link>
              ))}

              <button
                onClick={logout}
                className="mt-3 flex items-center gap-3 px-3 py-3"
              >
                <Icon name="logout" />
                Logout
              </button>
            </div>
          )}

          <div className="space-y-7 p-5 md:p-9">

            {/* WELCOME SECTION */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#082653] via-[#17477f] to-[#397bad] shadow-lg">
              <div className="grid items-center md:grid-cols-[1.1fr_0.9fr]">

                <div className="relative z-10 px-7 py-10 md:px-11 md:py-14">
                  <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-blue-100">
                    <span className="h-2 w-2 rounded-full bg-green-400" />
                    PATIENT PORTAL
                  </div>

                  <p className="text-lg text-blue-100">
                    Welcome Back,
                  </p>

                  <h1 className="mt-2 text-3xl font-extrabold text-white md:text-4xl">
                    {name}!
                  </h1>

                  <p className="mt-5 max-w-lg text-sm leading-7 text-blue-100 md:text-base">
                    Your health journey matters to us. Find trusted doctors,
                    manage appointments and access your medical information
                    conveniently in one place.
                  </p>

                  <div className="mt-8 flex flex-wrap gap-3">
                    <Link
                      href="/patient/book-appointment"
                      className="flex items-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-[#102a56] shadow-md transition hover:bg-blue-50"
                    >
                      <Icon name="calendar" size={19} />
                      Book Appointment
                    </Link>

                    <Link
                      href="/patient/find-doctor"
                      className="flex items-center gap-2 rounded-xl border border-white/70 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
                    >
                      <Icon name="search" size={19} />
                      Find Doctors
                    </Link>
                  </div>
                </div>

                {/* DOCTOR PHOTO */}
                <div className="relative h-[260px] md:h-full md:min-h-[380px]">
                  <img
                    src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1000&auto=format&fit=crop&q=85"
                    alt="Doctor consulting with a patient in a hospital"
                    className="absolute inset-0 h-full w-full object-cover"
                  />

                  <div className="absolute inset-0 bg-gradient-to-r from-[#17477f] via-[#17477f]/30 to-transparent" />

                  <div className="absolute bottom-5 right-5 rounded-2xl border border-white/30 bg-white/90 px-5 py-4 shadow-xl backdrop-blur">
                    <p className="text-sm font-extrabold text-[#102a56]">
                      Your Health Comes First
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Quality care, closer to you
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* SUMMARY CARDS */}
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  title: "Upcoming Appointments",
                  value: "—",
                  icon: "calendar",
                  color: "bg-blue-50 text-blue-700",
                },
                {
                  title: "Total Appointments",
                  value: "—",
                  icon: "appointments",
                  color: "bg-violet-50 text-violet-700",
                },
                {
                  title: "Medical Records",
                  value: "—",
                  icon: "records",
                  color: "bg-emerald-50 text-emerald-700",
                },
                {
                  title: "Notifications",
                  value: "—",
                  icon: "bell",
                  color: "bg-orange-50 text-orange-700",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${item.color}`}
                  >
                    <Icon name={item.icon} size={27} />
                  </div>

                  <div>
                    <p className="text-xs font-semibold leading-5 text-slate-500">
                      {item.title}
                    </p>
                    <p className="mt-1 text-3xl font-extrabold">
                      {item.value}
                    </p>
                  </div>
                </div>
              ))}
            </section>

            {/* APPOINTMENT AND QUICK ACTIONS */}
            <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">

              <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold">
                      Your Next Appointment
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Keep track of your upcoming visits
                    </p>
                  </div>

                  <Icon name="calendar" size={27} />
                </div>

                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-7 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-[#17477f]">
                    <Icon name="calendar" size={30} />
                  </div>

                  <h3 className="mt-4 font-bold">
                    No appointment yet
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Your upcoming appointments will appear here.
                  </p>

                  <Link
                    href="/patient/book-appointment"
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#102a56] px-5 py-3 text-sm font-bold text-white hover:bg-[#17477f]"
                  >
                    Book Your First Appointment →
                  </Link>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <h2 className="text-xl font-extrabold">
                  Quick Actions
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Everything you need, just one click away
                </p>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {quickActions.map((action) => (
                    <Link
                      key={action.title}
                      href={action.href}
                      className="group flex items-center gap-4 rounded-xl border border-slate-100 bg-white p-4 transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-md"
                    >
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${action.color}`}
                      >
                        <Icon name={action.icon} size={25} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-sm font-bold">
                          {action.title}
                        </h3>

                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          {action.description}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>

            {/* FOOTER */}
            <footer className="border-t border-slate-200 py-6 text-center">
              <p className="text-sm font-semibold text-[#102a56]">
                MediChannel
              </p>

              <p className="mt-1 text-xs text-slate-400">
                © 2026 Lanka Care Hospital. All rights reserved.
              </p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}