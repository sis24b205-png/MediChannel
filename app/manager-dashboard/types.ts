export interface DashboardSummary {
  total_doctors: number;
  total_patients: number;
  total_sessions: number;
  total_appointments: number;
  approved_feedback: number;
  paid_appointments: number;
  total_revenue: number;
  today_sessions: number;
  today_appointments: number;
  today_revenue: number;
}

export interface DashboardAppointmentType {
  session_type: string;
  total_appointments: number;
  cancelled_appointments: number;
  non_cancelled_appointments: number;
}

export interface DashboardNoShowStatistics {
  completed_count: number;
  no_show_count: number;
  no_show_percentage: number | null;
}

export interface BackendDashboard {
  reportDate: string;
  timezone: string;
  currency: string;
  summary: DashboardSummary;
  appointmentsByType: DashboardAppointmentType[];
  noShowStatistics: DashboardNoShowStatistics;
}

export interface BackendDoctor {
  doctorId: number;
  userId: number;
  specialisationId: number;
  fullName: string;
  slmcRegistrationNumber: string;
  qualifications: string;
  consultationFee: number;
  bio: string | null;
  active: boolean;
}

export interface BackendSpecialisation {
  specialisationId: number;
  name: string;
  description: string | null;
  active: boolean;
}

export interface BackendPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface DoctorEditForm {
  fullName: string;
  slmcRegistrationNumber: string;
  specialisationId: string;
  qualifications: string;
  consultationFee: string;
  bio: string;
}

export type SessionType = "PHYSICAL" | "ONLINE";

export type SessionStatus =
  | "SCHEDULED"
  | "OPEN"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export interface BackendSession {
  sessionId: number;
  doctorId: number;
  roomId: number | null;
  startsAt: string;
  endsAt: string;
  sessionType: SessionType;
  maxPatients: number;
  minutesPerPatient: number;
  fee: number;
  status: SessionStatus;
  delayMinutes: number;
  lastIssuedNumber: number;
  nowServingNumber: number | null;
}

export interface BackendRoom {
  roomId: number;
  roomNumber: string;
  description: string | null;
  active: boolean;
}

export interface SessionForm {
  doctorId: string;
  roomId: string;
  startsAt: string;
  endsAt: string;
  sessionType: SessionType;
  maxPatients: string;
  minutesPerPatient: string;
  fee: string;
}

export interface BackendReceptionAppointment {
  appointmentId: number;
  sessionId: number;
  patientId: number;
  patientName: string;
  doctorId: number;
  doctorName: string;
  roomId: number | null;
  appointmentNumber: number;
  bookingReference: string;
  sessionType: string;
  status: string;
  paymentStatus: string;
  bookedFee: number;
  estimatedTime: string;
  arrivedAt: string | null;
}

export interface BackendPayment {
  appointmentId: number;
  bookingReference: string;
  appointmentStatus: string;
  bookedFee: number;
  paymentStatus: string;
  paymentMethod: string | null;
  paidAt: string | null;
}

export type PaymentMethod = "CASH" | "CARD";