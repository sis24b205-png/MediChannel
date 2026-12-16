"use client";
import {useEffect,useState} from "react";
import {protectedRequest} from "@/lib/api-client";
import Workspace,{panel,button,date,errorText} from "../components/CustomerWorkspace";
type RecordData={consultationId:number;appointmentId:number;doctorName:string;diagnosis:string|null;advice:string|null;prescription:string|null;endedAt:string};
export default function MedicalRecords(){
const [records,setRecords]=useState<RecordData[]>([]);const [error,setError]=useState("");const [loading,setLoading]=useState(true);const [refresh,setRefresh]=useState(0);
useEffect(()=>{const c=new AbortController();protectedRequest<RecordData[]>("customer/consultations",{signal:c.signal}).then(v=>{if(!c.signal.aborted){setRecords(v);setError("");}}).catch(e=>{if(!c.signal.aborted)setError(errorText(e));}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();},[refresh]);
return <Workspace title="Medical Records" description="Your completed consultations and prescriptions."><div className="flex gap-3 print:hidden"><button className={button} onClick={()=>{setLoading(true);setRefresh(n=>n+1);}}>Refresh</button><button className={button} disabled={!records.length||loading||!!error} onClick={()=>window.print()}>Print / Save PDF</button></div>{error&&<p role="alert">{error}</p>}{loading?<p>Loading records...</p>:!error&&!records.length?<p>No completed consultation records.</p>:!error&&records.map(r=><article key={r.consultationId} className={panel}><h2 className="text-xl font-bold text-[#102A56]">{r.doctorName}</h2><p>{date(r.endedAt)} · Appointment #{r.appointmentId}</p>{(["diagnosis","advice","prescription"] as const).map(k=><section key={k} className="mt-4"><h3 className="font-bold capitalize">{k}</h3><p className="whitespace-pre-wrap break-words">{r[k]||"Not recorded"}</p></section>)}</article>)}</Workspace>;
}
