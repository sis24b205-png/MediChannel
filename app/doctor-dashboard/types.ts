export type Profile = { fullName: string; specialisationName: string; qualifications: string };
export type Session = { sessionId: number; sessionType: string; status: string; roomNumber: string | null; effectiveStartsAt: string; effectiveEndsAt: string; delayMinutes: number; maxPatients: number };
export type Patient = { appointmentId: number; patientName: string; appointmentNumber: number; bookingReference: string; status: string; paymentStatus: string; estimatedTime: string; reason: string | null };
export type Queue = { sessionStatus: string; nowServingNumber: number | null; totalAppointments: number; bookedCount: number; arrivedCount: number; completedCount: number; noShowCount: number; inConsultationCount: number };
export type RecordData = { consultationId: number; appointmentId: number; diagnosis: string | null; advice: string | null; prescription: string | null; editable: boolean };
export type Page = { content: Session[]; last: boolean };
export type Snapshot = { session: Session; patients: Patient[]; queue: Queue };
