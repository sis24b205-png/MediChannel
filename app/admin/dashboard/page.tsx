"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

/* PATIENT LOGIN SAME MEDICHANNEL LOGO */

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
        <h1 className="text-2xl font-extrabold tracking-tight text-white">
          Medi<span className="text-[#60C7F2]">Channel</span>
        </h1>

        <p className="text-xs font-semibold tracking-[1.5px] text-blue-100">
          LANKA CARE HOSPITAL
        </p>
      </div>
    </div>
  );
}

/* ICONS */

function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    dashboard: <><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="11" width="7" height="10" rx="1.5"/><rect x="3" y="14" width="8" height="7" rx="1.5"/></>,
    patients: <><path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    doctors: <><path d="M8 3v4M16 3v4M5 7h14v3a7 7 0 0 1-14 0V7Z"/><path d="M12 17v4M9 21h6M12 10v5M9.5 12.5h5"/></>,
    managers: <><circle cx="9" cy="8" r="3.5"/><path d="M2.5 21v-2a6.5 6.5 0 0 1 13 0v2M17 5a3.5 3.5 0 0 1 0 7M19 15a5 5 0 0 1 2.5 4.3V21"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M8 17h3"/></>,
    reports: <><path d="M4 20V11h4v9M10 20V4h4v16M16 20v-8h4v8M2 20h20"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.8 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.8-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.8-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.8 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" transform="translate(-1 -1)"/></>,
    notification: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
  };

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name] || paths.dashboard}
    </svg>
  );
}

const navItems = [
  ["Dashboard", "dashboard", "/admin/dashboard"],
  ["Patients", "patients", "/admin/patients"],
  ["Doctors", "doctors", "/admin/doctors"],
  ["Managers", "managers", "/manager/sessions"],
  ["Appointments", "calendar", "#appointments"],
  ["Reports", "reports", "#reports"],
  ["Settings", "settings", "#settings"],
];

const appointments = [
  ["#A1084", "A. Safwan", "Dr. N. Farooq", "Dec 07, 10:00 AM", "Completed"],
  ["#A1083", "Fathima A.", "Dr. S. Azmi", "Dec 07, 11:30 AM", "Scheduled"],
  ["#A1082", "M. Hameed", "Dr. R. Nazeer", "Dec 07, 02:00 PM", "Scheduled"],
  ["#A1081", "I. Rilwan", "Dr. H. Yusri", "Dec 06, 04:00 PM", "Cancelled"],
];

const barValues = [34, 52, 47, 68, 88, 73, 56, 81, 62, 72, 76, 94];
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

type AdminUserPage = {
  totalElements: number;
};

type Stat = {
  title: string;
  value: string;
  change: string;
  icon: string;
  color: string;
};

