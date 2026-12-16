"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import MediChannelLogo from "./components/MediChannelLogo";
import type { Profile, Session, Patient, Snapshot, RecordData } from "./types";
import { date, message } from "./utils";
import {
  loadSessions,
  loadSnapshot,
  getDoctorProfile,
  runDoctorAction,
  getPatientDetail,
  getConsultationRecord,
  saveConsultationRecord,
} from "./services/doctor-service";



const panel = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";
const btn = "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#102A56] hover:bg-blue-50 disabled:opacity-40";
const input = "w-full rounded-lg border border-slate-300 p-3 text-slate-800";


export default function DoctorDashboard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [record, setRecord] = useState<RecordData | null>(null);
  const [patientDetail, setPatientDetail] = useState<Patient | null>(null);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function init() {
      try {
        const [p, list] = await Promise.all([getDoctorProfile(controller.signal), loadSessions(controller.signal)]);
        if (controller.signal.aborted) return;
        setProfile(p); setSessions(list);
        setSelected(list.find(s => s.status === "IN_PROGRESS")?.sessionId ?? list.find(s => s.status === "OPEN")?.sessionId ?? list.at(-1)?.sessionId ?? null);
      } catch (e) { if (!controller.signal.aborted) setError(message(e)); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }
    void init(); return () => controller.abort();
  }, [refresh]);
  useEffect(() => {
    if (selected === null) return;
    const controller = new AbortController();
    loadSnapshot(selected, controller.signal).then(s => { if (!controller.signal.aborted) setSnapshot(s); }).catch(e => { if (!controller.signal.aborted) setError(message(e)); });
    return () => controller.abort();
  }, [selected, refresh]);
  const data = snapshot?.session.sessionId === selected ? snapshot : null;
  const session = data?.session;
  const queue = data?.queue;
  const patients = data?.patients ?? [];
  const current = patients.find(p => p.status === "IN_CONSULTATION");
  const active = queue?.sessionStatus === "IN_PROGRESS";
  const eligible = patients.some(p => p.status === (session?.sessionType === "PHYSICAL" ? "ARRIVED" : "BOOKED"));
  const unresolved = patients.some(p => ["BOOKED", "ARRIVED", "IN_CONSULTATION"].includes(p.status));
  async function reload(id: number) {
    const [next, list] = await Promise.all([loadSnapshot(id), loadSessions()]);
    setSnapshot(next); setSessions(list);
  }
  async function action(path: string, confirmation: string, closeRecord = false) {
    if (busy || selected === null || !window.confirm(confirmation)) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      const result = await runDoctorAction(path);
      setSuccess(result.message);
      if (closeRecord) { setRecord(null); setPatientDetail(null); setDirty(false); }
      try { await reload(selected); } catch (e) { setSnapshot(null); setError(`Action succeeded, but refresh failed: ${message(e)}. Refresh before continuing.`); }
    } catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  }
  async function openRecord(p: Patient) {
    if (busy || (dirty && !window.confirm("Discard unsaved consultation changes?"))) return;
    setBusy(true); setError(""); setRecord(null); setPatientDetail(null); setDirty(false);
    try {
      const detail = await getPatientDetail(p.appointmentId);
      const result = await getConsultationRecord(p.appointmentId);
      setPatientDetail(detail); setRecord(result);
    } catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  }
  async function saveRecord() {
    if (!record?.editable || busy) return;
    if (!record.diagnosis?.trim()) { setError("Diagnosis is required."); return; }
    setBusy(true); setError(""); setSuccess("");
    try {
      const saved = await saveConsultationRecord(record);
      setRecord(saved); setDirty(false); setSuccess("Consultation record saved successfully.");
    } catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  }
  async function logout() {
    if (busy || (dirty && !window.confirm("Discard unsaved changes and log out?"))) return;
    setBusy(true); setError("");
    try { const res = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: "{}" }); if (!res.ok) throw new Error("Logout failed"); window.location.replace("/login"); }
    catch (e) { setError(message(e)); setBusy(false); }
  }
  return <main className="min-h-screen bg-slate-50">
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
      <Link href="/" className="flex items-center gap-2"><MediChannelLogo/><div><h1 className="text-xl font-extrabold text-[#102A56]">MediChannel</h1><p className="text-xs text-slate-500">Lanka Care Hospital</p></div></Link>
      <div className="flex items-center gap-3"><span className="hidden text-sm font-semibold sm:block">{profile?.fullName}</span><button className={btn} disabled={busy} onClick={() => void logout()}>Logout</button></div>
    </div></header>
    <div className="mx-auto max-w-7xl space-y-6 px-5 py-9">
      <div><p className="text-sm font-bold uppercase tracking-widest text-blue-600">Doctor Workspace</p><h2 className="mt-2 text-3xl font-extrabold text-[#102A56]">Welcome{profile ? `, ${profile.fullName}` : ""}!</h2><p className="mt-2 text-slate-500">{profile?.specialisationName} {profile?.qualifications} · Manage your sessions and consultations.</p></div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
      {success && <p role="status" className="rounded-xl bg-green-50 p-4 text-green-700">{success}</p>}
      <section className={panel}><label className="font-bold text-[#102A56]" htmlFor="doctor-session">Select Session</label><div className="mt-3 flex flex-wrap gap-3"><select id="doctor-session" className={input} disabled={busy || loading} value={selected ?? ""} onChange={e => { if (dirty && !window.confirm("Discard unsaved changes?")) return; setSelected(Number(e.target.value)); setSnapshot(null); setRecord(null); setPatientDetail(null); setDirty(false); setError(""); setSuccess(""); }}><option value="" disabled>Select a session</option>{sessions.map(s => <option key={s.sessionId} value={s.sessionId}>#{s.sessionId} · {date(s.effectiveStartsAt)} · {s.sessionType} · {s.status}</option>)}</select><button className={btn} disabled={busy || loading} onClick={() => { if (dirty && !window.confirm("Discard unsaved changes?")) return; setRecord(null); setPatientDetail(null); setDirty(false); setSnapshot(null); setError(""); setLoading(true); setRefresh(n => n + 1); }}>Refresh Sessions</button></div></section>
      {loading ? <p>Loading doctor workspace...</p> : selected === null ? <p>No sessions available.</p> : !data ? <p>Session details unavailable or loading. Use Refresh Sessions to retry.</p> : <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[["Total Patients", queue?.totalAppointments], ["Waiting Patients", (queue?.bookedCount ?? 0) + (queue?.arrivedCount ?? 0)], ["Completed", queue?.completedCount], ["No Show", queue?.noShowCount]].map(([label, value]) => <div key={label} className={panel}><p className="text-sm font-semibold text-slate-500">{label}</p><p className="mt-3 text-3xl font-extrabold text-[#102A56]">{value}</p></div>)}</div>
      <div className="grid gap-6 lg:grid-cols-3"><section className="rounded-2xl bg-gradient-to-br from-[#061C48] to-[#164A91] p-6 text-white lg:col-span-2"><p className="text-blue-200">Selected Session #{session?.sessionId}</p><h3 className="mt-2 text-2xl font-bold">{profile?.specialisationName} Consultation</h3><p className="mt-3">{session?.status} · {session?.sessionType} · {session?.roomNumber ?? "Online"}</p><p className="mt-2">{session && date(session.effectiveStartsAt)} – {session && date(session.effectiveEndsAt)}</p><p className="mt-2">Delay: {session?.delayMinutes} min · Capacity: {session?.maxPatients}</p><div className="mt-5 flex flex-wrap gap-3"><button className={btn} disabled={busy || session?.status !== "OPEN"} onClick={() => void action(`doctor/sessions/${selected}/start`, "Start this session?")}>Start Session</button><button className={btn} disabled={busy || !active || !!current || !eligible} onClick={() => void action(`doctor/sessions/${selected}/call-next`, "Call next eligible patient?")}>Call Next Patient</button><button className={btn} disabled={busy || !active || unresolved || queue?.nowServingNumber !== null} onClick={() => void action(`doctor/sessions/${selected}/end`, "End this session?")}>End Session</button></div><p className="mt-3 text-xs text-blue-100">Session timing and eligibility are validated by the backend.</p></section>
      <section className={panel}><h3 className="text-lg font-bold text-[#102A56]">Current Patient</h3>{current ? <><p className="mt-4 text-3xl font-bold text-blue-700">#{current.appointmentNumber}</p><p>{current.patientName}</p><button className={`${btn} mt-4`} disabled={busy} onClick={() => void openRecord(current)}>Open Consultation</button></> : <p className="mt-5 text-slate-500">No patient currently being served.</p>}</section></div>
      <section className={panel}><h3 className="text-xl font-bold text-[#102A56]">Patient Queue & Appointments</h3><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[750px] text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr>{["Queue No.", "Patient", "Time", "Payment", "Status", "Action"].map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{patients.map(p => <tr key={p.appointmentId} className="border-b border-slate-100"><td className="p-3 font-bold">#{p.appointmentNumber}</td><td className="p-3">{p.patientName}<p className="text-xs text-slate-500">{p.bookingReference}</p></td><td className="p-3">{date(p.estimatedTime)}</td><td className="p-3">{p.paymentStatus}</td><td className="p-3">{p.status}</td><td className="p-3 space-x-2">{["IN_CONSULTATION", "COMPLETED"].includes(p.status) && <button className={btn} disabled={busy} onClick={() => void openRecord(p)}>Consultation</button>}{active && p.status === "BOOKED" && <button className={btn} disabled={busy || dirty} onClick={() => void action(`doctor/appointments/${p.appointmentId}/no-show`, `Mark queue #${p.appointmentNumber} as no-show?`)}>Mark No-show</button>}</td></tr>)}</tbody></table>{patients.length === 0 && <p className="p-4 text-slate-500">No appointments in this session.</p>}</div></section>
      {record && <section className={panel}><h3 className="text-xl font-bold text-[#102A56]">Consultation Record · {patientDetail?.patientName}</h3><p className="mt-2 text-sm text-slate-600">Reason: {patientDetail?.reason ?? "Not provided"}</p><p className="mt-2 text-sm">{record.editable ? "Editable consultation" : "Read-only consultation"}</p><div className="mt-4 space-y-4">{(["diagnosis", "advice", "prescription"] as const).map(field => <label key={field} className="block font-semibold capitalize">{field}{field === "diagnosis" ? " *" : ""}<textarea className={`${input} mt-1`} rows={3} maxLength={10000} disabled={busy || !record.editable} value={record[field] ?? ""} onChange={e => { setRecord({...record, [field]: e.target.value}); setDirty(true); }}/></label>)}</div><div className="mt-4 flex flex-wrap gap-3"><button className={btn} disabled={busy || !record.editable} onClick={() => void saveRecord()}>Save Record</button>{session?.sessionType === "ONLINE" && record.consultationId > 0 && <Link className={btn} href={`/consultation?consultationId=${record.consultationId}`} target="_blank" rel="noopener noreferrer">Open Chat</Link>}<button className={btn} disabled={busy || !record.editable || dirty || !record.diagnosis?.trim()} onClick={() => void action(`doctor/appointments/${record.appointmentId}/complete`, "Complete consultation? The record will become read-only.", true)}>Complete Consultation</button><button className={btn} disabled={busy || !record.editable || dirty || !!record.diagnosis || !!record.advice || !!record.prescription} onClick={() => void action(`doctor/appointments/${record.appointmentId}/no-show`, "Mark current patient as no-show?", true)}>Mark Current Patient No-show</button><button className={btn} disabled={busy} onClick={() => { if (dirty && !window.confirm("Discard unsaved changes?")) return; setRecord(null); setPatientDetail(null); setDirty(false); }}>Close Record</button></div>{dirty && <p className="mt-2 text-sm text-amber-700">Unsaved changes. Save before completing.</p>}</section>}
      </>}
      <p className="text-center text-xs text-slate-500">Backend data · Sri Lanka time · Refresh to retrieve the latest queue.</p>
    </div><footer className="bg-[#061C48] px-5 py-6 text-center text-sm text-blue-100">© 2026 MediChannel - Lanka Care Hospital. All rights reserved.</footer>
  </main>;
}
