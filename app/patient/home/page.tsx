"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const specialities = [
  ["❤️", "Cardiology"],
  ["🧠", "Neurology"],
  ["👶", "Paediatrics"],
  ["🩺", "Dermatology"],
  ["🦴", "Orthopaedics"],
  ["🦷", "Dentistry"],
  ["🫁", "Pulmonology"],
  ["👁️", "Ophthalmology"],
  ["👂", "ENT"],
  ["💬", "Psychiatry"],
  ["➕", "General Medicine"],
  ["🌸", "Gynaecology"],
  ["🩻", "Urology"],
  ["🧬", "Gastroenterology"],
  ["🔬", "Oncology"],
];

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
          d="M50 89C42 81 9 57 9 32C9 15 21 6 36 6C43 6 48 10 50 17C53 10 59 6 66 6C81 6 91 16 91 32C91 57 59 81 50 89Z"
          fill="#102A56"
        />

        <path
          d="M50 23V43M40 33H60"
          stroke="white"
          strokeWidth="7"
          strokeLinecap="round"
        />

        <path
          d="M17 54H35L43 42L51 70L61 48L68 54H84"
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
        <h1 className="text-2xl font-extrabold tracking-tight text-blue-950">
          Medi<span className="text-blue-600">Channel</span>
        </h1>
        <p className="text-[10px] font-semibold tracking-[2px] text-slate-500">
          LANKA CARE HOSPITAL
        </p>
      </div>
    </div>
  );
}