export default function AdminDashboardPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState("Dashboard");
  const [year, setYear] = useState("2026");
  const [apiError, setApiError] = useState("");

  const [stats, setStats] = useState<Stat[]>([
    { title: "Total Patients", value: "0", change: "Live", icon: "patients", color: "blue" },
    { title: "Total Doctors", value: "0", change: "Live", icon: "doctors", color: "rose" },
    { title: "Total Managers", value: "0", change: "Live", icon: "managers", color: "purple" },
    { title: "Administrators", value: "0", change: "Live", icon: "shield", color: "green" },
  ]);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    const role = localStorage.getItem("role");

    console.log("Token exists:", Boolean(token));
    console.log("Role:", role);

    if (!token || role !== "ADMIN") {
      router.replace("/admin/login");
      return;
    }

    async function loadDashboard() {
      try {
        setApiError("");

        const roles = ["CUSTOMER", "DOCTOR", "MANAGER", "ADMIN"];

        const results = await Promise.all(
          roles.map((userRole) =>
            apiRequest<AdminUserPage>(
              `/api/admin/users?role=${userRole}&page=0&size=1`
            )
          )
        );

        setStats([
          {
            title: "Total Patients",
            value: String(results[0].totalElements),
            change: "Live",
            icon: "patients",
            color: "blue",
          },
          {
            title: "Total Doctors",
            value: String(results[1].totalElements),
            change: "Live",
            icon: "doctors",
            color: "rose",
          },
          {
            title: "Total Managers",
            value: String(results[2].totalElements),
            change: "Live",
            icon: "managers",
            color: "purple",
          },
          {
            title: "Administrators",
            value: String(results[3].totalElements),
            change: "Live",
            icon: "shield",
            color: "green",
          },
        ]);
      } catch (error) {
        console.error("Admin dashboard API error:", error);

        setApiError(
          error instanceof Error
            ? error.message
            : "Unable to load dashboard data"
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [router]);

  function logout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("role");
    router.replace("/admin-login");
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-lg font-semibold text-[#102A56]">
        Loading Dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F6FC] text-slate-800 lg:flex">

      {/* SIDEBAR */}
      <aside className="flex w-full flex-col bg-[#0B2D55] text-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-[255px]">

        {/* UPDATED PATIENT LOGIN LOGO */}
        <div className="flex items-center border-b border-white/10 px-5 py-5">
          <MedicalLogo />
        </div>

        <div className="px-4 py-7">
          <p className="mb-5 px-3 text-xs font-bold tracking-[2px] text-blue-300">WORKSPACE</p>

          <nav className="space-y-2">
            {navItems.map(([label, icon, href]) => (
              <a
                key={label}
                href={href}
                onClick={() => setActive(label)}
                className={`flex items-center gap-4 rounded-xl px-4 py-3.5 text-sm font-semibold transition ${
                  active === label
                    ? "bg-white text-[#0B2D55] shadow-md"
                    : "text-blue-100 hover:bg-white/10"
                }`}
              >
                <Icon name={icon} size={21}/>
                {label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mt-auto hidden p-5 lg:block">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-sm font-bold">Lanka Care Hospital</p>
            <p className="mt-1 text-xs text-blue-200">Administration Portal</p>
          </div>

          <button onClick={logout} className="mt-4 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-blue-100 hover:bg-white/10">
            ↪ Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="min-w-0 flex-1 lg:ml-[255px]">

        {/* HEADER */}
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 shadow-sm md:px-8">
          <div>
            <p className="text-xs font-bold tracking-[1.5px] text-blue-700">LANKA CARE HOSPITAL</p>
            <h2 className="mt-1 text-2xl font-extrabold text-[#102A56]">Administration</h2>
          </div>

          <div className="flex items-center gap-4">
            <button className="relative rounded-full p-2 text-[#102A56]" aria-label="Notifications">
              <Icon name="notification" size={24}/>
              <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white"/>
            </button>

            <div className="h-9 w-px bg-slate-200"/>

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0B2D55] text-lg font-bold text-white">A</div>
              <div className="hidden sm:block">
                <p className="text-sm font-bold text-[#102A56]">Administrator</p>
                <p className="text-xs text-slate-500">System Admin</p>
              </div>
            </div>

            <button onClick={logout} className="hidden rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 sm:block">
              Logout
            </button>
          </div>
        </header>

        <div className="space-y-6 p-4 md:p-7">

          {/* WELCOME BANNER */}
          <section id="dashboard" className="relative overflow-hidden rounded-2xl bg-[#0D4B88] shadow-sm">
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: "linear-gradient(90deg,#073A70 0%,#0B4C8B 46%,rgba(7,65,128,.15) 100%),url('https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=1400&q=85')",
              }}
            />

            <div className="relative px-7 py-10 md:px-12 md:py-12">
              <p className="text-xs font-bold tracking-[2px] text-blue-200">ADMINISTRATION DASHBOARD</p>

              <h1 className="mt-4 text-4xl font-extrabold leading-tight text-white md:text-5xl">
                Welcome Back,<br/>Administrator!
              </h1>

              <p className="mt-4 max-w-xl text-base leading-7 text-blue-100 md:text-lg">
                Manage hospital operations, appointments, patients and medical staff from one place.
              </p>
            </div>
          </section>

          {/* API ERROR */}
          {apiError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
              Dashboard API Error: {apiError}
            </div>
          )}

          {/* STATISTICS */}
          <section className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-4">
            {stats.map((item) => (
              <div key={item.title} className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-base font-bold text-slate-600">{item.title}</p>
                    <h3 className="mt-3 text-4xl font-extrabold tracking-tight text-[#102A56] md:text-5xl">{item.value}</h3>
                  </div>

                  <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                    item.color === "blue" ? "bg-blue-50 text-blue-700" :
                    item.color === "rose" ? "bg-rose-50 text-rose-600" :
                    item.color === "purple" ? "bg-violet-50 text-violet-700" :
                    "bg-emerald-50 text-emerald-700"
                  }`}>
                    <Icon name={item.icon} size={27}/>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-400">Database records</span>
                  <span className="text-sm font-bold text-emerald-600">● {item.change}</span>
                </div>
              </div>
            ))}
          </section>

          {/* CHARTS */}
          <section className="grid items-stretch gap-5 xl:grid-cols-2">

            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <Icon name="calendar" size={24}/>
                  </div>

                  <div>
                    <h2 className="text-lg font-extrabold text-[#102A56]">Appointment Overview</h2>
                    <p className="mt-1 text-sm text-slate-400">Monthly appointments</p>
                  </div>
                </div>

                <select value={year} onChange={(e) => setYear(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 outline-none">
                  <option>2026</option>
                  <option>2025</option>
                  <option>2024</option>
                </select>
              </div>

              <div className="mt-7 flex h-40 items-end justify-between gap-1 border-b border-slate-100 px-1">
                {barValues.map((height, index) => (
                  <div key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <div className="w-full max-w-9 rounded-t-md bg-gradient-to-t from-[#12559A] to-[#4B9BE4] transition hover:brightness-110" style={{height: `${height}%`}}/>
                    <span className="text-[11px] font-medium text-slate-500">{months[index]}</span>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs text-slate-400">Sample chart · Appointment API connection pending</p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <Icon name="reports" size={24}/>
                </div>

                <div>
                  <h2 className="text-lg font-extrabold text-[#102A56]">Appointment Status</h2>
                  <p className="mt-1 text-sm text-slate-400">Booking distribution</p>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-7">
                <div className="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-full"
                  style={{background:"conic-gradient(#1262B5 0% 62%,#2CC49B 62% 86%,#F4C95D 86% 94%,#EF5B65 94% 100%)"}}>
                  <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white">
                    <strong className="text-2xl font-extrabold text-[#102A56]">1,584</strong>
                    <span className="text-xs text-slate-400">Total</span>
                  </div>
                </div>

                <div className="min-w-[140px] flex-1 space-y-4">
                  {[
                    ["Completed","62%","#1262B5"],
                    ["Scheduled","24%","#2CC49B"],
                    ["In Progress","8%","#F4C95D"],
                    ["Cancelled","6%","#EF5B65"],
                  ].map(([label,value,color])=>(
                    <div key={label} className="flex items-center justify-between gap-2 text-sm">
                      <div className="flex items-center gap-2 font-medium text-slate-600">
                        <span className="h-3 w-3 rounded-full" style={{backgroundColor:color}}/>
                        {label}
                      </div>
                      <strong className="text-[#102A56]">{value}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <p className="mt-5 text-xs text-slate-400">Sample status distribution · API connection pending</p>
            </div>
          </section>

          {/* RECENT APPOINTMENTS + QUICK ACCESS */}
          <section className="grid items-start gap-5 2xl:grid-cols-[1.65fr_1fr]">

            <div id="appointments" className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 p-6">
                <div>
                  <h2 className="text-lg font-extrabold text-[#102A56]">Recent Appointments</h2>
                  <p className="mt-1 text-sm text-slate-400">Latest patient bookings</p>
                </div>

                <a href="#appointments" className="text-sm font-bold text-blue-700 hover:underline">View All →</a>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[580px] text-left text-sm">
                  <thead className="bg-[#F1F6FC] text-xs font-bold uppercase tracking-wide text-[#36516E]">
                    <tr>
                      <th className="px-4 py-4">ID</th>
                      <th className="px-4 py-4">Patient</th>
                      <th className="px-4 py-4">Doctor</th>
                      <th className="px-4 py-4">Date & Time</th>
                      <th className="px-4 py-4">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {appointments.map((row) => (
                      <tr key={row[0]} className="border-b border-slate-100 hover:bg-blue-50/50">
                        <td className="whitespace-nowrap px-4 py-5 font-bold text-[#102A56]">{row[0]}</td>
                        <td className="whitespace-nowrap px-4 py-5 font-semibold">{row[1]}</td>
                        <td className="whitespace-nowrap px-4 py-5 text-slate-500">{row[2]}</td>
                        <td className="whitespace-nowrap px-4 py-5 text-slate-500">{row[3]}</td>
                        <td className="px-4 py-5">
                          <span className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold ${
                            row[4] === "Completed" ? "bg-emerald-100 text-emerald-700" :
                            row[4] === "Scheduled" ? "bg-blue-100 text-blue-700" :
                            "bg-slate-100 text-slate-600"
                          }`}>{row[4]}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="px-6 pb-4 text-xs text-slate-400">Sample appointments · Live data connection pending</p>
            </div>

            {/* QUICK ACCESS */}
            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="mb-6">
                <h2 className="text-lg font-extrabold text-[#102A56]">Quick Access</h2>
                <p className="mt-1 text-sm text-slate-400">Frequently used actions</p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  ["calendar","New Appointment","#appointments"],
                  ["patients","Add Patient","#patients"],
                  ["doctors","Add Doctor","#doctors"],
                  ["managers","Manage Users","#managers"],
                  ["reports","View Reports","#reports"],
                  ["settings","System Settings","#settings"],
                ].map(([icon,label,href])=>(
                  <a key={label} href={href} className="group flex min-h-[115px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-2 py-4 text-center transition hover:border-blue-300 hover:bg-blue-50">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAF2FC] text-[#15599C] transition group-hover:bg-[#0B2D55] group-hover:text-white">
                      <Icon name={icon} size={24}/>
                    </span>
                    <span className="mt-3 text-xs font-bold leading-5 text-[#102A56]">{label}</span>
                  </a>
                ))}
              </div>
            </div>
          </section>

          {/* MANAGEMENT SECTIONS */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["patients","Patients","Patient management"],
              ["doctors","Doctors","Doctor management"],
              ["managers","Managers","Manager management"],
              ["reports","Reports","Hospital reports"],
            ].map(([id,title,description])=>(
              <div
                key={id}
                id={id}
                className="scroll-mt-24 cursor-pointer rounded-xl border border-slate-100 bg-white p-6 shadow-sm"
                onClick={() => {
                  if (id === "patients") {
                    router.push("/admin/patients");
                  } else if (id === "managers") {
                    router.push("/manager/sessions");
                  }
                }}
              >
                <h3 className="text-base font-bold text-[#102A56]">{title}</h3>
                <p className="mt-2 text-sm text-slate-500">{description}</p>
                <p className="mt-4 text-xs font-semibold text-blue-600">
                  {title === "Patients"
                    ? "Patient API connected"
                    : "Management API connection pending"}
                </p>
              </div>
            ))}
          </section>

          <section id="settings" className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-[#102A56]">System Settings</h3>
            <p className="mt-2 text-sm text-slate-500">Hospital administration settings</p>
          </section>

          <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
            © 2026 MediChannel · Lanka Care Hospital
          </footer>
        </div>
      </main>
    </div>
  );
}