import type { Role, User } from "../types";

const roles: Role[] = ["CUSTOMER", "DOCTOR", "MANAGER", "ADMIN"];

const roleLabel = (r: Role) =>
  r === "CUSTOMER"
    ? "Patient"
    : r.charAt(0) + r.slice(1).toLowerCase();

const panel = "rounded-2xl border border-slate-200 bg-white p-6 shadow-sm";

type Props = {
  users: User[];
  loading: boolean;
  loadError: string;
};

export default function AdminOverview({
  users,
  loading,
  loadError,
}: Props) {
 const stats=[{label:"Total Users",value:users.length},{label:"Doctors",value:users.filter(u=>u.role==="DOCTOR").length},{label:"Managers",value:users.filter(u=>u.role==="MANAGER").length},{label:"Active Accounts",value:users.filter(u=>u.active).length}];
return (<><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(s=><div key={s.label} className={panel}><p className="text-sm text-slate-500">{s.label}</p><p className="mt-2 text-3xl font-bold text-[#102A56]">{loading||loadError?"—":s.value}</p></div>)}</div><section className={panel}><h3 className="text-lg font-bold">User Distribution</h3>{roles.map(r=>{const n=users.filter(u=>u.role===r).length;return <div key={r} className="mt-4"><div className="flex justify-between text-sm"><span>{roleLabel(r)}</span><strong>{loading||loadError?"—":n}</strong></div><div className="mt-2 h-2 rounded bg-slate-100"><div className="h-2 rounded bg-blue-600" style={{width:`${loading||loadError?0:n/Math.max(users.length,1)*100}%`}}/></div></div>;})}<p className="mt-5 text-sm text-slate-500">Inactive accounts: {loading||loadError?"—":users.filter(u=>!u.active).length}. Password change required: {loading||loadError?"—":users.filter(u=>u.mustChangePassword).length}. Source: Admin user API.</p></section></>);
}