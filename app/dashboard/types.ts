export interface DashboardProfile {
  patientId: number;
  fullName: string;
}

export interface DashboardAppointment {
  appointmentId: number;
  sessionId: number;
  doctorId: number;
  doctorName: string;
  roomId: number | null;
  sessionType: string;
  appointmentNumber: number;
  bookingReference: string;
  status: string;
  paymentStatus: string;
  estimatedTime: string;
  sessionStartsAt: string;
}

export interface DashboardQueue {
  appointmentId: number;
  sessionId: number;
  appointmentNumber: number;
  nowServingNumber: number | null;
  patientsAhead: number;
  delayMinutes: number;
  appointmentStatus: string;
  sessionStatus: string;
  estimatedTime: string;
}

export interface DashboardNotificationCount {
  unreadCount: number;
}