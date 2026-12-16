import { protectedRequest } from "@/lib/api-client";
import type { Profile, Session, Patient, Queue, Page, Snapshot, RecordData } from "../types";

export async function loadSessions(signal?: AbortSignal) {
  const sessions: Session[] = [];
  for (let page = 0; ; page++) {
    const result = await protectedRequest<Page>(`doctor/sessions?page=${page}&size=100`, { signal });
    sessions.push(...result.content);
    if (result.last) return sessions;
  }
}
export async function loadSnapshot(id: number, signal?: AbortSignal): Promise<Snapshot> {
  const [session, patients, queue] = await Promise.all([
    protectedRequest<Session>(`doctor/sessions/${id}`, { signal }),
    protectedRequest<Patient[]>(`doctor/sessions/${id}/appointments`, { signal }),
    protectedRequest<Queue>(`doctor/sessions/${id}/queue`, { signal }),
  ]);
  return { session, patients, queue };
}

export function getDoctorProfile(signal?: AbortSignal) {
  return protectedRequest<Profile>("doctor/profile", { signal });
}

export function runDoctorAction(path: string) {
  return protectedRequest<{ message: string }>(
    path, { method: "POST", body: {} }
  );
}

export function getPatientDetail(id: number) {
  return protectedRequest<Patient>(
    `doctor/appointments/${id}`
  );
}

export function getConsultationRecord(id: number) {
  return protectedRequest<RecordData>(
    `doctor/appointments/${id}/consultation`
  );
}

export function saveConsultationRecord(record: RecordData) {
  return protectedRequest<RecordData>(
    `doctor/appointments/${record.appointmentId}/consultation`,
    {
      method: "PUT",
      body: {
        diagnosis: record.diagnosis?.trim() ?? "",
        advice: record.advice ?? "",
        prescription: record.prescription ?? "",
      },
    }
  );
}