export default function home() {
  const router = useRouter();

  const [doctor, setDoctor] = useState("");
  const [speciality, setSpeciality] = useState("");
  const [session, setSession] = useState("");

  function searchDoctors(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const params = new URLSearchParams();

    if (doctor.trim()) params.set("doctor", doctor.trim());
    if (speciality) params.set("speciality", speciality);
    if (session) params.set("session", session);

    const query = params.toString();

    router.push(
      `/patient/find-doctor${query ? `?${query}` : ""}`
    );
  }

  const services = [
    {
      icon: "📅",
      title: "Easy Appointment Booking",
      description:
        "Book your doctor appointment online in just a few simple steps.",
    },
    {
      icon: "👨‍⚕️",
      title: "Experienced Doctors",
      description:
        "Find trusted doctors across a wide range of medical specialities.",
    },
    {
      icon: "⏱️",
      title: "Live Queue Updates",
      description:
        "Follow your queue position and estimated waiting time in real time.",
    },
  ];

  const benefits = [
    {
      icon: "🔒",
      title: "Secure Patient Information",
      description:
        "Your personal information is handled with care and security.",
    },
    {
      icon: "⚡",
      title: "Quick Online Booking",
      description: "Save time by booking appointments online.",
    },
    {
      icon: "📱",
      title: "Easy Access Anywhere",
      description:
        "Access your appointments from your phone or computer.",
    },
    {
      icon: "💙",
      title: "Patient-Focused Care",
      description:
        "A convenient experience designed around your healthcare needs.",
    },
  ];

  const testimonials = [
    {
      quote:
        "Booking my appointment was simple and convenient. I could find the doctor I needed without calling the hospital.",
      category: "Easy Booking",
    },
    {
      quote:
        "The live queue updates help me understand my waiting time. It makes visiting the hospital easier.",
      category: "Live Queue",
    },
    {
      quote:
        "The website is easy to use and finding a specialist is very convenient.",
      category: "Find Doctors",
    },
  ];

  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-800">

      {/* NAVBAR */}
      <nav className="sticky top-0 z-50 border-b border-blue-100 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">

          <Link href="/" aria-label="MediChannel home">
            <MedicalLogo />
          </Link>

          <div className="hidden items-center gap-7 text-sm font-bold text-slate-600 md:flex">
            <a href="#home" className="text-blue-700 hover:text-blue-600">
              home
            </a>
            <a href="#services" className="hover:text-blue-600">
              Services
            </a>
            <a href="#specialities" className="hover:text-blue-600">
              Specialities
            </a>
            <a href="#why-us" className="hover:text-blue-600">
              Why Us
            </a>
            <a href="#about" className="hover:text-blue-600">
              About
            </a>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/patient/login"
              className="rounded-xl px-3 py-2 text-sm font-bold text-blue-900 hover:bg-blue-50"
            >
              Login
            </Link>

            <Link
              href="/patient/registration"
              className="rounded-xl bg-blue-900 px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-blue-800"
            >
              Register
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section
        id="home"
        className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-sky-100"
      >
        <div className="absolute -right-32 top-0 h-96 w-96 rounded-full bg-sky-200/50 blur-3xl" />
        <div className="absolute -left-32 bottom-0 h-80 w-80 rounded-full bg-blue-200/40 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2 md:py-24">

          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-sm font-bold text-blue-800 shadow-sm">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
              Your Health, Our Priority
            </span>

            <h2 className="mt-7 text-4xl font-extrabold leading-tight tracking-tight text-blue-950 md:text-6xl">
              Better Healthcare.
              <span className="mt-2 block text-blue-600">
                Easier Appointments.
              </span>
            </h2>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 md:text-lg">
              Find trusted doctors, book your appointments online and follow
              your queue in real time with MediChannel.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/patient/registration"
                className="rounded-xl bg-blue-700 px-7 py-4 font-bold text-white shadow-lg transition hover:-translate-y-1 hover:bg-blue-800"
              >
                Get Started →
              </Link>

              <a
                href="#services"
                className="rounded-xl border border-blue-200 bg-white px-7 py-4 font-bold text-blue-900 transition hover:bg-blue-50"
              >
                Explore Services
              </a>
            </div>

            <div className="mt-12 grid max-w-lg grid-cols-3 gap-3 border-t border-blue-200 pt-7">
              <div>
                <h3 className="text-3xl font-extrabold text-blue-950">40+</h3>
                <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
                  Visiting Doctors
                </p>
              </div>

              <div className="border-l border-blue-200 pl-4">
                <h3 className="text-3xl font-extrabold text-blue-950">15</h3>
                <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
                  Specialities
                </p>
              </div>

              <div className="border-l border-blue-200 pl-4">
                <h3 className="text-3xl font-extrabold text-blue-950">120+</h3>
                <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
                  Weekly Sessions
                </p>
              </div>
            </div>
          </div>

          {/* DOCTOR IMAGE */}
          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute inset-5 rounded-[3rem] bg-gradient-to-br from-blue-300 to-cyan-200 blur-2xl opacity-60" />

            <div className="relative overflow-hidden rounded-[2.5rem] border-8 border-white shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=1000&q=85"
                alt="Professional doctor"
                className="h-[420px] w-full object-cover object-center"
              />

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-blue-950/90 to-transparent p-7 pt-24">
                <p className="text-sm font-semibold text-blue-200">
                  Lanka Care Hospital
                </p>
                <h3 className="mt-1 text-2xl font-extrabold text-white">
                  Care you can trust.
                </h3>
                <p className="mt-2 text-sm text-blue-100">
                  Your health journey starts here.
                </p>
              </div>
            </div>

            <div className="absolute -left-5 top-10 rounded-2xl bg-white p-4 shadow-xl">
              <p className="text-sm font-extrabold text-blue-950">
                ✓ Trusted Care
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Professional Doctors
              </p>
            </div>

            <div className="absolute -bottom-5 -right-3 rounded-2xl bg-white p-4 shadow-xl">
              <p className="text-sm font-extrabold text-blue-950">
                ❤️ Your health matters
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Book with confidence
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK SEARCH */}
      <section
        id="search"
        className="relative z-10 mx-auto -mt-5 max-w-6xl px-5"
      >
        <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xl shadow-blue-950/10 md:p-9">

          <div className="mb-6">
            <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
              Quick Search
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-blue-950">
              Find the right doctor for you
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Search doctors by name, speciality or session type.
            </p>
          </div>

          <form
            onSubmit={searchDoctors}
            className="grid gap-4 md:grid-cols-4"
          >
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                Doctor Name
              </label>
              <input
                value={doctor}
                onChange={(e) => setDoctor(e.target.value)}
                placeholder="Enter doctor name"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                Speciality
              </label>
              <select
                value={speciality}
                onChange={(e) => setSpeciality(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 outline-none focus:border-blue-500"
              >
                <option value="">Select speciality</option>
                {specialities.map(([emoji, name]) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                Session Type
              </label>
              <select
                value={session}
                onChange={(e) => setSession(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 outline-none focus:border-blue-500"
              >
                <option value="">Select session</option>
                <option value="PHYSICAL">Physical</option>
                <option value="ONLINE">Online</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full rounded-xl bg-blue-900 px-5 py-4 font-bold text-white shadow-lg transition hover:bg-blue-800"
              >
                Search Doctors →
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* SERVICES */}
      <section id="services" className="mx-auto max-w-7xl px-6 py-24">
        <div className="text-center">
          <span className="text-sm font-extrabold uppercase tracking-widest text-blue-600">
            Our Services
          </span>
          <h2 className="mt-3 text-3xl font-extrabold text-blue-950 md:text-4xl">
            Healthcare made easier
          </h2>
          <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-500">
            A simple and convenient way to manage your hospital appointments.
          </p>
        </div>

        <div className="mt-14 grid gap-7 md:grid-cols-3">
          {services.map((service, index) => (
            <div
              key={service.title}
              className="group rounded-3xl border border-blue-100 bg-white p-8 shadow-sm transition duration-300 hover:-translate-y-2 hover:shadow-xl"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold tracking-widest text-blue-600">
                  0{index + 1}
                </span>
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-3xl">
                  {service.icon}
                </span>
              </div>
              <h3 className="mt-7 text-xl font-extrabold text-blue-950">
                {service.title}
              </h3>
              <p className="mt-3 leading-7 text-slate-500">
                {service.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SPECIALITIES */}
      <section
        id="specialities"
        className="bg-gradient-to-b from-blue-50 to-white py-24"
      >
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center">
            <span className="text-sm font-extrabold uppercase tracking-widest text-blue-600">
              Find a Specialist
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-blue-950 md:text-4xl">
              Medical Specialities
            </h2>
            <p className="mt-4 text-slate-500">
              Explore our medical departments.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
            {specialities.map(([emoji, name]) => (
              <Link
                key={name}
                href={`/patient/find-doctor?speciality=${encodeURIComponent(name)}`}
                className="group rounded-2xl border border-blue-100 bg-white p-6 text-center shadow-sm transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg"
              >
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-3xl group-hover:bg-blue-100">
                  {emoji}
                </span>
                <h3 className="mt-4 text-sm font-bold text-slate-700 group-hover:text-blue-700">
                  {name}
                </h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section id="why-us" className="px-6 py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-14 md:grid-cols-2">

          <div>
            <span className="text-sm font-extrabold uppercase tracking-widest text-blue-600">
              Why MediChannel?
            </span>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight text-blue-950 md:text-4xl">
              Your healthcare, made simple and convenient.
            </h2>
            <p className="mt-5 leading-8 text-slate-500">
              MediChannel brings essential hospital appointment services
              together in one convenient platform. Spend less time managing
              appointments and more time focusing on your health.
            </p>

            <Link
              href="/patient/registration"
              className="mt-8 inline-block rounded-xl bg-blue-900 px-7 py-4 font-bold text-white transition hover:bg-blue-800"
            >
              Join MediChannel →
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {benefits.map((benefit) => (
              <div
                key={benefit.title}
                className="rounded-2xl border border-blue-100 bg-blue-50/60 p-6 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <span className="text-3xl">{benefit.icon}</span>
                <h3 className="mt-4 font-extrabold text-blue-950">
                  {benefit.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {benefit.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PATIENT EXPERIENCE */}
      <section className="bg-blue-50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center">
            <span className="text-sm font-extrabold uppercase tracking-widest text-blue-600">
              Patient Experience
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-blue-950 md:text-4xl">
              Healthcare with convenience
            </h2>
            <p className="mt-4 text-slate-500">
              Designed to make your appointment experience easier.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {testimonials.map((item) => (
              <div
                key={item.category}
                className="rounded-3xl border border-blue-100 bg-white p-8 shadow-sm"
              >
                <div className="text-2xl tracking-widest text-amber-400">
                  ★★★★★
                </div>
                <p className="mt-5 leading-7 text-slate-600">
                  “{item.quote}”
                </p>
                <div className="mt-7 flex items-center gap-3 border-t border-slate-100 pt-5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-xl">
                    👤
                  </div>
                  <div>
                    <p className="font-bold text-blue-950">Patient</p>
                    <p className="text-xs text-slate-500">{item.category}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-5 text-center text-xs text-slate-400">
            Illustrative sample testimonials for design preview.
          </p>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section id="about" className="px-6 py-24">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-r from-blue-950 via-blue-800 to-blue-600 px-8 py-16 text-center shadow-xl md:px-16">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 text-4xl">
            💙
          </div>

          <span className="mt-6 block text-sm font-bold uppercase tracking-widest text-blue-200">
            Start Your Healthcare Journey
          </span>

          <h2 className="mt-5 text-3xl font-extrabold text-white md:text-4xl">
            Ready to book your appointment?
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-7 text-blue-100">
            Take the first step towards better healthcare. Find your doctor
            and book your appointment today.
          </p>

          <Link
            href="/patient/registration"
            className="mt-9 inline-block rounded-xl bg-white px-8 py-4 font-bold text-blue-950 transition hover:-translate-y-1 hover:bg-blue-50"
          >
            Get Started →
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-blue-950 px-6 py-12 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-3">

          <div>
            <MedicalLogo />
            <p className="mt-5 max-w-xs text-sm leading-7 text-blue-200">
              Making healthcare appointments easier and more convenient for
              everyone.
            </p>
          </div>

          <div>
            <h3 className="font-extrabold">Quick Links</h3>
            <div className="mt-4 grid gap-3 text-sm text-blue-200">
              <a href="#home" className="hover:text-white">home</a>
              <a href="#services" className="hover:text-white">Services</a>
              <a href="#specialities" className="hover:text-white">Specialities</a>
              <Link href="/patient/login" className="hover:text-white">
                Login
              </Link>
              <Link href="/patient/registration" className="hover:text-white">
                Register
              </Link>
            </div>
          </div>

          <div>
            <h3 className="font-extrabold">Contact Us</h3>
            <div className="mt-4 grid gap-3 text-sm text-blue-200">
              <p>📍 Lanka Care Hospital, Colombo</p>
              <p>✉️ support@medichannel.com</p>
              <p>💙 Better Healthcare. Easier Appointments.</p>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-white/15 pt-6 text-center text-xs text-blue-300">
          © 2026 MediChannel. All rights reserved.
        </div>
      </footer>
    </main>
  );
}