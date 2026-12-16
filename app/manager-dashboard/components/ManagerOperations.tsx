"use client";

import { useEffect, useState } from "react";
import { protectedRequest } from "@/lib/api-client";

type Tab = "Rooms" | "Specialisations" | "Notices" | "Feedback" | "Walk-in";

type Row = {
  roomId?: number;
  specialisationId?: number;
  noticeId?: number;
  feedbackId?: number;
  roomNumber?: string;
  name?: string;
  title?: string;
  description?: string | null;
  content?: string;
  active?: boolean;
  status?: string;
  moderationStatus?: string;
  rating?: number;
  comment?: string | null;
  appointmentId?: number;
};

type Page<T> = {
  content: T[];
  totalPages: number;
};

type Session = {
  sessionId: number;
  doctorId: number;
  startsAt: string;
  sessionType: string;
  maxPatients: number;
  lastIssuedNumber: number;
};

const btn = "rounded-lg bg-[#102A56] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40";
const field = "w-full rounded-lg border border-slate-300 p-2 text-sm";

const paths = {
  Rooms: "rooms",
  Specialisations: "specialisations",
  Notices: "notices",
  Feedback: "feedback",
  "Walk-in": "sessions",
};

export default function ManagerOperations({
  tab,
  onChanged,
}: {
  tab: Tab;
  onChanged: () => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [expiry, setExpiry] = useState("");
  const [patient, setPatient] = useState("");
  const [session, setSession] = useState("");

  const path = `manager/${paths[tab]}`;

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        if (tab === "Walk-in") {
          const all: Session[] = [];

          for (let p = 0; ; p++) {
            const result = await protectedRequest<Page<Session>>(
              `${path}?status=OPEN&page=${p}&size=20`,
              { signal: controller.signal }
            );

            all.push(...result.content);

            if (p + 1 >= result.totalPages) break;
          }

          if (!controller.signal.aborted) {
            setSessions(all.filter(s =>
              s.sessionType === "PHYSICAL" &&
              s.lastIssuedNumber < s.maxPatients
            ));
          }
        } else {
          const result = await protectedRequest<Page<Row>>(
            `${path}?page=${page}&size=20`,
            { signal: controller.signal }
          );

          if (!controller.signal.aborted) {
            setRows(result.content);
            setPages(result.totalPages);
          }
        }
      } catch (e) {
        if (!controller.signal.aborted) {
          setError(e instanceof Error ? e.message : "Loading failed");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [tab, path, page, version]);

  function reload() {
    setLoading(true);
    setError("");
    setVersion(v => v + 1);
  }

  function clear() {
    setEditing(null);
    setName("");
    setDescription("");
  }

  async function mutate(
    url: string,
    method: "POST" | "PUT" | "PATCH",
    body: object
  ) {
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await protectedRequest(url, { method, body });

      setSuccess("Operation completed successfully.");
      clear();
      reload();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  const id = (r: Row) =>
    r.roomId ?? r.specialisationId ?? r.noticeId ?? r.feedbackId ?? 0;

  const title = (r: Row) =>
    r.roomNumber ?? r.name ?? r.title ?? `Feedback #${r.feedbackId}`;

  const editable =
    tab === "Rooms" ||
    tab === "Specialisations" ||
    tab === "Notices";

  return (
    <section className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">

      <h2 className="text-xl font-bold text-[#102A56]">
        {tab}
      </h2>

      <button className={btn} disabled={busy || loading} onClick={reload}>
        Refresh
      </button>

      {error && <p role="alert" className="text-red-700">{error}</p>}

      {success && <p role="status" className="text-green-700">{success}</p>}

      {editable && (
        <form
          className="space-y-3 rounded-xl border p-4"
          onSubmit={e => {
            e.preventDefault();

            const body = tab === "Rooms"
              ? { roomNumber: name.trim(), description: description.trim() || null }
              : tab === "Specialisations"
              ? { name: name.trim(), description: description.trim() || null }
              : { title: name.trim(), content: description.trim() };

            void mutate(
              editing ? `${path}/${editing}` : path,
              editing ? "PUT" : "POST",
              body
            );
          }}
        >
          <h3 className="font-bold">
            {editing ? `Edit #${editing}` : "Create new"}
          </h3>

          <label className="block">
            {tab === "Rooms" ? "Room number" : tab === "Notices" ? "Title" : "Name"}

            <input
              className={field}
              required
              maxLength={tab === "Rooms" ? 30 : tab === "Notices" ? 200 : 100}
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </label>

          <label className="block">
            {tab === "Notices" ? "Content" : "Description"}

            <textarea
              className={field}
              required={tab === "Notices"}
              maxLength={tab === "Notices" ? 10000 : 2000}
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </label>

          <button
            className={btn}
            disabled={busy || !name.trim() || (tab === "Notices" && !description.trim())}
          >
            Save
          </button>

          <button
            type="button"
            className={`${btn} ml-2`}
            disabled={busy}
            onClick={clear}
          >
            Clear
          </button>
        </form>
      )}

      {tab === "Notices" && (
        <label className="block">
          Optional publication expiry (Sri Lanka time)

          <input
            type="datetime-local"
            className={field}
            value={expiry}
            onChange={e => setExpiry(e.target.value)}
          />
        </label>
      )}

      {tab === "Walk-in" ? (
        <form
          className="space-y-3"
          onSubmit={e => {
            e.preventDefault();

            if (window.confirm(`Book patient #${patient} for session #${session}?`)) {
              void mutate("manager/reception/walk-in", "POST", {
                patientId: Number(patient),
                sessionId: Number(session),
              });
            }
          }}
        >
          <label className="block">
            Existing Patient ID (not User ID)

            <input
              className={field}
              type="number"
              min="1"
              step="1"
              required
              value={patient}
              onChange={e => setPatient(e.target.value)}
            />
          </label>

          <label className="block">
            Open physical session

            <select
              className={field}
              required
              value={session}
              onChange={e => setSession(e.target.value)}
            >
              <option value="">Select session</option>

              {sessions.map(s => (
                <option key={s.sessionId} value={s.sessionId}>
                  #{s.sessionId} - Doctor #{s.doctorId} - {
                    new Date(s.startsAt).toLocaleString("en-GB", {
                      timeZone: "Asia/Colombo"
                    })
                  }
                </option>
              ))}
            </select>
          </label>

          {!loading && !sessions.length && (
            <p>No open physical sessions.</p>
          )}

          <p className="text-sm text-slate-600">
            Payment and check-in must be completed separately.
          </p>

          <button
            className={btn}
            disabled={
              busy || loading || !patient ||
              !sessions.some(s => String(s.sessionId) === session)
            }
          >
            Book appointment
          </button>
        </form>
      ) : (
        <>
          {loading ? <p>Loading...</p> : rows.length === 0 ? (
            <p>No records.</p>
          ) : rows.map(r => (
            <article key={id(r)} className="space-y-2 rounded-xl border p-4">

              <h3 className="font-bold">
                {title(r)} - #{id(r)}
              </h3>

              <p>{r.description ?? r.content ?? r.comment ?? ""}</p>

              <p className="text-sm">
                {r.active !== undefined
                  ? r.active ? "Active" : "Inactive"
                  : r.status ?? r.moderationStatus}

                {r.rating !== undefined
                  ? ` - Rating ${r.rating}/5 - Appointment #${r.appointmentId}`
                  : ""}
              </p>

              <div className="flex flex-wrap gap-2">

                {editable && r.status !== "ARCHIVED" && (
                  <button
                    className={btn}
                    disabled={busy}
                    onClick={() => {
                      setEditing(id(r));
                      setName(title(r));
                      setDescription(r.description ?? r.content ?? "");
                    }}
                  >
                    Edit
                  </button>
                )}

                {r.active !== undefined && (
                  <button
                    className={btn}
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(`Change status of ${title(r)}?`)) {
                        void mutate(`${path}/${id(r)}/status`, "PATCH", {
                          active: !r.active
                        });
                      }
                    }}
                  >
                    {r.active ? "Deactivate" : "Activate"}
                  </button>
                )}

                {r.status === "DRAFT" && (
                  <button
                    className={btn}
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm("Publish notice?")) {
                        void mutate(`${path}/${id(r)}/publish`, "PATCH", {
                          expiresAt: expiry ? `${expiry}:00+05:30` : null
                        });
                      }
                    }}
                  >
                    Publish
                  </button>
                )}

                {tab === "Notices" && r.status !== "ARCHIVED" && (
                  <button
                    className={btn}
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm("Archive notice?")) {
                        void mutate(`${path}/${id(r)}/archive`, "PATCH", {});
                      }
                    }}
                  >
                    Archive
                  </button>
                )}

                {tab === "Feedback" &&
                  r.moderationStatus !== "DELETED" &&
                  ["APPROVED", "HIDDEN", "DELETED"]
                    .filter(s => s !== r.moderationStatus)
                    .map(s => (
                      <button
                        key={s}
                        className={btn}
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm(`Set feedback to ${s}?`)) {
                            void mutate(`${path}/${id(r)}/moderation`, "PATCH", {
                              moderationStatus: s
                            });
                          }
                        }}
                      >
                        {s === "APPROVED" ? "Approve" : s === "HIDDEN" ? "Hide" : "Delete"}
                      </button>
                    ))
                }
              </div>
            </article>
          ))}

          <div className="flex gap-2">
            <button
              className={btn}
              disabled={busy || loading || page === 0}
              onClick={() => {
                setLoading(true);
                setPage(p => p - 1);
              }}
            >
              Previous
            </button>

            <button
              className={btn}
              disabled={busy || loading || page + 1 >= pages}
              onClick={() => {
                setLoading(true);
                setPage(p => p + 1);
              }}
            >
              Next
            </button>
          </div>
        </>
      )}
    </section>
  );
}
