"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type Notification = {
  notificationId: number;
  title: string;
  message: string;
  type?: string;
  read?: boolean;
  isRead?: boolean;
  createdAt: string;
};

export default function PatientNotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [notificationData, countData] = await Promise.all([
        apiRequest<Notification[]>("/api/customer/notifications"),
        apiRequest<{ unreadCount?: number; count?: number }>(
          "/api/customer/notifications/unread-count"
        ),
      ]);

      setNotifications(
        Array.isArray(notificationData) ? notificationData : []
      );

      setUnreadCount(
        countData?.unreadCount ?? countData?.count ?? 0
      );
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

  async function markAsRead(id: number) {
    try {
      await apiRequest(
        `/api/customer/notifications/${id}/read`,
        { method: "PATCH" }
      );

      await loadNotifications();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update notification."
      );
    }
  }

  async function markAllAsRead() {
    try {
      await apiRequest(
        "/api/customer/notifications/read-all",
        { method: "PATCH" }
      );

      await loadNotifications();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update notifications."
      );
    }
  }

  function isNotificationRead(item: Notification) {
    return item.isRead ?? item.read ?? false;
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-LK", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <main className="min-h-screen bg-[#f3f6fc]">
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-8">

        <Link
          href="/patient/dashboard"
          className="text-sm font-semibold text-[#173765] hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#6680a5]">
              Patient Portal
            </p>
            <h1 className="mt-2 text-3xl font-bold text-[#102a56]">
              Notifications
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Stay updated about your appointments and consultations.
            </p>
          </div>

          <div className="rounded-2xl bg-white px-6 py-4 shadow-sm">
            <p className="text-sm text-gray-500">Unread Notifications</p>
            <p className="mt-1 text-3xl font-bold text-[#102a56]">
              {unreadCount}
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-7">

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-[#102a56]">
                Recent Notifications
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Your latest updates and reminders
              </p>
            </div>

            <button
              onClick={markAllAsRead}
              disabled={unreadCount === 0 || loading}
              className="rounded-xl bg-[#102a56] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1c4078] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Mark All as Read
            </button>
          </div>

          {error && (
            <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-16 text-center text-gray-500">
              Loading notifications...
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#edf2fa] text-3xl">
                🔔
              </div>
              <h3 className="mt-5 text-lg font-bold text-[#102a56]">
                No Notifications Yet
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                You will see your appointment updates and reminders here.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {notifications.map((item) => {
                const read = isNotificationRead(item);

                return (
                  <div
                    key={item.notificationId}
                    className={`rounded-xl border p-5 transition ${
                      read
                        ? "border-gray-100 bg-white"
                        : "border-blue-100 bg-[#f2f6fd]"
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row">
                      <div className="flex gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e4ebf7] text-xl">
                          🔔
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-[#102a56]">
                              {item.title}
                            </h3>

                            {!read && (
                              <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                New
                              </span>
                            )}
                          </div>

                          <p className="mt-2 text-sm leading-6 text-gray-600">
                            {item.message}
                          </p>

                          <p className="mt-3 text-xs text-gray-400">
                            {formatDate(item.createdAt)}
                          </p>
                        </div>
                      </div>

                      {!read && (
                        <button
                          onClick={() => markAsRead(item.notificationId)}
                          className="h-fit whitespace-nowrap rounded-lg border border-[#102a56] px-4 py-2 text-xs font-semibold text-[#102a56] hover:bg-[#102a56] hover:text-white"
                        >
                          Mark as Read
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}