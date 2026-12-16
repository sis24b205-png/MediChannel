"use client";
import AdminOverview from "./components/AdminOverview";
import { useAdminUsers } from "./hooks/useAdminUsers";
import { useRouter } from "next/navigation";
import MediChannelLogo from "./components/MediChannelLogo";
import type { Role, User } from "./types";
import { errorText, validPassword } from "./utils";
import { useState, type FormEvent } from "react";
import { createStaff, updateUserStatus, resetStaffPassword, logoutAdmin } from "./services/admin-service";



const roles:Role[] = ["CUSTOMER","DOCTOR","MANAGER","ADMIN"];
const roleLabel = (r:Role) => r === "CUSTOMER" ? "Patient" : r.charAt(0)+r.slice(1).toLowerCase();
const field = "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm";
const btn = "rounded-lg bg-[#102A56] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40";
const panel = "rounded-2xl border border-slate-200 bg-white p-6 shadow-sm";
const initial = {email:"",temporaryPassword:"",fullName:"",slmcRegistrationNumber:"",specialisationId:"",qualifications:"",consultationFee:"",bio:""};

export default function AdminDashboard(){
 const router = useRouter();
 const { users, loading, loadError, refresh } = useAdminUsers();
 const [tab,setTab]=useState("Overview");

 const [search,setSearch]=useState("");
 const [roleFilter,setRoleFilter]=useState("");
 const [statusFilter,setStatusFilter]=useState("");
 const [staffRole,setStaffRole]=useState<"DOCTOR"|"MANAGER">("DOCTOR");
 const [form,setForm]=useState(initial);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 const [resetUser,setResetUser]=useState<User|null>(null);
 const [resetPassword,setResetPassword]=useState("");

 function changeTab(t:string){setTab(t);setMessage("");setError("");setResetUser(null);setResetPassword("");setForm(initial);}
 async function action(fn:()=>Promise<void>){setBusy(true);setError("");setMessage("");try{await fn();}catch(e){setError(errorText(e));}finally{setBusy(false);}}
 async function create(e:FormEvent<HTMLFormElement>){e.preventDefault();await action(async()=>{
  if(!validPassword(form.temporaryPassword))throw new Error("Use 12–72 bytes with uppercase, lowercase, number and special character.");
  const base={email:form.email.trim(),temporaryPassword:form.temporaryPassword};
  let body:object=base;
  if(staffRole==="DOCTOR"){
   const id=Number(form.specialisationId);
   if(!Number.isSafeInteger(id)||id<=0||!form.fullName.trim()||!form.slmcRegistrationNumber.trim()||!form.qualifications.trim()||!/^\d{1,8}(\.\d{1,2})?$/.test(form.consultationFee))throw new Error("Enter valid doctor details, specialisation ID and fee.");
   body={...base,fullName:form.fullName.trim(),slmcRegistrationNumber:form.slmcRegistrationNumber.trim(),specialisationId:id,qualifications:form.qualifications.trim(),consultationFee:Number(form.consultationFee),bio:form.bio.trim()||null};
  }
  const result=await createStaff(staffRole, body);setForm(initial);setMessage(`${result.message} (User #${result.userId}). Password change required at first login.`);refresh();
 });}
 async function toggle(u:User){if(!window.confirm(`${u.active?"Deactivate":"Activate"} account ${u.email}?`))return;await action(async()=>{await updateUserStatus(u.userId, !u.active);setMessage("Account status updated.");refresh();});}
 async function reset(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!resetUser)return;await action(async()=>{if(!validPassword(resetPassword))throw new Error("Temporary password does not meet the password policy.");await resetStaffPassword(resetUser.userId, resetPassword);setResetUser(null);setResetPassword("");setMessage("Password reset. Existing tokens revoked; password change required.");refresh();});}
 const filtered=users.filter(u=>(!roleFilter||u.role===roleFilter)&&(!statusFilter||String(u.active)===statusFilter)&&`${u.email} ${u.userId} ${roleLabel(u.role)}`.toLowerCase().includes(search.toLowerCase()));

 return <div className="min-h-screen bg-slate-100 text-slate-800"><header className="border-b bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4"><div className="flex items-center gap-3"><MediChannelLogo/><div><h1 className="text-xl font-extrabold text-[#102A56]">MediChannel</h1><p className="text-xs text-slate-500">System Administration</p></div></div><button className={btn} disabled={busy} onClick={()=>void action(async()=>{await logoutAdmin();router.replace("/login");router.refresh();})}>Logout</button></div></header>
 <div className="mx-auto grid max-w-7xl gap-6 px-4 py-7 lg:grid-cols-[240px_1fr]"><aside className={`${panel} h-fit`}><p className="mb-4 text-xs font-bold uppercase text-slate-500">Admin Menu</p>{["Overview","User Management","Create Account","Specialities","System Settings","Reports"].map(t=><button key={t} disabled={busy} onClick={()=>changeTab(t)} className={`mb-2 block w-full rounded-xl px-4 py-3 text-left text-sm font-semibold ${tab===t?"bg-[#102A56] text-white":"hover:bg-blue-50"}`}>{t}</button>)}</aside>
 <main className="min-w-0 space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-bold uppercase text-blue-700">Lanka Care Hospital</p><h2 className="text-3xl font-extrabold text-[#102A56]">Admin Dashboard</h2></div><button className={btn} disabled={busy||loading} onClick={refresh}>Refresh</button></div>
 {loading&&<p role="status">Loading accounts…</p>}{loadError&&<p role="alert" className="text-red-700">{loadError}</p>}{error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}{message&&<p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{message}</p>}
 {(tab==="Overview"||tab==="Reports")&&<AdminOverview users={users} loading={loading} loadError={loadError}/>}
 {tab==="User Management"&&<section className={panel}><h3 className="mb-4 text-lg font-bold">User Management</h3><div className="grid gap-3 sm:grid-cols-3"><input className={field} aria-label="Search accounts" placeholder="Search email, ID or role" value={search} onChange={e=>setSearch(e.target.value)}/><select className={field} aria-label="Role filter" value={roleFilter} onChange={e=>setRoleFilter(e.target.value)}><option value="">All roles</option>{roles.map(r=><option key={r} value={r}>{roleLabel(r)}</option>)}</select><select className={field} aria-label="Status filter" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option></select></div>
 {!loading&&!loadError&&<div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50"><tr>{["ID","Email","Role","Status","Password change","Action"].map(h=><th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{filtered.map(u=><tr key={u.userId} className="border-b"><td className="p-3">{u.userId}</td><td className="p-3">{u.email}</td><td className="p-3">{roleLabel(u.role)}</td><td className="p-3">{u.active?"Active":"Inactive"}</td><td className="p-3">{u.mustChangePassword?"Required":"No"}</td><td className="space-y-2 p-3"><button className={btn} disabled={busy||u.role==="ADMIN"} onClick={()=>void toggle(u)}>{u.active?"Deactivate":"Activate"}</button>{(u.role==="DOCTOR"||u.role==="MANAGER")&&<button className="block rounded border px-3 py-2" disabled={busy} onClick={()=>{setResetUser(u);setResetPassword("");}}>Reset password</button>}</td></tr>)}</tbody></table>{!filtered.length&&<p className="p-5 text-center">No users found.</p>}</div>}
 {resetUser&&<form className="mt-5 space-y-3 rounded-xl border p-4" onSubmit={reset}><h4 className="font-bold">Reset password: {resetUser.email}</h4><label className="block">New temporary password<input className={field} type="password" autoComplete="new-password" required minLength={12} maxLength={72} value={resetPassword} onChange={e=>setResetPassword(e.target.value)}/></label><p className="text-sm">This revokes existing tokens and requires a password change.</p><button className={btn} disabled={busy}>Confirm reset</button> <button type="button" disabled={busy} onClick={()=>{setResetUser(null);setResetPassword("");}}>Cancel</button></form>}</section>}
 {tab==="Create Account"&&<section className={panel}><h3 className="text-lg font-bold">Create Staff Account</h3><form className="mt-5 max-w-xl space-y-4" onSubmit={create}><label className="block">Account role<select className={field} disabled={busy} value={staffRole} onChange={e=>{setStaffRole(e.target.value as "DOCTOR"|"MANAGER");setForm(initial);}}><option value="DOCTOR">Doctor</option><option value="MANAGER">Manager</option></select></label>
 <label className="block">Email<input className={field} type="email" required maxLength={254} value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label className="block">Temporary password<input className={field} type="password" autoComplete="new-password" required minLength={12} maxLength={72} value={form.temporaryPassword} onChange={e=>setForm({...form,temporaryPassword:e.target.value})}/></label><p className="text-xs text-slate-500">12–72 bytes, uppercase, lowercase, number and special character. Share securely with staff.</p>
 {staffRole==="DOCTOR"&&<>{([{key:"fullName",label:"Full name",max:150},{key:"slmcRegistrationNumber",label:"SLMC registration number",max:50},{key:"specialisationId",label:"Active specialisation ID (obtain from Manager)",max:19},{key:"qualifications",label:"Qualifications",max:2000},{key:"consultationFee",label:"Consultation fee (LKR)",max:11}] as const).map(f=><label key={f.key} className="block">{f.label}<input className={field} required maxLength={f.max} value={form[f.key]} onChange={e=>setForm({...form,[f.key]:e.target.value})}/></label>)}<label className="block">Bio (optional)<textarea className={field} maxLength={5000} value={form.bio} onChange={e=>setForm({...form,bio:e.target.value})}/></label></>}
 <button className={btn} disabled={busy}>{busy?"Please wait…":"Create Account"}</button></form></section>}
 {tab==="Specialities"&&<section className={panel}><h3 className="font-bold">Hospital Specialities</h3><p className="mt-3 text-sm">Specialisation management belongs to the Manager portal. Obtain an active specialisation ID from an authorised manager before creating a doctor account.</p></section>}
 {tab==="System Settings"&&<section className={panel}><h3 className="font-bold">System Settings</h3><p className="mt-3 text-sm">Maintenance mode and registration controls are not exposed by the current Admin API. No settings can be changed here.</p></section>}
 <p className="text-xs text-slate-500">Account permissions and validation are enforced by the backend.</p></main></div><footer className="bg-[#102A56] p-6 text-center text-sm text-white">© 2026 MediChannel – Lanka Care Hospital. All rights reserved.</footer></div>;
}
