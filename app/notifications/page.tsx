"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type ApiNotification = {
  notificationId: number;
  sessionId: number | null;
  appointmentId: number | null;
  notificationType: string;
  message: string;
  read: boolean;
  readAt: string | null;
  createdAt: string;
};

type Notification = {
  id: number;
  title: string;
  description: string;
  time: string;
  category: "Queue" | "Consultation" | "Appointment" | "System";
  read: boolean;
  icon: string;
  color: string;
};

function getCategory(type: string): Notification["category"] {
  const value = type.toUpperCase();

  if (value.includes("QUEUE") || value.includes("DELAY")) return "Queue";
  if (value.includes("CONSULT")) return "Consultation";
  if (value.includes("APPOINT") || value.includes("BOOK") || value.includes("CANCEL")) {
    return "Appointment";
  }

  return "System";
}

function getIcon(category: Notification["category"]) {
  switch (category) {
    case "Queue":
      return { icon: "🔔", color: "bg-blue-100" };
    case "Consultation":
      return { icon: "👩‍⚕️", color: "bg-green-100" };
    case "Appointment":
      return { icon: "📅", color: "bg-purple-100" };
    default:
      return { icon: "🏥", color: "bg-slate-100" };
  }
}

function formatTime(date: string) {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return date;

  return value.toLocaleString("en-LK", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function mapNotification(item: ApiNotification): Notification {
  const category = getCategory(item.notificationType);
  const visual = getIcon(category);

  return {
    id: item.notificationId,
    title: item.notificationType
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (letter) => letter.toUpperCase()),
    description: item.message,
    time: formatTime(item.createdAt),
    category,
    read: item.read,
    icon: visual.icon,
    color: visual.color,
  };
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activeFilter, setActiveFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiRequest<
        ApiNotification[] | { content: ApiNotification[] }
      >("/api/customer/notifications?page=0&size=100");

      const records = Array.isArray(response)
        ? response
        : response.content;

      setNotifications(records.map(mapNotification));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = notifications.filter((item) => !item.read).length;

  const filteredNotifications =
    activeFilter === "All"
      ? notifications
      : activeFilter === "Unread"
        ? notifications.filter((item) => !item.read)
        : notifications.filter((item) => item.category === activeFilter);

  async function markAsRead(id: number) {
    setUpdating(true);
    setError("");

    try {
      await apiRequest(
        `/api/customer/notifications/${id}/read`,
        { method: "PATCH" }
      );

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, read: true } : item
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to mark as read.");
    } finally {
      setUpdating(false);
    }
  }

  async function markAllAsRead() {
    if (unreadCount === 0) return;

    setUpdating(true);
    setError("");

    try {
      await apiRequest(
        "/api/customer/notifications/read-all",
        { method: "PATCH" }
      );

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, read: true }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update notifications.");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3">
          <Link href="/" className="flex items-center gap-2">
            <svg viewBox="0 0 100 100" className="h-11 w-11" fill="none">
              <path
                d="M50 87 C40 78 9 55 9 33 C9 15 31 7 50 29 C69 7 91 15 91 33 C91 55 60 78 50 87Z"
                stroke="#102A56"
                strokeWidth="6"
                strokeLinecap="round"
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

            <div>
              <h1 className="text-xl font-extrabold text-[#102A56]">
                MediChannel
              </h1>
              <p className="text-xs text-slate-500">Lanka Care Hospital</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
            <Link href="/" className="hover:text-blue-700">Home</Link>
            <Link href="/dashboard" className="hover:text-blue-700">Dashboard</Link>
            <Link href="/doctors" className="hover:text-blue-700">Find Doctors</Link>
            <Link href="/appointments" className="hover:text-blue-700">My Appointments</Link>
            <Link href="/notifications" className="text-blue-700">Notifications</Link>
          </nav>

          <Link
            href="/dashboard"
            className="rounded-lg bg-[#102A56] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Dashboard
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-10">
        <div className="mb-8">
          <p className="mb-2 text-sm font-bold uppercase tracking-widest text-blue-600">
            Patient Portal
          </p>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-3xl font-extrabold text-[#102A56] md:text-4xl">
                Notifications
              </h2>
              <p className="mt-2 text-slate-500">
                Stay updated with your appointments and queue activities.
              </p>
            </div>

            <div className="rounded-xl bg-[#102A56] px-5 py-3 text-white">
              <p className="text-xs text-blue-200">Unread Notifications</p>
              <p className="text-2xl font-extrabold">{unreadCount}</p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mb-7 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Notifications</p>
            <p className="mt-2 text-3xl font-extrabold text-[#102A56]">
              {notifications.length}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Unread</p>
            <p className="mt-2 text-3xl font-extrabold text-amber-600">
              {unreadCount}
            </p>
          </div>

          <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Read</p>
            <p className="mt-2 text-3xl font-extrabold text-green-600">
              {notifications.length - unreadCount}
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-xl font-bold text-[#102A56]">
                All Notifications
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Your latest hospital updates.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={loadNotifications}
                disabled={loading}
                className="w-fit rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Refresh
              </button>

              <button
                onClick={markAllAsRead}
                disabled={unreadCount === 0 || updating}
                className="w-fit rounded-lg border border-blue-600 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Mark All as Read
              </button>
            </div>
          </div>

          <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-100 pb-4">
            {["All", "Unread", "Queue", "Consultation", "Appointment", "System"].map(
              (filter) => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                    activeFilter === filter
                      ? "bg-[#102A56] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                  }`}
                >
                  {filter}
                </button>
              )
            )}
          </div>

          <div className="space-y-4">
            {loading ? (
              <div className="py-12 text-center text-slate-500">
                Loading notifications...
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center">
                <div className="text-4xl">🔔</div>
                <p className="mt-3 font-bold text-slate-600">
                  No notifications found
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  New hospital updates will appear here.
                </p>
              </div>
            ) : (
              filteredNotifications.map((notification) => (
                <article
                  key={notification.id}
                  className={`rounded-xl border p-4 transition hover:shadow-sm sm:p-5 ${
                    notification.read
                      ? "border-slate-200 bg-white"
                      : "border-blue-200 bg-blue-50/50"
                  }`}
                >
                  <div className="flex gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${notification.color}`}
                    >
                      {notification.icon}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-bold text-[#102A56]">
                          {notification.title}
                        </h4>

                        {!notification.read && (
                          <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-bold text-blue-700">
                            New
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {notification.description}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span>{notification.time}</span>
                          <span className="rounded-full bg-slate-100 px-2 py-1 font-semibold text-slate-600">
                            {notification.category}
                          </span>
                        </div>

                        {!notification.read && (
                          <button
                            onClick={() => markAsRead(notification.id)}
                            disabled={updating}
                            className="text-xs font-bold text-blue-700 hover:underline disabled:opacity-50"
                          >
                            Mark as Read
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <Link
            href="/appointments"
            className="rounded-lg border border-blue-600 px-5 py-3 text-sm font-bold text-blue-700 hover:bg-blue-50"
          >
            My Appointments
          </Link>

          <Link
            href="/queue"
            className="rounded-lg bg-[#102A56] px-5 py-3 text-sm font-bold text-white hover:bg-blue-800"
          >
            View Live Queue
          </Link>
        </div>
      </div>

      <footer className="mt-10 bg-[#061C48] px-5 py-6 text-center text-sm text-blue-100">
        © 2026 MediChannel - Lanka Care Hospital. All rights reserved.
      </footer>
    </main>
  );
}
