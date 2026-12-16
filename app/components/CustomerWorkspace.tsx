"use client";
import Link from "next/link";
import type { ReactNode } from "react";
export const panel = "rounded-2xl border border-slate-200 bg-white p-6 shadow-sm";
export const button = "rounded-xl bg-[#2563EB] px-4 py-2 font-semibold text-white disabled:opacity-40";
export const field = "w-full rounded-xl border border-slate-300 bg-white p-3";
export const errorText = (e: unknown) => e instanceof Error ? e.message : "Request failed";
export const date = (v: string | null) => v ? new Date(v).toLocaleString("en-GB", {timeZone:"Asia/Colombo",dateStyle:"medium",timeStyle:"short"}) : "Not available";
export type Appointment = {appointmentId:number; doctorName:string; sessionType:string; status:string; consultationId:number|null; bookingReference:string; sessionStartsAt:string};
export type Page<T> = {content:T[]; totalPages:number; totalElements:number};
export default function Workspace({title,description,children,doctor=false}:{title:string;description:string;children:ReactNode;doctor?:boolean}) {
return <div className="min-h-screen bg-slate-50 text-slate-800"><header className="border-b bg-white print:hidden"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 p-5"><Link href={doctor?"/doctor-dashboard":"/dashboard"} className="flex items-center gap-3"><svg viewBox="0 0 100 100" className="h-11 w-11" fill="none"><path d="M50 84S12 61 12 35C12 13 39 7 50 29C61 7 88 13 88 35C88 61 50 84 50 84Z" stroke="#2563EB" strokeWidth="6"/><path d="M20 49H36L44 34L55 64L64 46H80" stroke="#102A56" strokeWidth="5"/></svg><div><strong className="text-xl text-[#102A56]">MediChannel</strong><p className="text-xs text-slate-500">Lanka Care Hospital</p></div></Link><nav className="flex flex-wrap gap-4 text-sm font-semibold"><Link href={doctor?"/doctor-dashboard":"/dashboard"}>Dashboard</Link>{!doctor&&<><Link href="/appointments">Appointments</Link><Link href="/queue">Live Queue</Link><Link href="/consultation">Consultation</Link></>}</nav></div></header><main className="mx-auto max-w-6xl space-y-5 p-5"><div className="rounded-2xl bg-gradient-to-r from-[#102A56] to-[#2563EB] p-6 text-white"><h1 className="text-3xl font-bold">{title}</h1><p className="mt-2">{description}</p></div>{children}</main></div>;
}
