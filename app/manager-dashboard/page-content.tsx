"use client";
import MediChannelLogo from "./components/MediChannelLogo";
import { getCurrentTimestamp } from "./utils";
import type { BackendDashboard, BackendDoctor, BackendSpecialisation, BackendPage, DoctorEditForm, SessionType, SessionStatus, BackendSession, BackendRoom, SessionForm, BackendReceptionAppointment, BackendPayment, PaymentMethod } from "./types";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { protectedRequest } from "@/lib/api-client";
import HospitalReports from "./components/HospitalReports";
import ManagerOperations from "./components/ManagerOperations";





































export default function ManagerDashboard() {
  const [activeTab, setActiveTab] = useState("Overview");
  const [operationsVersion, setOperationsVersion] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("Logout failed. Please try again.");
      }

      window.location.replace("/login");
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Logout failed"
      );
      setLoggingOut(false);
    }
  }
  const [search, setSearch] = useState("");

  const [backendDoctors, setBackendDoctors] =
  useState<BackendDoctor[]>([]);

  const [specialisations, setSpecialisations] =
    useState<BackendSpecialisation[]>([]);

  const [specialisationsError, setSpecialisationsError] =
   useState("");

  const [specialisationsLoading, setSpecialisationsLoading] =
   useState(true);

  const [doctorsLoading, setDoctorsLoading] =
    useState(true);

  const [doctorsError, setDoctorsError] =
    useState("");

  const [doctorSearch, setDoctorSearch] =
    useState("");

  const [doctorPage, setDoctorPage] =
    useState(0);

  const [doctorRefreshKey, setDoctorRefreshKey] =
    useState(0);

  const [backendSessions, setBackendSessions] =
   useState<BackendSession[]>([]);

  const [sessionDoctors, setSessionDoctors] =
    useState<BackendDoctor[]>([]);

  const [sessionRooms, setSessionRooms] =
    useState<BackendRoom[]>([]);

  const [sessionsLoading, setSessionsLoading] =
    useState(true);

  const [sessionsError, setSessionsError] =
    useState("");

  const [sessionResourcesLoading, setSessionResourcesLoading] =
    useState(true);

  const [sessionResourcesError, setSessionResourcesError] =
    useState("");

  const [sessionDoctorFilter, setSessionDoctorFilter] =
    useState("");

  const [sessionRoomFilter, setSessionRoomFilter] =
    useState("");

  const [sessionStatusFilter, setSessionStatusFilter] =
    useState("");

  const [sessionDateFilter, setSessionDateFilter] =
    useState("");

  const [sessionPage, setSessionPage] =
    useState(0);

  const [sessionTotalPages, setSessionTotalPages] =
    useState(0);

  const [sessionTotalElements, setSessionTotalElements] =
    useState(0);

  const [sessionRefreshKey, setSessionRefreshKey] =
    useState(0);

  const [showSessionForm, setShowSessionForm] =
  useState(false);

const [editingSession, setEditingSession] =
  useState<BackendSession | null>(null);

const [sessionForm, setSessionForm] =
  useState<SessionForm>({
    doctorId: "",
    roomId: "",
    startsAt: "",
    endsAt: "",
    sessionType: "PHYSICAL",
    maxPatients: "6",
    minutesPerPatient: "10",
    fee: "",
  });

const [sessionSaving, setSessionSaving] =
  useState(false);

const [sessionDetailsLoading, setSessionDetailsLoading] =
  useState(false);

const [sessionFormError, setSessionFormError] =
  useState("");

const [sessionActionSuccess, setSessionActionSuccess] =
  useState("");

const [sessionStatusUpdating, setSessionStatusUpdating] =
  useState<number | null>(null);

const [sessionActionError, setSessionActionError] =
  useState("");

const [delayingSession, setDelayingSession] =
  useState<BackendSession | null>(null);

const [sessionDelayMinutes, setSessionDelayMinutes] =
  useState("0");

const [sessionDelaySaving, setSessionDelaySaving] =
  useState(false);

const [sessionDelayError, setSessionDelayError] =
  useState("");

const [cancellingSession, setCancellingSession] =
  useState<BackendSession | null>(null);

const [sessionCancelSaving, setSessionCancelSaving] =
  useState(false);

const [sessionCancelError, setSessionCancelError] =
  useState("");

const [sessionCancelConfirmed, setSessionCancelConfirmed] =
  useState(false);

const cancelSessionModalRef =
  useRef<HTMLDivElement>(null);

const cancelSessionButtonRef =
  useRef<HTMLButtonElement>(null);

const delayModalRef = useRef<HTMLDivElement>(null);

const delayInputRef = useRef<HTMLInputElement>(null);

const sessionModalRef =
  useRef<HTMLDivElement>(null);

const sessionDoctorInputRef =
  useRef<HTMLSelectElement>(null);

  useEffect(() => {
  const controller = new AbortController();

  async function loadSessions() {
    try {
      const params = new URLSearchParams({
        page: String(sessionPage),
        size: "20",
      });

      if (sessionDoctorFilter) {
        params.set("doctorId", sessionDoctorFilter);
      }

      if (sessionRoomFilter) {
        params.set("roomId", sessionRoomFilter);
      }

      if (sessionStatusFilter) {
        params.set("status", sessionStatusFilter);
      }

      if (sessionDateFilter) {
        params.set("date", sessionDateFilter);
      }

      const response = await protectedRequest<
        BackendPage<BackendSession>
      >(
        `manager/sessions?${params.toString()}`,
        { signal: controller.signal }
      );

      if (controller.signal.aborted) return;

      setBackendSessions(response.content);
      setSessionTotalPages(response.totalPages);
      setSessionTotalElements(response.totalElements);
      setSessionsError("");
    } catch (error) {
      if (controller.signal.aborted) return;

      setSessionsError(
        error instanceof Error
          ? error.message
          : "Failed to load sessions."
      );
    } finally {
      if (!controller.signal.aborted) {
        setSessionsLoading(false);
      }
    }
  }

  void loadSessions();

  return () => controller.abort();
}, [
  sessionPage,
  sessionDoctorFilter,
  sessionRoomFilter,
  sessionStatusFilter,
  sessionDateFilter,
  sessionRefreshKey,
]);

useEffect(() => {
  const controller = new AbortController();

  async function loadAllPages<T>(path: string): Promise<T[]> {
    const records: T[] = [];
    let page = 0;

    while (true) {
      const response = await protectedRequest<BackendPage<T>>(
        `${path}?page=${page}&size=20`,
        { signal: controller.signal }
      );

      records.push(...response.content);

      if (response.last || page + 1 >= response.totalPages) {
        break;
      }

      page++;
    }

    return records;
  }

  async function loadSessionResources() {
    try {
      const [doctorRecords, roomRecords] = await Promise.all([
        loadAllPages<BackendDoctor>("manager/doctors"),
        loadAllPages<BackendRoom>("manager/rooms"),
      ]);

      if (controller.signal.aborted) return;

      setSessionDoctors(doctorRecords);
      setSessionRooms(roomRecords);
      setSessionResourcesError("");
    } catch (error) {
      if (controller.signal.aborted) return;

      setSessionResourcesError(
        error instanceof Error
          ? error.message
          : "Failed to load doctors and rooms."
      );
    } finally {
      if (!controller.signal.aborted) {
        setSessionResourcesLoading(false);
      }
    }
  }

  void loadSessionResources();

  return () => controller.abort();
}, [operationsVersion]);

  const [doctorTotalPages, setDoctorTotalPages] =
    useState(0);

  const [doctorTotalElements, setDoctorTotalElements] =
    useState(0);

  const [editingDoctor, setEditingDoctor] =
    useState<BackendDoctor | null>(null);

  const doctorModalRef = useRef<HTMLDivElement>(null);

  const doctorNameInputRef = useRef<HTMLInputElement>(null);

  const doctorEditButtonRef = useRef<HTMLButtonElement | null>(null);

  const [doctorEditForm, setDoctorEditForm] =
    useState<DoctorEditForm>({
      fullName: "",
      slmcRegistrationNumber: "",
      specialisationId: "",
      qualifications: "",
      consultationFee: "",
      bio: "",
    });

  const [doctorDetailsLoading, setDoctorDetailsLoading] =
    useState(false);

  const [doctorSaving, setDoctorSaving] =
    useState(false);

  const [doctorEditError, setDoctorEditError] =
    useState("");

  const [doctorActionSuccess, setDoctorActionSuccess] =
    useState("");

  useEffect(() => {
  const controller = new AbortController();

  async function loadDoctors() {
    try {
      const params = new URLSearchParams({
        page: String(doctorPage),
        size: "20",
      });

      if (doctorSearch.trim()) {
        params.set("search", doctorSearch.trim());
      }

      const result = await protectedRequest<
        BackendPage<BackendDoctor>
      >(`manager/doctors?${params.toString()}`, {
        signal: controller.signal,
      });

      if (!controller.signal.aborted) {
        setBackendDoctors(result.content);
        setDoctorTotalPages(result.totalPages);
        setDoctorTotalElements(result.totalElements);
        setDoctorsError("");
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setDoctorsError(
          error instanceof Error
            ? error.message
            : "Unable to load doctors."
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setDoctorsLoading(false);
      }
    }
  }

  void loadDoctors();

  return () => controller.abort();
}, [doctorPage, doctorSearch, doctorRefreshKey]);

  useEffect(() => {
  const controller = new AbortController();

  async function loadSpecialisations() {
    try {
      const allSpecialisations: BackendSpecialisation[] = [];
      let page = 0;

      while (true) {
        const result = await protectedRequest<
          BackendPage<BackendSpecialisation>
        >(`manager/specialisations?page=${page}&size=20`, {
          signal: controller.signal,
        });

        allSpecialisations.push(...result.content);

        if (result.last || controller.signal.aborted) {
          break;
        }

        page++;
      }

      if (!controller.signal.aborted) {
  setSpecialisations(allSpecialisations);
  setSpecialisationsError("");
}
} catch (error) {
  if (!controller.signal.aborted) {
    setSpecialisationsError(
      error instanceof Error
        ? error.message
        : "Unable to load specialisations."
    );
  }
} finally {
  if (!controller.signal.aborted) {
    setSpecialisationsLoading(false);
  }
}
  }

  void loadSpecialisations();

  return () => controller.abort();
}, [operationsVersion]);

  const [receptionAppointments, setReceptionAppointments] =
  useState<BackendReceptionAppointment[]>([]);

  const [appointmentsLoading, setAppointmentsLoading] =
    useState(true);

  const [appointmentsError, setAppointmentsError] =
    useState("");

  const [checkingInId, setCheckingInId] =
    useState<number | null>(null);

  const [appointmentActionError, setAppointmentActionError] =
    useState("");

  const [appointmentActionSuccess, setAppointmentActionSuccess] =
    useState("");

  const [paymentAppointment, setPaymentAppointment] =
    useState<BackendReceptionAppointment | null>(null);

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("CASH");

  const [paymentDetails, setPaymentDetails] =
    useState<BackendPayment | null>(null);

  const [paymentLoading, setPaymentLoading] =
    useState(false);

  const [paymentSubmitting, setPaymentSubmitting] =
    useState(false);

  const [paymentError, setPaymentError] =
    useState("");

  useEffect(() => {
  const controller = new AbortController();

  async function loadAppointments() {
    try {
      const result = await protectedRequest<
        BackendReceptionAppointment[]
      >(
        "manager/reception/appointments",
        { signal: controller.signal }
      );

      if (!controller.signal.aborted) {
        setReceptionAppointments(result);
        setAppointmentsError("");
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setAppointmentsError(
          error instanceof Error
            ? error.message
            : "Unable to load appointments."
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setAppointmentsLoading(false);
      }
    }
  }

  void loadAppointments();

  return () => controller.abort();
}, [operationsVersion]);

  const [dashboard, setDashboard] =
  useState<BackendDashboard | null>(null);

  const [dashboardLoading, setDashboardLoading] =
    useState(true);

  const [dashboardError, setDashboardError] =
    useState("");

  useEffect(() => {
  const controller = new AbortController();

  async function loadDashboard() {
    try {
      const result = await protectedRequest<BackendDashboard>(
        "manager/dashboard",
        { signal: controller.signal }
      );

      if (!controller.signal.aborted) {
        setDashboard(result);
        setDashboardError("");
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setDashboardError(
          error instanceof Error
            ? error.message
            : "Unable to load dashboard data."
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setDashboardLoading(false);
      }
    }
  }

  void loadDashboard();

  return () => controller.abort();
}, [operationsVersion]);

async function handleOpenPayment(
  appointment: BackendReceptionAppointment
) {
  if (paymentLoading || paymentSubmitting) {
    return;
  }

  setPaymentAppointment(appointment);
  setPaymentMethod("CASH");
  setPaymentDetails(null);
  setPaymentError("");
  setPaymentLoading(true);

  try {
    const result = await protectedRequest<BackendPayment>(
      `manager/reception/appointments/${appointment.appointmentId}/payment`
    );

    setPaymentDetails(result);

    if (
      result.paymentMethod === "CASH" ||
      result.paymentMethod === "CARD"
    ) {
      setPaymentMethod(result.paymentMethod);
    }
  } catch (error) {
    setPaymentError(
      error instanceof Error
        ? error.message
        : "Unable to load payment details."
    );
  } finally {
    setPaymentLoading(false);
  }
}

async function handleRecordPayment() {
  if (
    !paymentAppointment ||
    !paymentDetails ||
    paymentLoading ||
    paymentSubmitting ||
    paymentDetails.paymentStatus !== "PENDING" ||
    !["BOOKED", "ARRIVED", "IN_CONSULTATION", "COMPLETED"].includes(
      paymentDetails.appointmentStatus
    )
  ) {
    return;
  }

  const confirmed = window.confirm(
    `Confirm ${paymentMethod} payment of Rs. ${paymentDetails.bookedFee}?`
  );

  if (!confirmed) {
    return;
  }

  setPaymentSubmitting(true);
  setPaymentError("");
  setAppointmentActionError("");
  setAppointmentActionSuccess("");

  try {
    const result = await protectedRequest<BackendPayment>(
      `manager/reception/appointments/${paymentAppointment.appointmentId}/payment`,
      {
        method: "PATCH",
        body: {
          paymentMethod: paymentMethod,
        },
      }
    );

    setPaymentDetails(result);

    setReceptionAppointments((previous) =>
      previous.map((item) =>
        item.appointmentId === result.appointmentId
          ? {
              ...item,
              paymentStatus: result.paymentStatus,
              status: result.appointmentStatus,
            }
          : item
      )
    );

    setAppointmentActionSuccess(
      "Payment recorded successfully."
    );

    setPaymentAppointment(null);
  } catch (error) {
    setPaymentError(
      error instanceof Error
        ? error.message
        : "Unable to record payment."
    );
  } finally {
    setPaymentSubmitting(false);
  }
}

async function handleCheckIn(
  appointment: BackendReceptionAppointment
) {
  if (
    checkingInId !== null ||
    appointment.sessionType !== "PHYSICAL" ||
    appointment.status !== "BOOKED"
  ) {
    return;
  }

  const confirmed = window.confirm(
    `Confirm check-in for ${appointment.patientName}?`
  );

  if (!confirmed) {
    return;
  }

  setCheckingInId(appointment.appointmentId);
  setAppointmentActionError("");
  setAppointmentActionSuccess("");

  try {
    const updatedAppointment =
      await protectedRequest<BackendReceptionAppointment>(
        `manager/reception/appointments/${appointment.appointmentId}/check-in`,
        {
          method: "PATCH",
          body: {},
        }
      );

    setReceptionAppointments((previous) =>
      previous.map((item) =>
        item.appointmentId === updatedAppointment.appointmentId
          ? updatedAppointment
          : item
      )
    );

    setAppointmentActionSuccess(
      `${updatedAppointment.patientName} checked in successfully.`
      );
    } catch (error) {
      setAppointmentActionError(
        error instanceof Error
          ? error.message
          : "Unable to check in patient."
      );
    } finally {
      setCheckingInId(null);
    }
  }

const searchKeyword = search.trim().toLowerCase();

const filteredAppointments = receptionAppointments.filter(
  (appointment) =>
    searchKeyword === "" ||
    appointment.patientName
      .toLowerCase()
      .includes(searchKeyword) ||
    appointment.bookingReference
      .toLowerCase()
      .includes(searchKeyword) ||
    appointment.appointmentNumber.toString() === searchKeyword
);

useEffect(() => {
  if (!editingDoctor || activeTab !== "Doctors") return;

  const modal = doctorModalRef.current;
  if (!modal) return;

  doctorNameInputRef.current?.focus();

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();

      if (!doctorSaving) {
        setEditingDoctor(null);
        setDoctorEditError("");
      }

      return;
    }

    if (event.key !== "Tab" || !modal) return;

    const focusableElements = Array.from(
      modal.querySelectorAll<HTMLElement>(
        'button, input, select, textarea, a[href], [tabindex]'
      )
    ).filter(
      (element) =>
        !element.matches(":disabled") &&
        element.tabIndex >= 0 &&
        element.getClientRects().length > 0
    );

    if (focusableElements.length === 0) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement =
      focusableElements[focusableElements.length - 1];

    if (!modal.contains(document.activeElement)) {
      event.preventDefault();

      if (event.shiftKey) {
        lastElement.focus();
      } else {
        firstElement.focus();
      }

      return;
    }

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (
      !event.shiftKey &&
      document.activeElement === lastElement
    ) {
      event.preventDefault();
      firstElement.focus();
    }
  }

  document.addEventListener("keydown", handleKeyDown);

  return () => {
    document.removeEventListener("keydown", handleKeyDown);
  };
}, [editingDoctor, doctorSaving, activeTab]);

useEffect(() => {
  if (editingDoctor || activeTab !== "Doctors") return;

  if (doctorsLoading || doctorDetailsLoading || doctorSaving) return;

  const button = doctorEditButtonRef.current;

  if (button?.isConnected && !button.disabled) {
    button.focus();
  }

  doctorEditButtonRef.current = null;
}, [
  editingDoctor,
  activeTab,
  doctorsLoading,
  doctorDetailsLoading,
  doctorSaving
]);

async function openDoctorEditor(doctorId: number) {
  setDoctorDetailsLoading(true);
  setDoctorEditError("");
  setDoctorActionSuccess("");
  setEditingDoctor(null);

  try {
    const doctor = await protectedRequest<BackendDoctor>(
      `manager/doctors/${doctorId}`
    );

    setDoctorEditForm({
      fullName: doctor.fullName,
      slmcRegistrationNumber: doctor.slmcRegistrationNumber,
      specialisationId: String(doctor.specialisationId),
      qualifications: doctor.qualifications,
      consultationFee: String(doctor.consultationFee),
      bio: doctor.bio ?? "",
    });

    setEditingDoctor(doctor);
  } catch (error) {
    setDoctorEditError(
      error instanceof Error
        ? error.message
        : "Unable to load doctor details."
    );
  } finally {
    setDoctorDetailsLoading(false);
  }
}

function closeDoctorEditor() {
  if (doctorSaving) {
    return;
  }

  setEditingDoctor(null);
  setDoctorEditError("");
}

async function saveDoctorDetails() {
  if (!editingDoctor || doctorSaving) {
    return;
  }

  setDoctorEditError("");
  setDoctorActionSuccess("");

  const fullName = doctorEditForm.fullName.trim();
  const slmc = doctorEditForm.slmcRegistrationNumber
    .trim()
    .toUpperCase();

  const qualifications = doctorEditForm.qualifications.trim();
  const specialisationId = Number(doctorEditForm.specialisationId);
  const consultationFee = Number(doctorEditForm.consultationFee);
  const bio = doctorEditForm.bio.trim();

  if (!fullName || fullName.length > 150) {
    setDoctorEditError("Enter a valid doctor name.");
    return;
  }

  if (!slmc || slmc.length > 50) {
    setDoctorEditError("Enter a valid SLMC registration number.");
    return;
  }

  if (!activeSpecialisations.some(
    (item) => item.specialisationId === specialisationId
  )) {
    setDoctorEditError("Select an active specialisation.");
    return;
  }

  if (!qualifications || qualifications.length > 2000) {
    setDoctorEditError("Enter valid qualifications.");
    return;
  }

  if (
    !/^\d{1,8}(\.\d{1,2})?$/.test(
      doctorEditForm.consultationFee.trim()
    ) ||
    !Number.isFinite(consultationFee) ||
    consultationFee < 0 ||
    consultationFee > 99999999.99
  ) {
    setDoctorEditError("Enter a valid consultation fee.");
    return;
  }

  if (bio.length > 5000) {
    setDoctorEditError("Biography cannot exceed 5000 characters.");
    return;
  }

  setDoctorSaving(true);

  try {
    const updatedDoctor = await protectedRequest<BackendDoctor>(
      `manager/doctors/${editingDoctor.doctorId}`,
      {
        method: "PUT",
        body: {
          fullName,
          slmcRegistrationNumber: slmc,
          specialisationId,
          qualifications,
          consultationFee,
          bio: bio || null,
        },
      }
    );

    setBackendDoctors((previous) =>
      previous.map((doctor) =>
        doctor.doctorId === updatedDoctor.doctorId
          ? updatedDoctor
          : doctor
      )
    );

    setDoctorActionSuccess(
      `${updatedDoctor.fullName} updated successfully.`
    );

    setEditingDoctor(null);

    setDoctorsLoading(true);
    setDoctorsError("");
    setDoctorPage(0);
    setDoctorRefreshKey((previous) => previous + 1);
  } catch (error) {
    setDoctorEditError(
      error instanceof Error
        ? error.message
        : "Unable to update doctor details."
    );
  } finally {
    setDoctorSaving(false);
  }
}

function getSpecialisationName(specialisationId: number) {
  return (
    specialisations.find(
      (item) => item.specialisationId === specialisationId
    )?.name ?? `Specialisation #${specialisationId}`
  );
}

const activeSpecialisations = specialisations.filter(
  (item) => item.active
);

const activeSessionDoctors = sessionDoctors.filter(
  (doctor) => doctor.active
);

const activeSessionRooms = sessionRooms.filter(
  (room) => room.active
);

function getSessionDoctorName(doctorId: number) {
  return (
    sessionDoctors.find(
      (doctor) => doctor.doctorId === doctorId
    )?.fullName ?? `Doctor #${doctorId}`
  );
}

function getSessionRoomName(roomId: number | null) {
  if (roomId === null) return "Online";

  return (
    sessionRooms.find(
      (room) => room.roomId === roomId
    )?.roomNumber ?? `Room #${roomId}`
  );
}

function formatSessionDateTime(value: string) {
  return new Date(value).toLocaleString("en-GB", {
    timeZone: "Asia/Colombo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function getSessionStatusClass(status: SessionStatus) {
  switch (status) {
    case "SCHEDULED":
      return "bg-blue-100 text-blue-700";

    case "OPEN":
      return "bg-green-100 text-green-700";

    case "IN_PROGRESS":
      return "bg-yellow-100 text-yellow-700";

    case "COMPLETED":
      return "bg-gray-100 text-gray-700";

    case "CANCELLED":
      return "bg-red-100 text-red-700";

    default:
      return "bg-gray-100 text-gray-700";
  }
}

function canEditSession(
  session: BackendSession,
  currentTime: number = getCurrentTimestamp()
) {
  return (
    ["SCHEDULED", "OPEN"].includes(session.status) &&
    new Date(session.startsAt).getTime() > currentTime &&
    session.lastIssuedNumber === 0 &&
    session.delayMinutes === 0
  );
}

function canDelaySession(
  session: BackendSession,
  currentTime: number = getCurrentTimestamp()
) {
  const effectiveStart =
    new Date(session.startsAt).getTime() +
    session.delayMinutes * 60000;

  return (
    (session.status === "SCHEDULED" ||
      session.status === "OPEN") &&
    effectiveStart > currentTime
  );
}

function openDelaySessionForm(session: BackendSession) {
  if (sessionDelaySaving) return;

  setSessionActionError("");
  setSessionActionSuccess("");

  if (!canDelaySession(session)) {
    setSessionActionError(
      "This session is not eligible for a delay update."
    );
    return;
  }

  setDelayingSession(session);
  setSessionDelayMinutes(String(session.delayMinutes));
  setSessionDelayError("");
}

function closeDelaySessionForm() {
  if (sessionDelaySaving) return;

  setDelayingSession(null);
  setSessionDelayMinutes("0");
  setSessionDelayError("");
}

function canCancelSession(session: BackendSession) {
  return ["SCHEDULED", "OPEN"].includes(session.status);
}

function canOpenSession(
  session: BackendSession,
  currentTime: number = getCurrentTimestamp()
) {
  const closingMinutes =
    session.sessionType === "PHYSICAL" ? 60 : 30;

  const deadline =
    new Date(session.startsAt).getTime() -
    closingMinutes * 60000;

  return (
    session.status === "SCHEDULED" &&
    canEditSession(session, currentTime) &&
    currentTime < deadline
  );
}

function canScheduleSession(
  session: BackendSession,
  currentTime: number = getCurrentTimestamp()
) {
  return (
    session.status === "OPEN" &&
    canEditSession(session, currentTime)
  );
}

function toSessionDateTimeInput(value: string): string {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "";
  }

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const getPart = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return (
    `${getPart("year")}-${getPart("month")}-${getPart("day")}` +
    `T${getPart("hour")}:${getPart("minute")}`
  );
}

function openCreateSessionForm() {
  setEditingSession(null);

  setSessionForm({
    doctorId: "",
    roomId: "",
    startsAt: "",
    endsAt: "",
    sessionType: "PHYSICAL",
    maxPatients: "6",
    minutesPerPatient: "10",
    fee: "",
  });

  setSessionFormError("");
  setSessionActionSuccess("");
  setShowSessionForm(true);
}

async function openEditSessionForm(
  sessionId: number
) {
  if (sessionDetailsLoading || sessionSaving) return;

  setSessionDetailsLoading(true);
  setSessionFormError("");
  setSessionActionSuccess("");

  try {
    const session =
      await protectedRequest<BackendSession>(
        `manager/sessions/${sessionId}`
      );

    setEditingSession(session);

    setSessionForm({
      doctorId: String(session.doctorId),

      roomId:
        session.roomId === null
          ? ""
          : String(session.roomId),

      startsAt: toSessionDateTimeInput(
        session.startsAt
      ),

      endsAt: toSessionDateTimeInput(
        session.endsAt
      ),

      sessionType: session.sessionType,

      maxPatients: String(session.maxPatients),

      minutesPerPatient: String(
        session.minutesPerPatient
      ),

      fee: String(session.fee),
    });

    setShowSessionForm(true);
  } catch (error) {
    setSessionsError(
      error instanceof Error
        ? error.message
        : "Unable to load session details."
    );
  } finally {
    setSessionDetailsLoading(false);
  }
}

function closeSessionForm() {
  if (sessionSaving) return;

  setShowSessionForm(false);
  setEditingSession(null);
  setSessionFormError("");
}

function handleSessionDoctorChange(doctorId: string) {
  const doctor = activeSessionDoctors.find(
    (item) => String(item.doctorId) === doctorId
  );

  setSessionForm((previous) => ({
    ...previous,
    doctorId,
    fee: doctor ? String(doctor.consultationFee) : "",
  }));
}

function handleSessionTypeChange(sessionType: SessionType) {
  setSessionForm((previous) => ({
    ...previous,
    sessionType,
    roomId:
      sessionType === "ONLINE" ? "" : previous.roomId,
  }));
}

function refreshSessionList() {
  setSessionsLoading(true);
  setSessionsError("");
  setSessionPage(0);
  setSessionRefreshKey((previous) => previous + 1);
}

const requiredSessionMinutes =
  Number(sessionForm.maxPatients) *
  Number(sessionForm.minutesPerPatient);

async function saveSessionDetails(currentTime: number) {
  if (
  editingSession &&
  (
    !["SCHEDULED", "OPEN"].includes(
      editingSession.status
    ) ||
    new Date(editingSession.startsAt).getTime() <=
      currentTime ||
    editingSession.lastIssuedNumber !== 0 ||
    editingSession.delayMinutes !== 0
  )
) {
  setSessionFormError(
    "This session is no longer eligible for editing."
  );
  return;
}

  setSessionFormError("");
  setSessionActionSuccess("");

  const doctorId = Number(sessionForm.doctorId);

  const roomId =
    sessionForm.sessionType === "PHYSICAL"
      ? Number(sessionForm.roomId)
      : null;

  const maxPatients = Number(sessionForm.maxPatients);
  const minutesPerPatient = Number(
    sessionForm.minutesPerPatient
  );

  const fee = Number(sessionForm.fee);

  if (
    !activeSessionDoctors.some(
      (doctor) => doctor.doctorId === doctorId
    )
  ) {
    setSessionFormError("Please select an active doctor.");
    return;
  }

  if (
    sessionForm.sessionType === "PHYSICAL" &&
    !activeSessionRooms.some(
      (room) => room.roomId === roomId
    )
  ) {
    setSessionFormError(
      "Please select an active room."
    );
    return;
  }

  if (!sessionForm.startsAt || !sessionForm.endsAt) {
    setSessionFormError(
      "Please enter the start and end date and time."
    );
    return;
  }

  const startsAt =
    editingSession &&
    sessionForm.startsAt ===
      toSessionDateTimeInput(editingSession.startsAt)
      ? editingSession.startsAt
      : `${sessionForm.startsAt}+05:30`;

  const endsAt =
    editingSession &&
    sessionForm.endsAt ===
      toSessionDateTimeInput(editingSession.endsAt)
      ? editingSession.endsAt
      : `${sessionForm.endsAt}+05:30`;

  const startTime = new Date(startsAt).getTime();
  const endTime = new Date(endsAt).getTime();

  if (
    !Number.isFinite(startTime) ||
    !Number.isFinite(endTime)
  ) {
    setSessionFormError("Invalid session date or time.");
    return;
  }

  if (startTime <= currentTime) {
    setSessionFormError(
      "Session must start in the future."
    );
    return;
  }

  if (endTime <= startTime) {
    setSessionFormError(
      "End time must be after start time."
    );
    return;
  }

  if (editingSession?.status === "OPEN") {
  const bookingClosingMinutes =
    sessionForm.sessionType === "PHYSICAL"
      ? 60
      : 30;

  const bookingDeadline =
    startTime - bookingClosingMinutes * 60000;

  if (currentTime >= bookingDeadline) {
    setSessionFormError(
      `The session must start more than ${bookingClosingMinutes} minutes from now.`
    );
    return;
  }
}

  if (
    !Number.isInteger(maxPatients) ||
    maxPatients < 1 ||
    maxPatients > 60
  ) {
    setSessionFormError(
      "Maximum patients must be between 1 and 60."
    );
    return;
  }

  if (
    !Number.isInteger(minutesPerPatient) ||
    minutesPerPatient < 5 ||
    minutesPerPatient > 30
  ) {
    setSessionFormError(
      "Minutes per patient must be between 5 and 30."
    );
    return;
  }

  if (
    !/^\d{1,8}(\.\d{1,2})?$/.test(
      sessionForm.fee.trim()
    ) ||
    !Number.isFinite(fee) ||
    fee < 0 ||
    fee > 99999999.99
  ) {
    setSessionFormError(
      "Please enter a valid consultation fee."
    );
    return;
  }

  const availableMinutes =
    (endTime - startTime) / 60000;

  const requiredMinutes =
    maxPatients * minutesPerPatient;

  if (availableMinutes < requiredMinutes) {
    setSessionFormError(
      `Session duration must be at least ${requiredMinutes} minutes.`
    );
    return;
  }

  const requestBody = {
    doctorId,
    roomId,
    startsAt,
    endsAt,
    sessionType: sessionForm.sessionType,
    maxPatients,
    minutesPerPatient,
    fee,
  };

  setSessionSaving(true);

  try {
    const savedSession =
      await protectedRequest<BackendSession>(
        editingSession
          ? `manager/sessions/${editingSession.sessionId}`
          : "manager/sessions",
        {
          method: editingSession ? "PUT" : "POST",
          body: requestBody,
        }
      );

    setSessionActionSuccess(
      editingSession
        ? `Session #${savedSession.sessionId} updated successfully.`
        : `Session #${savedSession.sessionId} created successfully.`
    );

    setShowSessionForm(false);
    setEditingSession(null);
    setSessionFormError("");

    refreshSessionList();
  } catch (error) {
    setSessionFormError(
      error instanceof Error
        ? error.message
        : "Unable to save session."
    );
  } finally {
    setSessionSaving(false);
  }
}

useEffect(() => {
  if (!showSessionForm || activeTab !== "Sessions") return;

  const previousFocus =
    document.activeElement as HTMLElement | null;

  sessionDoctorInputRef.current?.focus();

  function handleSessionModalKeyDown(
    event: KeyboardEvent
  ) {
    if (event.key === "Escape") {
      event.preventDefault();

      if (!sessionSaving) {
        setShowSessionForm(false);
        setEditingSession(null);
        setSessionFormError("");
      }

      return;
    }

    if (event.key !== "Tab") return;

    const modal = sessionModalRef.current;

    if (!modal) return;

    const focusableElements = Array.from(
      modal.querySelectorAll<HTMLElement>(
        'button, input, select, textarea, a[href], [tabindex="0"]'
      )
    ).filter(
      (element) =>
        !element.matches(":disabled") &&
        element.getClientRects().length > 0
    );

    if (focusableElements.length === 0) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];

    const lastElement =
      focusableElements[focusableElements.length - 1];

    if (
      event.shiftKey &&
      document.activeElement === firstElement
    ) {
      event.preventDefault();
      lastElement.focus();
    } else if (
      !event.shiftKey &&
      document.activeElement === lastElement
    ) {
      event.preventDefault();
      firstElement.focus();
    }
  }

  document.addEventListener(
    "keydown",
    handleSessionModalKeyDown
  );

  return () => {
    document.removeEventListener(
      "keydown",
      handleSessionModalKeyDown
    );

    if (previousFocus?.isConnected) {
      previousFocus.focus();
    }
  };
}, [showSessionForm, sessionSaving, activeTab]);

async function updateSessionStatus(
  session: BackendSession,
  newStatus: "SCHEDULED" | "OPEN"
) {
  if (sessionStatusUpdating !== null) return;

  setSessionActionError("");
  setSessionActionSuccess("");

  const currentTime = getCurrentTimestamp();

  if (!canEditSession(session, currentTime)) {
    setSessionActionError(
      "This session is not eligible for a status change."
    );
    return;
  }

  if (session.status === newStatus) return;

  if (newStatus === "OPEN") {
    const closingMinutes =
      session.sessionType === "PHYSICAL" ? 60 : 30;

    const bookingDeadline =
      new Date(session.startsAt).getTime() -
      closingMinutes * 60000;

    if (currentTime >= bookingDeadline) {
      setSessionActionError(
        "The booking deadline has already passed."
      );
      return;
    }
  }

  setSessionStatusUpdating(session.sessionId);

  try {
    const updatedSession =
      await protectedRequest<BackendSession>(
        `manager/sessions/${session.sessionId}/status`,
        {
          method: "PATCH",
          body: {
            status: newStatus,
          },
        }
      );

    setSessionActionSuccess(
      `Session #${updatedSession.sessionId} status changed to ${updatedSession.status} successfully.`
    );

    refreshSessionList();
  } catch (error) {
    setSessionActionError(
      error instanceof Error
        ? error.message
        : "Unable to update session status."
    );
  } finally {
    setSessionStatusUpdating(null);
  }
}

async function saveSessionDelay() {
  if (!delayingSession || sessionDelaySaving) return;

  setSessionDelayError("");
  setSessionActionSuccess("");

  const currentTime = getCurrentTimestamp();

  if (!canDelaySession(delayingSession, currentTime)) {
    setSessionDelayError(
      "This session is no longer eligible for a delay update."
    );
    return;
  }

  const delayMinutes = Number(sessionDelayMinutes);

  if (
    sessionDelayMinutes.trim() === "" ||
    !Number.isInteger(delayMinutes) ||
    delayMinutes < 0 ||
    delayMinutes > 1440
  ) {
    setSessionDelayError(
      "Delay must be a whole number between 0 and 1440 minutes."
    );
    return;
  }

  const updatedStart =
    new Date(delayingSession.startsAt).getTime() +
    delayMinutes * 60000;

  if (updatedStart <= currentTime) {
    setSessionDelayError(
      "The updated session start time must be in the future."
    );
    return;
  }

  setSessionDelaySaving(true);

  try {
    const updatedSession =
      await protectedRequest<BackendSession>(
        `manager/sessions/${delayingSession.sessionId}/delay`,
        {
          method: "PATCH",
          body: {
            delayMinutes: delayMinutes,
          },
        }
      );

    setSessionActionSuccess(
      `Session #${updatedSession.sessionId} delay updated to ${updatedSession.delayMinutes} minutes successfully.`
    );

    setDelayingSession(null);
    setSessionDelayMinutes("0");
    setSessionDelayError("");

    refreshSessionList();
  } catch (error) {
    setSessionDelayError(
      error instanceof Error
        ? error.message
        : "Unable to update session delay."
    );
  } finally {
    setSessionDelaySaving(false);
  }
}

useEffect(() => {
  if (!delayingSession || activeTab !== "Sessions") return;

  const previousFocus =
    document.activeElement as HTMLElement | null;

  delayInputRef.current?.focus();

  function handleDelayModalKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();

      if (!sessionDelaySaving) {
        setDelayingSession(null);
        setSessionDelayMinutes("0");
        setSessionDelayError("");
      }

      return;
    }

    if (event.key !== "Tab") return;

    const modal = delayModalRef.current;

    if (!modal) return;

    const focusableElements = Array.from(
      modal.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [tabindex="0"]'
      )
    ).filter((element) => element.getClientRects().length > 0);

    if (focusableElements.length === 0) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];

    const lastElement =
      focusableElements[focusableElements.length - 1];

    if (!modal.contains(document.activeElement)) {
      event.preventDefault();
      firstElement.focus();
    } else if (
      event.shiftKey &&
      document.activeElement === firstElement
    ) {
      event.preventDefault();
      lastElement.focus();
    } else if (
      !event.shiftKey &&
      document.activeElement === lastElement
    ) {
      event.preventDefault();
      firstElement.focus();
    }
  }

  document.addEventListener(
    "keydown",
    handleDelayModalKeyDown
  );

  return () => {
    document.removeEventListener(
      "keydown",
      handleDelayModalKeyDown
    );

    if (previousFocus?.isConnected) {
      previousFocus.focus();
    }
  };
}, [delayingSession, sessionDelaySaving, activeTab]);

function openCancelSessionForm(session: BackendSession) {
  if (sessionCancelSaving) return;

  setSessionActionError("");
  setSessionActionSuccess("");

  if (!canCancelSession(session)) {
    setSessionActionError(
      "This session is not eligible for cancellation."
    );
    return;
  }

  setCancellingSession(session);
  setSessionCancelConfirmed(false);
  setSessionCancelError("");
}

function closeCancelSessionForm() {
  if (sessionCancelSaving) return;

  setCancellingSession(null);
  setSessionCancelConfirmed(false);
  setSessionCancelError("");
}

async function cancelSession() {
  if (!cancellingSession || sessionCancelSaving) return;

  setSessionCancelError("");
  setSessionActionSuccess("");

  if (!canCancelSession(cancellingSession)) {
    setSessionCancelError(
      "This session is no longer eligible for cancellation."
    );
    return;
  }

  if (!sessionCancelConfirmed) {
    setSessionCancelError(
      "Please confirm that you want to cancel this session."
    );
    return;
  }

  setSessionCancelSaving(true);

  try {
    const cancelledSession =
      await protectedRequest<BackendSession>(
        `manager/sessions/${cancellingSession.sessionId}/cancel`,
        {
          method: "POST",
          body: {},
        }
      );

    setSessionActionSuccess(
      `Session #${cancelledSession.sessionId} cancelled successfully.`
    );

    setCancellingSession(null);
    setSessionCancelConfirmed(false);
    setSessionCancelError("");

    refreshSessionList();
  } catch (error) {
    setSessionCancelError(
      error instanceof Error
        ? error.message
        : "Unable to cancel session."
    );
  } finally {
    setSessionCancelSaving(false);
  }
}

useEffect(() => {
  if (
    !cancellingSession ||
    activeTab !== "Sessions"
  ) return;

  const previousFocus =
    document.activeElement as HTMLElement | null;

  cancelSessionButtonRef.current?.focus();

  function handleCancelModalKeyDown(
    event: KeyboardEvent
  ) {
    if (event.key === "Escape") {
      event.preventDefault();

      if (!sessionCancelSaving) {
        setCancellingSession(null);
        setSessionCancelConfirmed(false);
        setSessionCancelError("");
      }

      return;
    }

    if (event.key !== "Tab") return;

    const modal = cancelSessionModalRef.current;

    if (!modal) return;

    const elements = Array.from(
      modal.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [tabindex="0"]'
      )
    ).filter(
      (element) => element.getClientRects().length > 0
    );

    if (elements.length === 0) {
      event.preventDefault();
      return;
    }

    const first = elements[0];
    const last = elements[elements.length - 1];

    if (!modal.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    } else if (
      event.shiftKey &&
      document.activeElement === first
    ) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      document.activeElement === last
    ) {
      event.preventDefault();
      first.focus();
    }
  }

  document.addEventListener(
    "keydown",
    handleCancelModalKeyDown
  );

  return () => {
    document.removeEventListener(
      "keydown",
      handleCancelModalKeyDown
    );

    if (previousFocus?.isConnected) {
      previousFocus.focus();
    }
  };
}, [
  cancellingSession,
  sessionCancelSaving,
  activeTab,
]);

 const summary = dashboard?.summary;

const stats = [
  {
    title: "Total Appointments",
    value: summary?.total_appointments ?? "—",
    icon: "📅",
    color: "bg-blue-50 text-blue-700",
  },
  {
    title: "Total Doctors",
    value: summary?.total_doctors ?? "—",
    icon: "👨‍⚕️",
    color: "bg-indigo-50 text-indigo-700",
  },
  {
    title: "Today's Sessions",
    value: summary?.today_sessions ?? "—",
    icon: "🏥",
    color: "bg-green-50 text-green-700",
  },
  {
    title: "Total Patients",
    value: summary?.total_patients ?? "—",
    icon: "👥",
    color: "bg-amber-50 text-amber-700",
  },
];

  return (
    <div className="min-h-screen bg-slate-100">
      {/* HEADER */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-3">
            <MediChannelLogo />
            <div>
              <h1 className="text-xl font-extrabold text-[#102A56]">
                MediChannel
              </h1>
              <p className="text-xs text-slate-500">Manager Portal</p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-semibold text-slate-600 sm:block">
              Hospital Manager
            </span>
            <button
  type="button"
  disabled={loggingOut}
  onClick={() => void handleLogout()}
  className="rounded-lg bg-[#102A56] px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
>
  {loggingOut ? "Logging out..." : "Logout"}
</button>
{logoutError && (
  <p role="alert" className="text-sm text-red-600">
    {logoutError}
  </p>
)}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-7 lg:grid-cols-[240px_1fr]">
        {/* SIDEBAR */}
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="mb-4 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Manager Menu
          </p>

          <div className="space-y-2">
            {[
              { name: "Overview", icon: "📊" },
              { name: "Appointments", icon: "📅" },
              { name: "Doctors", icon: "👨‍⚕️" },
              { name: "Sessions", icon: "🏥" },
              { name: "Reports", icon: "📈" },
              { name: "Rooms", icon: "▣" },
              { name: "Specialisations", icon: "✚" },
              { name: "Notices", icon: "▤" },
              { name: "Feedback", icon: "★" },
              { name: "Walk-in", icon: "+" },
            ].map((item) => (
              <button
                key={item.name}
                onClick={() => setActiveTab(item.name)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                  activeTab === item.name
                    ? "bg-[#102A56] text-white"
                    : "text-slate-600 hover:bg-blue-50 hover:text-blue-800"
                }`}
              >
                <span>{item.icon}</span>
                {item.name}
              </button>
            ))}
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
              Other Portals
            </p>
            <Link
              href="/dashboard"
              className="mt-3 block rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-blue-50"
            >
              Patient Dashboard
            </Link>
            <Link
              href="/doctor-dashboard"
              className="block rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-blue-50"
            >
              Doctor Dashboard
            </Link>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="min-w-0">
          <div className="mb-7">
            <p className="text-sm font-bold uppercase tracking-wider text-blue-700">
              Lanka Care Hospital
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-[#102A56]">
              Manager Dashboard
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Monitor hospital appointments, doctors and daily operations.
            </p>
          </div>

          {/* OVERVIEW */}
          {activeTab === "Overview" && (
            <>
            {dashboardLoading && (
              <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm font-medium text-blue-700">
                Loading dashboard data...
              </div>
            )}

            {dashboardError && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
              >
                {dashboardError}
              </div>
            )}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat) => (
                  <div
                    key={stat.title}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className={`rounded-xl p-3 text-2xl ${stat.color}`}>
                        {stat.icon}
                      </span>
                      <span className="text-xs font-semibold text-green-600">
                        Hospital overview
                      </span>
                    </div>
                    <p className="mt-5 text-sm font-medium text-slate-500">
                      {stat.title}
                    </p>
                    <p className="mt-1 text-3xl font-extrabold text-[#102A56]">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 grid gap-6 xl:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-[#102A56]">
                    Hospital Appointment Activity
                  </h3>
                  <div className="mt-5 space-y-5">
                    {[
                      {
                        label: "Non-cancelled Appointments",
                        value: dashboard?.appointmentsByType.reduce(
                          (sum, item) => sum + item.non_cancelled_appointments, 0
                        ) ?? 0,
                        total: Math.max(summary?.total_appointments ?? 0, 1),
                      },
                      {
                        label: "Cancelled Appointments",
                        value: dashboard?.appointmentsByType.reduce(
                          (sum, item) => sum + item.cancelled_appointments, 0
                        ) ?? 0,
                        total: Math.max(summary?.total_appointments ?? 0, 1),
                      },
                      {
                        label: "Paid Appointments",
                        value: summary?.paid_appointments ?? 0,
                        total: Math.max(summary?.total_appointments ?? 0, 1),
                      },
                    ].map((item) => (
                      <div key={item.label}>
                        <div className="mb-2 flex justify-between text-sm">
                          <span className="font-medium text-slate-600">{item.label}</span>
                          <span className="font-bold text-[#102A56]">
                            {dashboard ? item.value : "—"}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-600"
                            style={{ width: `${Math.min((item.value / item.total) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-[#102A56]">
                    Hospital Information
                  </h3>
                  <div className="mt-5 space-y-4 text-sm">
                    <div className="flex justify-between border-b border-slate-100 pb-3">
                      <span className="text-slate-500">Hospital</span>
                      <span className="font-bold text-slate-700">Lanka Care Hospital</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-3">
                      <span className="text-slate-500">Visiting Doctors</span>
                      <span className="font-bold text-slate-700">
                        {summary?.total_doctors ?? "—"}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-3">
                      <span className="text-slate-500">Registered Patients</span>
                      <span className="font-bold text-slate-700">
                        {summary?.total_patients ?? "—"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Sessions</span>
                      <span className="font-bold text-slate-700">
                        {summary?.total_sessions ?? "—"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* APPOINTMENTS */}
          {activeTab === "Appointments" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#102A56]">
                  Today&apos;s Appointments
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  View today&apos;s patient appointments and payment details.
                </p>
              </div>

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search patient, booking or number..."
                maxLength={150}
                className="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500 sm:w-72"
              />
            </div>

            {appointmentActionSuccess && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700"
            >
              {appointmentActionSuccess}
            </div>
          )}

          {appointmentActionError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
            >
              {appointmentActionError}
            </div>
          )}

            {paymentAppointment && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="payment-title"
                className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
              >
                <h2
                  id="payment-title"
                  className="text-xl font-bold text-slate-900"
                >
                  Appointment Payment
                </h2>

                <p className="mt-2 text-sm text-slate-600">
                  {paymentAppointment.patientName}
                </p>

                <p className="mb-4 break-all text-xs text-slate-500">
                  {paymentAppointment.bookingReference}
                </p>

                {paymentLoading && (
                  <p className="py-4 text-sm text-slate-600">
                    Loading payment details...
                  </p>
                )}

                {paymentError && (
                  <div
                    role="alert"
                    className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
                  >
                    {paymentError}
                  </div>
                )}

                {paymentDetails && (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-sm text-slate-500">
                        Consultation Fee
                      </p>

                      <p className="text-2xl font-bold text-slate-900">
                        Rs.{" "}
                        {paymentDetails.bookedFee.toLocaleString(
                          "en-LK",
                          {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }
                        )}
                      </p>

                      <p className="mt-2 text-sm">
                        Payment Status:{" "}
                        <span className="font-bold">
                          {paymentDetails.paymentStatus}
                        </span>
                      </p>
                    </div>

                    {paymentDetails.paymentStatus === "PAID" ? (
                      <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
                        <p className="font-bold">
                          Payment already recorded
                        </p>

                        <p>
                          Method: {paymentDetails.paymentMethod ?? "—"}
                        </p>

                        <p>
                          Paid at:{" "}
                          {paymentDetails.paidAt
                            ? new Date(
                                paymentDetails.paidAt
                              ).toLocaleString("en-GB", {
                                timeZone: "Asia/Colombo",
                              })
                            : "—"}
                        </p>
                      </div>
                    ) : paymentDetails.paymentStatus === "PENDING" &&
                      [
                        "BOOKED",
                        "ARRIVED",
                        "IN_CONSULTATION",
                        "COMPLETED",
                      ].includes(paymentDetails.appointmentStatus) ? (
                      <>
                        <label
                          htmlFor="payment-method"
                          className="block text-sm font-semibold text-slate-700"
                        >
                          Payment Method
                        </label>

                        <select
                          id="payment-method"
                          value={paymentMethod}
                          disabled={paymentSubmitting}
                          onChange={(event) =>
                            setPaymentMethod(
                              event.target.value as PaymentMethod
                            )
                          }
                          className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                        >
                          <option value="CASH">Cash</option>
                          <option value="CARD">Card</option>
                        </select>

                        <p className="text-xs text-slate-500">
                          Record payment only after payment has been received.
                        </p>

                        <button
                          type="button"
                          disabled={paymentSubmitting || paymentLoading}
                          onClick={() => void handleRecordPayment()}
                          className="w-full rounded-lg bg-green-600 p-3 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          {paymentSubmitting
                            ? "Recording Payment..."
                            : "Record Payment"}
                        </button>
                      </>
                    ) : (
                      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                        Payment cannot be recorded for this appointment.
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  disabled={paymentLoading || paymentSubmitting}
                  onClick={() => setPaymentAppointment(null)}
                  className="mt-4 w-full rounded-lg border border-slate-300 p-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Close
                </button>
              </div>
            </div>
          )}

            {appointmentsLoading && (
              <p className="p-8 text-center text-slate-500">
                Loading appointments...
              </p>
            )}

            {appointmentsError && (
              <div className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {appointmentsError}
              </div>
            )}

            {!appointmentsLoading && !appointmentsError && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1100px] text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="p-3">Booking Reference</th>
                      <th className="p-3">Queue No.</th>
                      <th className="p-3">Patient</th>
                      <th className="p-3">Doctor</th>
                      <th className="p-3">Estimated Date & Time</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Payment</th>
                      <th className="p-3">Fee</th>
                      <th className="p-3">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredAppointments.map((appointment) => (
                      <tr
                        key={appointment.appointmentId}
                        className="border-b border-slate-100"
                      >
                        <td className="p-3 font-bold text-blue-700">
                          {appointment.bookingReference}
                        </td>

                        <td className="p-3 font-bold text-slate-700">
                          {appointment.appointmentNumber}
                        </td>

                        <td className="p-3 font-semibold text-slate-700">
                          {appointment.patientName}
                        </td>

                        <td className="p-3 text-slate-600">
                          {appointment.doctorName}
                        </td>

                        <td className="p-3 text-slate-600">
                          {new Date(
                            appointment.estimatedTime
                          ).toLocaleDateString("en-GB", {
                            timeZone: "Asia/Colombo",
                          })}

                          <br />

                          {new Date(
                            appointment.estimatedTime
                          ).toLocaleTimeString("en-US", {
                            timeZone: "Asia/Colombo",
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })}
                        </td>

                        <td className="p-3 text-slate-600">
                          {appointment.sessionType === "ONLINE"
                            ? "Online"
                            : appointment.sessionType === "PHYSICAL"
                            ? "Physical"
                            : appointment.sessionType}
                        </td>

                        <td className="p-3">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              appointment.status === "CANCELLED" ||
                              appointment.status === "NO_SHOW"
                                ? "bg-red-100 text-red-700"
                                : appointment.status === "COMPLETED" ||
                                  appointment.status === "ARRIVED"
                                ? "bg-green-100 text-green-700"
                                : appointment.status === "IN_CONSULTATION"
                                ? "bg-purple-100 text-purple-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {appointment.status.replace(/_/g, " ")}
                          </span>
                        </td>

                        <td className="p-3">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              appointment.paymentStatus === "PAID"
                                ? "bg-green-100 text-green-700"
                                : appointment.paymentStatus === "PENDING"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {appointment.paymentStatus}
                          </span>
                        </td>

                        <td className="p-3 font-semibold text-slate-700">
                          Rs.{" "}
                          {appointment.bookedFee.toLocaleString("en-LK", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>

                        <td className="p-3">
                          <div className="flex flex-col items-start gap-2">
                            {appointment.sessionType === "PHYSICAL" &&
                            appointment.status === "BOOKED" ? (
                              <button
                                type="button"
                                disabled={
                                  checkingInId !== null ||
                                  paymentLoading ||
                                  paymentSubmitting
                                }
                                onClick={() => void handleCheckIn(appointment)}
                                className="whitespace-nowrap rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {checkingInId === appointment.appointmentId
                                  ? "Checking in..."
                                  : "Check-in"}
                              </button>
                            ) : appointment.status === "ARRIVED" ? (
                              <span className="whitespace-nowrap text-xs font-semibold text-green-700">
                                Checked in
                              </span>
                            ) : null}

                            <button
                              type="button"
                              disabled={
                                paymentLoading ||
                                paymentSubmitting ||
                                checkingInId !== null
                              }
                              onClick={() => void handleOpenPayment(appointment)}
                              className="whitespace-nowrap rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {appointment.paymentStatus === "PENDING" &&
                              ["BOOKED", "ARRIVED", "IN_CONSULTATION", "COMPLETED"].includes(
                                appointment.status
                              )
                                ? "Payment"
                                : "View Payment"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {filteredAppointments.length === 0 && (
                      <tr>
                        <td
                          colSpan={10}
                          className="p-8 text-center text-slate-500"
                        >
                          No appointments found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

          {/* DOCTORS */}
        {activeTab === "Doctors" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#102A56]">
                  Doctor Management
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  View registered hospital doctors and their specialisations.
                </p>
              </div>

              <span className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700">
                Total Doctors: {doctorsLoading || doctorsError ? "—" : doctorTotalElements}
              </span>
            </div>

            <div className="mt-5">
              <input
                type="search"
                placeholder="Search doctor by name..."
                value={doctorSearch}
                maxLength={150}
                onChange={(event) => {
                  setDoctorsLoading(true);
                  setDoctorsError("");
                  setDoctorPage(0);
                  setDoctorSearch(event.target.value);
                }}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 sm:max-w-md"
              />
            </div>

            {specialisationsLoading && (
              <div className="mt-4 rounded-xl bg-blue-50 p-3 text-sm text-blue-700">
                Loading specialisations...
              </div>
            )}

            {specialisationsError && (
              <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-700">
                Unable to load specialisations: {specialisationsError}.
                Please refresh the page before editing doctor details.
              </div>
            )}

            {doctorActionSuccess && (
              <div className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-700">
                {doctorActionSuccess}
              </div>
            )}

            {doctorsLoading && (
              <div className="mt-5 rounded-xl bg-blue-50 p-4 text-sm text-blue-700">
                Loading doctors...
              </div>
            )}

            {doctorsError && (
              <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {doctorsError}
              </div>
            )}

            {!doctorsLoading &&
              !doctorsError &&
              backendDoctors.length === 0 && (
                <div className="mt-5 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
                  No doctors found.
                </div>
              )}

            {!doctorsLoading && !doctorsError && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {backendDoctors.map((doctor) => (
                  <div
                    key={doctor.doctorId}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl">
                        👨‍⚕️
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          doctor.active
                            ? "bg-green-100 text-green-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {doctor.active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <h4 className="mt-3 font-bold text-[#102A56]">
                      {doctor.fullName}
                    </h4>

                    <p className="mt-1 text-sm font-medium text-blue-700">
                      {getSpecialisationName(doctor.specialisationId)}
                    </p>

                    <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                      <div>
                        <p className="text-xs text-slate-500">
                          SLMC Registration
                        </p>
                        <p className="break-words text-sm font-medium text-slate-700">
                          {doctor.slmcRegistrationNumber}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Qualifications
                        </p>
                        <p className="break-words text-sm text-slate-700">
                          {doctor.qualifications}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Consultation Fee
                        </p>
                        <p className="text-lg font-bold text-[#102A56]">
                          Rs.{" "}
                          {doctor.consultationFee.toLocaleString("en-LK", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Biography
                        </p>
                        <p className="whitespace-pre-wrap break-words text-sm text-slate-600">
                          {doctor.bio || "No biography available."}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={
                        doctorDetailsLoading ||
                        doctorSaving ||
                        editingDoctor !== null ||
                        specialisationsLoading ||
                        Boolean(specialisationsError) ||
                        activeSpecialisations.length === 0
                      }
                      onClick={(event) => {
                        doctorEditButtonRef.current = event.currentTarget;
                        void openDoctorEditor(doctor.doctorId);
                      }}
                      className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {doctorDetailsLoading ? "Loading..." : "Edit Doctor"}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {!doctorsLoading &&
              !doctorsError &&
              doctorTotalPages > 0 && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    disabled={doctorPage === 0}
                    onClick={() => {
                      setDoctorsLoading(true);
                      setDoctorsError("");
                      setDoctorPage((previous) => previous - 1);
                    }}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <span className="text-sm text-slate-600">
                    Page {doctorPage + 1} of {doctorTotalPages}
                  </span>

                  <button
                    type="button"
                    disabled={doctorPage + 1 >= doctorTotalPages}
                    onClick={() => {
                      setDoctorsLoading(true);
                      setDoctorsError("");
                      setDoctorPage((previous) => previous + 1);
                    }}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
          </section>
        )}

          {/* EDIT DOCTOR MODAL */}
          {activeTab === "Doctors" && doctorEditError && !editingDoctor && (
            <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {doctorEditError}
            </div>
          )}

          {activeTab === "Doctors" && editingDoctor && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
              <div
                ref={doctorModalRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-doctor-title"
                className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3
                      id="edit-doctor-title"
                      className="text-xl font-bold text-[#102A56]"
                    >
                      Edit Doctor
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Update registered doctor profile details.
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-label="Close edit doctor"
                    disabled={doctorSaving}
                    onClick={closeDoctorEditor}
                    className="rounded-lg bg-slate-100 px-3 py-2 text-slate-600 hover:bg-slate-200"
                  >
                    ✕
                  </button>
                </div>

                {doctorEditError && (
                  <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {doctorEditError}
                  </div>
                )}

                <form
                  className="mt-5 space-y-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void saveDoctorDetails();
                  }}
                >
                  <fieldset disabled={doctorSaving} className="space-y-4">

                    <div>
                      <label className="block text-sm font-semibold text-slate-700">
                        Full Name *
                        <input
                          type="text"
                          required
                          maxLength={150}
                          ref={doctorNameInputRef}
                          value={doctorEditForm.fullName}
                          onChange={(event) =>
                            setDoctorEditForm((previous) => ({
                              ...previous,
                              fullName: event.target.value,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </label>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700">
                        SLMC Registration Number *
                        <input
                          type="text"
                          required
                          maxLength={50}
                          value={doctorEditForm.slmcRegistrationNumber}
                          onChange={(event) =>
                            setDoctorEditForm((previous) => ({
                              ...previous,
                              slmcRegistrationNumber: event.target.value,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </label>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700">
                        Specialisation *
                        <select
                          required
                          value={doctorEditForm.specialisationId}
                          onChange={(event) =>
                            setDoctorEditForm((previous) => ({
                              ...previous,
                              specialisationId: event.target.value,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                        >
                          <option value="">
                            Select specialisation
                          </option>

                          {!activeSpecialisations.some(
                            (item) =>
                              String(item.specialisationId) ===
                              doctorEditForm.specialisationId
                          ) && doctorEditForm.specialisationId && (
                            <option
                              value={doctorEditForm.specialisationId}
                              disabled
                            >
                              {getSpecialisationName(
                                Number(doctorEditForm.specialisationId)
                              )} (Unavailable)
                            </option>
                          )}

                          {activeSpecialisations.map((item) => (
                            <option
                              key={item.specialisationId}
                              value={String(item.specialisationId)}
                            >
                              {item.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700">
                        Qualifications *
                        <textarea
                          required
                          rows={3}
                          maxLength={2000}
                          value={doctorEditForm.qualifications}
                          onChange={(event) =>
                            setDoctorEditForm((previous) => ({
                              ...previous,
                              qualifications: event.target.value,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </label>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700">
                        Consultation Fee (LKR) *
                        <input
                          type="number"
                          required
                          min="0"
                          max="99999999.99"
                          step="0.01"
                          value={doctorEditForm.consultationFee}
                          onChange={(event) =>
                            setDoctorEditForm((previous) => ({
                              ...previous,
                              consultationFee: event.target.value,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </label>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700">
                        Biography
                        <textarea
                          rows={4}
                          maxLength={5000}
                          value={doctorEditForm.bio}
                          onChange={(event) =>
                            setDoctorEditForm((previous) => ({
                              ...previous,
                              bio: event.target.value,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </label>

                      <p className="mt-1 text-right text-xs text-slate-500">
                        {doctorEditForm.bio.length}/5000
                      </p>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-3 text-sm">
                      <span className="font-semibold text-slate-700">
                        Account Status:{" "}
                      </span>

                      <span
                        className={
                          editingDoctor.active
                            ? "font-semibold text-green-700"
                            : "font-semibold text-slate-500"
                        }
                      >
                        {editingDoctor.active ? "Active" : "Inactive"}
                      </span>
                    </div>

                  </fieldset>

                  <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                    <button
                      type="button"
                      disabled={doctorSaving}
                      onClick={closeDoctorEditor}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={doctorSaving || activeSpecialisations.length === 0}
                      className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {doctorSaving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* SESSIONS */}
          {activeTab === "Sessions" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-[#102A56]">
                    Session Management
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Manage hospital doctor sessions and schedules.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={sessionsLoading}
                  onClick={() => {
                    setSessionsLoading(true);
                    setSessionsError("");
                    setSessionRefreshKey((previous) => previous + 1);
                  }}
                  className="rounded-lg border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                >
                  Refresh Sessions
                </button>
                <button
                  type="button"
                  disabled={
                    sessionResourcesLoading ||
                    Boolean(sessionResourcesError) ||
                    activeSessionDoctors.length === 0 ||
                    sessionSaving ||
                    sessionDetailsLoading ||
                    showSessionForm
                  }
                  onClick={openCreateSessionForm}
                  className="rounded-lg bg-[#102A56] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  + Create Session
                </button>
              </div>
              {sessionActionError && (
  <div
    role="alert"
    className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
  >
    <span>{sessionActionError}</span>

    <button
      type="button"
      aria-label="Dismiss session error"
      onClick={() => setSessionActionError("")}
      className="font-bold text-red-700 hover:text-red-900"
    >
      ✕
    </button>
  </div>
)}
        {sessionActionSuccess && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          <span>{sessionActionSuccess}</span>

          <button
            type="button"
            aria-label="Dismiss success message"
            onClick={() => setSessionActionSuccess("")}
            className="font-bold text-green-700 hover:text-green-900"
          >
            ✕
          </button>
        </div>
      )}
          {/* SESSION FILTERS */}
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Doctor
              </label>

              <select
                aria-label="Filter by doctor"
                value={sessionDoctorFilter}
                disabled={sessionResourcesLoading}
                onChange={(event) => {
                  setSessionsLoading(true);
                  setSessionsError("");
                  setSessionPage(0);
                  setSessionDoctorFilter(event.target.value);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">All Doctors</option>

                {sessionDoctors.map((doctor) => (
                  <option
                    key={doctor.doctorId}
                    value={doctor.doctorId}
                  >
                    {doctor.fullName}
                    {!doctor.active ? " (Inactive)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Room
              </label>

              <select
                aria-label="Filter by room"
                value={sessionRoomFilter}
                disabled={sessionResourcesLoading}
                onChange={(event) => {
                  setSessionsLoading(true);
                  setSessionsError("");
                  setSessionPage(0);
                  setSessionRoomFilter(event.target.value);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">All Rooms</option>

                {sessionRooms.map((room) => (
                  <option key={room.roomId} value={room.roomId}>
                    {room.roomNumber}
                    {!room.active ? " (Inactive)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Status
              </label>

              <select
                aria-label="Filter by session status"
                value={sessionStatusFilter}
                onChange={(event) => {
                  setSessionsLoading(true);
                  setSessionsError("");
                  setSessionPage(0);
                  setSessionStatusFilter(event.target.value);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">All Statuses</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Session Date
              </label>

              <input
                aria-label="Filter by session date"
                type="date"
                value={sessionDateFilter}
                onChange={(event) => {
                  setSessionsLoading(true);
                  setSessionsError("");
                  setSessionPage(0);
                  setSessionDateFilter(event.target.value);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

    {/* CLEAR FILTERS */}
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-600">
        Total Sessions:{" "}
        <span className="font-bold text-[#102A56]">
          {sessionsLoading || sessionsError
            ? "—"
            : sessionTotalElements}
        </span>
      </p>

      <button
        type="button"
        disabled={
          !sessionDoctorFilter &&
          !sessionRoomFilter &&
          !sessionStatusFilter &&
          !sessionDateFilter
        }
        onClick={() => {
          setSessionsLoading(true);
          setSessionsError("");
          setSessionDoctorFilter("");
          setSessionRoomFilter("");
          setSessionStatusFilter("");
          setSessionDateFilter("");
          setSessionPage(0);
        }}
        className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50"
      >
        Clear Filters
      </button>
    </div>

    {sessionResourcesLoading && (
      <p className="mt-4 text-sm text-slate-500">
        Loading doctors and rooms...
      </p>
    )}

    {sessionResourcesError && (
      <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
        {sessionResourcesError}
      </div>
    )}

    {sessionsLoading && (
      <div className="mt-5 rounded-xl bg-blue-50 p-5 text-center text-sm text-blue-700">
        Loading sessions...
      </div>
    )}

    {!sessionsLoading && sessionsError && (
      <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
        {sessionsError}
      </div>
    )}

    {!sessionsLoading &&
      !sessionsError &&
      backendSessions.length === 0 && (
        <div className="mt-5 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
          No sessions found.
        </div>
      )}

    {/* ACTUAL SESSION RECORDS */}
    {!sessionsLoading &&
      !sessionsError &&
      backendSessions.length > 0 && (
        <div className="mt-5 space-y-4">
          {backendSessions.map((session) => (
            <div
              key={session.sessionId}
              className="rounded-xl border border-slate-200 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    Session #{session.sessionId}
                  </p>

                  <h4 className="mt-1 font-bold text-[#102A56]">
                    {getSessionDoctorName(session.doctorId)}
                  </h4>

                  <p className="mt-1 text-sm text-slate-500">
                    {session.sessionType === "PHYSICAL"
                      ? "Physical Consultation"
                      : "Online Consultation"}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${getSessionStatusClass(
                    session.status
                  )}`}
                >
                  {session.status.replaceAll("_", " ")}
                </span>
              </div>

              <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-4">
                <div>
                  <p className="text-slate-500">Start Time</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {formatSessionDateTime(session.startsAt)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">End Time</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {formatSessionDateTime(session.endsAt)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Room</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {getSessionRoomName(session.roomId)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Consultation Fee</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    LKR{" "}
                    {session.fee.toLocaleString("en-LK", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Maximum Patients</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {session.maxPatients}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Issued Queue Numbers</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {session.lastIssuedNumber} / {session.maxPatients}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Minutes Per Patient</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {session.minutesPerPatient} minutes
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Now Serving</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {session.nowServingNumber ?? "—"}
                  </p>
                </div>
              </div>

              <div
                className={`mt-4 rounded-lg p-3 text-sm ${
                  session.delayMinutes > 0
                    ? "bg-amber-50 text-amber-800"
                    : "bg-slate-50 text-slate-600"
                }`}
              >
                <span className="font-semibold">
                  Delay: {session.delayMinutes} minutes
                </span>

                {session.delayMinutes > 0 && (
                  <p className="mt-1">
                    Updated Start:{" "}
                    {formatSessionDateTime(
                      new Date(
                        new Date(session.startsAt).getTime() +
                          session.delayMinutes * 60 * 1000
                      ).toISOString()
                    )}
                  </p>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
              <button
                type="button"
                disabled={
                  !canEditSession(session) ||
                  sessionDetailsLoading ||
                  sessionSaving ||
                  sessionResourcesLoading ||
                  Boolean(sessionResourcesError)
                }
                onClick={() =>
                  void openEditSessionForm(session.sessionId)
                }
                className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Edit Session
              </button>
              <button
                type="button"
                disabled={
                  !canOpenSession(session) ||
                  sessionStatusUpdating !== null ||
                  sessionSaving ||
                  sessionDetailsLoading
                }
                onClick={() => {
                  if (
                    window.confirm(
                      `Open Session #${session.sessionId} for patient bookings?`
                    )
                  ) {
                    void updateSessionStatus(session, "OPEN");
                  }
                }}
                className="rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm font-semibold text-green-700 hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {sessionStatusUpdating === session.sessionId
                  ? "Updating..."
                  : "Open Session"}
              </button>

              <button
                type="button"
                disabled={
                  !canScheduleSession(session) ||
                  sessionStatusUpdating !== null ||
                  sessionSaving ||
                  sessionDetailsLoading
                }
                onClick={() => {
                  if (
                    window.confirm(
                      `Change Session #${session.sessionId} back to SCHEDULED?`
                    )
                  ) {
                    void updateSessionStatus(session, "SCHEDULED");
                  }
                }}
                className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {sessionStatusUpdating === session.sessionId
                  ? "Updating..."
                  : "Schedule Session"}
              </button>
              <button
                type="button"
                disabled={
                  !canDelaySession(session) ||
                  sessionDelaySaving ||
                  sessionStatusUpdating !== null ||
                  sessionSaving ||
                  sessionDetailsLoading
                }
                onClick={() => openDelaySessionForm(session)}
                className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Delay Session
              </button>
              <button
                type="button"
                disabled={
                  !canCancelSession(session) ||
                  sessionCancelSaving ||
                  sessionDelaySaving ||
                  sessionStatusUpdating !== null ||
                  sessionSaving ||
                  sessionDetailsLoading
                }
                onClick={() => openCancelSessionForm(session)}
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Cancel Session
              </button>
            </div>
            </div>
          ))}
        </div>
      )}

            {/* SESSION PAGINATION */}
            {!sessionsLoading &&
              !sessionsError &&
              sessionTotalPages > 0 && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                  <p className="text-sm text-slate-600">
                    Page {sessionPage + 1} of {sessionTotalPages}
                  </p>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={sessionPage === 0}
                      onClick={() => {
                        setSessionsLoading(true);
                        setSessionsError("");
                        setSessionPage((previous) => previous - 1);
                      }}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-40"
                    >
                      Previous
                    </button>

                    <button
                      type="button"
                      disabled={sessionPage + 1 >= sessionTotalPages}
                      onClick={() => {
                        setSessionsLoading(true);
                        setSessionsError("");
                        setSessionPage((previous) => previous + 1);
                      }}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
          </section>
        )}

          {/* SESSION FORM MODAL */}
{activeTab === "Sessions" && showSessionForm && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div
      ref={sessionModalRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-form-title"
      className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3
            id="session-form-title"
            className="text-xl font-bold text-[#102A56]"
          >
            {editingSession
              ? "Edit Session"
              : "Create New Session"}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Enter the doctor session details.
          </p>
        </div>

        <button
          type="button"
          aria-label="Close session form"
          disabled={sessionSaving}
          onClick={closeSessionForm}
          className="rounded-lg bg-slate-100 px-3 py-2 text-slate-600 hover:bg-slate-200 disabled:opacity-50"
        >
          ✕
        </button>
      </div>

      {sessionFormError && (
        <div
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {sessionFormError}
        </div>
      )}

      <form
        className="mt-5"
        onSubmit={(event) => {
          event.preventDefault();
          void saveSessionDetails(getCurrentTimestamp());
        }}
      >
        <fieldset
          disabled={sessionSaving}
          className="grid gap-4 sm:grid-cols-2"
        >
          {/* DOCTOR */}
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">
              Doctor *
            </span>

            <select
              ref={sessionDoctorInputRef}
              required
              value={sessionForm.doctorId}
              onChange={(event) =>
                handleSessionDoctorChange(event.target.value)
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">Select Doctor</option>

              {activeSessionDoctors.map((doctor) => (
                <option
                  key={doctor.doctorId}
                  value={doctor.doctorId}
                >
                  {doctor.fullName}
                </option>
              ))}
            </select>
          </label>

          {/* SESSION TYPE */}
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">
              Session Type *
            </span>

            <select
              required
              value={sessionForm.sessionType}
              onChange={(event) =>
                handleSessionTypeChange(
                  event.target.value as SessionType
                )
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="PHYSICAL">Physical</option>
              <option value="ONLINE">Online</option>
            </select>
          </label>

          {/* ROOM */}
          {sessionForm.sessionType === "PHYSICAL" && (
            <label className="block sm:col-span-2">
              <span className="text-sm font-semibold text-slate-700">
                Room *
              </span>

              <select
                required
                value={sessionForm.roomId}
                onChange={(event) =>
                  setSessionForm((previous) => ({
                    ...previous,
                    roomId: event.target.value,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Select Room</option>

                {activeSessionRooms.map((room) => (
                  <option
                    key={room.roomId}
                    value={room.roomId}
                  >
                    {room.roomNumber}
                  </option>
                ))}
              </select>
            </label>
          )}

          {/* START TIME */}
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">
              Start Date & Time *
            </span>

            <input
              type="datetime-local"
              required
              value={sessionForm.startsAt}
              onChange={(event) =>
                setSessionForm((previous) => ({
                  ...previous,
                  startsAt: event.target.value,
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>

          {/* END TIME */}
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">
              End Date & Time *
            </span>

            <input
              type="datetime-local"
              required
              value={sessionForm.endsAt}
              onChange={(event) =>
                setSessionForm((previous) => ({
                  ...previous,
                  endsAt: event.target.value,
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>

          <p className="text-xs text-slate-500 sm:col-span-2">
            All session times use Sri Lanka time
            (Asia/Colombo, UTC+05:30).
          </p>

          {/* MAXIMUM PATIENTS */}
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">
              Maximum Patients *
            </span>

            <input
              type="number"
              required
              min="1"
              max="60"
              step="1"
              value={sessionForm.maxPatients}
              onChange={(event) =>
                setSessionForm((previous) => ({
                  ...previous,
                  maxPatients: event.target.value,
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>

          {/* MINUTES PER PATIENT */}
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">
              Minutes Per Patient *
            </span>

            <input
              type="number"
              required
              min="5"
              max="30"
              step="1"
              value={sessionForm.minutesPerPatient}
              onChange={(event) =>
                setSessionForm((previous) => ({
                  ...previous,
                  minutesPerPatient: event.target.value,
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>

          {/* CONSULTATION FEE */}
          <label className="block sm:col-span-2">
            <span className="text-sm font-semibold text-slate-700">
              Consultation Fee (LKR) *
            </span>

            <input
              type="number"
              required
              min="0"
              max="99999999.99"
              step="0.01"
              value={sessionForm.fee}
              onChange={(event) =>
                setSessionForm((previous) => ({
                  ...previous,
                  fee: event.target.value,
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>

          {/* REQUIRED DURATION */}
          <div className="rounded-xl bg-blue-50 p-4 sm:col-span-2">
            <p className="text-sm font-bold text-blue-800">
              Required Session Duration
            </p>

            <p className="mt-1 text-lg font-bold text-[#102A56]">
              {Number.isFinite(requiredSessionMinutes) &&
              requiredSessionMinutes > 0
                ? `${requiredSessionMinutes} minutes`
                : "—"}
            </p>

            <p className="mt-1 text-xs text-blue-700">
              Maximum patients × Minutes per patient
            </p>
          </div>

          {!editingSession && (
            <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600 sm:col-span-2">
              Initial Status:{" "}
              <span className="font-bold">SCHEDULED</span>
            </div>
          )}
        </fieldset>

        {/* FORM BUTTONS */}
        <div className="mt-6 flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            disabled={sessionSaving}
            onClick={closeSessionForm}
            className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={
              sessionSaving ||
              sessionResourcesLoading ||
              Boolean(sessionResourcesError)
            }
            className="rounded-lg bg-[#102A56] px-5 py-2 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-50"
          >
            {sessionSaving
              ? "Saving..."
              : editingSession
                ? "Save Changes"
                : "Create Session"}
          </button>
        </div>
      </form>
    </div>
  </div>
)}

          {activeTab === "Sessions" && delayingSession && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delay-session-title"
      ref={delayModalRef}
      className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
    >
      <h2
        id="delay-session-title"
        className="text-xl font-bold text-slate-900"
      >
        Delay Session
      </h2>

      <p className="mt-1 text-sm text-slate-500">
        Session #{delayingSession.sessionId} –{" "}
        {getSessionDoctorName(delayingSession.doctorId)}
      </p>

      <div className="mt-4 space-y-2 rounded-lg bg-slate-50 p-4 text-sm">
        <p>
          <strong>Original Start:</strong>{" "}
          {formatSessionDateTime(delayingSession.startsAt)}
        </p>

        <p>
          <strong>Current Delay:</strong>{" "}
          {delayingSession.delayMinutes} minutes
        </p>
      </div>

      {sessionDelayError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {sessionDelayError}
        </div>
      )}

      <form
        className="mt-4"
        onSubmit={(event) => {
          event.preventDefault();
          void saveSessionDelay();
        }}
      >
        <label
          htmlFor="session-delay-minutes"
          className="block text-sm font-semibold text-slate-700"
        >
          Delay Minutes
        </label>

        <input
          id="session-delay-minutes"
          ref={delayInputRef}
          type="number"
          min="0"
          max="1440"
          step="1"
          required
          disabled={sessionDelaySaving}
          value={sessionDelayMinutes}
          onChange={(event) =>
            setSessionDelayMinutes(event.target.value)
          }
          className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
        />

        <p className="mt-2 text-xs text-slate-500">
          Enter the total delay between 0 and 1440 minutes.
          Enter 0 to remove the delay.
        </p>

        {sessionDelayMinutes.trim() !== "" &&
          Number.isInteger(Number(sessionDelayMinutes)) &&
          Number(sessionDelayMinutes) >= 0 &&
          Number(sessionDelayMinutes) <= 1440 && (
            <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-4">
              <p className="text-sm font-medium text-orange-700">
                Updated Start Time
              </p>

              <p className="mt-1 font-bold text-orange-900">
                {formatSessionDateTime(
                  new Date(
                    new Date(
                      delayingSession.startsAt
                    ).getTime() +
                      Number(sessionDelayMinutes) * 60000
                  ).toISOString()
                )}
              </p>
            </div>
          )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={sessionDelaySaving}
            onClick={closeDelaySessionForm}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={sessionDelaySaving}
            className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
          >
            {sessionDelaySaving
              ? "Updating..."
              : "Update Delay"}
          </button>
        </div>
      </form>
    </div>
  </div>
)}

{activeTab === "Sessions" && cancellingSession && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div
      ref={cancelSessionModalRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-session-title"
      className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
    >
      <h2
        id="cancel-session-title"
        className="text-xl font-bold text-red-700"
      >
        Cancel Session
      </h2>

      <div className="mt-4 space-y-2 rounded-lg bg-slate-50 p-4 text-sm">
        <p>
          <strong>Session:</strong> #
          {cancellingSession.sessionId}
        </p>

        <p>
          <strong>Doctor:</strong>{" "}
          {getSessionDoctorName(
            cancellingSession.doctorId
          )}
        </p>

        <p>
          <strong>Start:</strong>{" "}
          {formatSessionDateTime(
            cancellingSession.startsAt
          )}
        </p>

        <p>
          <strong>Status:</strong>{" "}
          {cancellingSession.status}
        </p>

        <p>
          <strong>Issued Queue Numbers:</strong>{" "}
          {cancellingSession.lastIssuedNumber}
        </p>
      </div>

      <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p className="font-bold">Warning</p>

        <p className="mt-2">
          Cancelling this session will cancel its
          associated active appointments and notify
          affected patients.
        </p>

        <p className="mt-2">
          Payments will not be refunded automatically.
          This action cannot be undone.
        </p>
      </div>

      {sessionCancelError && (
        <div
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {sessionCancelError}
        </div>
      )}

      <label className="mt-5 flex items-start gap-3 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={sessionCancelConfirmed}
          disabled={sessionCancelSaving}
          onChange={(event) =>
            setSessionCancelConfirmed(
              event.target.checked
            )
          }
          className="mt-1 h-4 w-4 accent-red-600"
        />

        <span>
          I understand the consequences and confirm
          that I want to cancel this session.
        </span>
      </label>

      <div className="mt-6 flex justify-end gap-3">
        <button
          ref={cancelSessionButtonRef}
          type="button"
          disabled={sessionCancelSaving}
          onClick={closeCancelSessionForm}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
        >
          Go Back
        </button>

        <button
          type="button"
          disabled={
            !sessionCancelConfirmed ||
            sessionCancelSaving
          }
          onClick={() => void cancelSession()}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sessionCancelSaving
            ? "Cancelling..."
            : "Confirm Cancellation"}
        </button>
      </div>
    </div>
  </div>
)}
{(activeTab === "Rooms" ||
  activeTab === "Specialisations" ||
  activeTab === "Notices" ||
  activeTab === "Feedback" ||
  activeTab === "Walk-in") && (
    <ManagerOperations
      key={activeTab}
      tab={activeTab}
      onChanged={() => {
        setOperationsVersion(v => v + 1);
        setSessionRefreshKey(v => v + 1);
        setDoctorRefreshKey(v => v + 1);
      }}
    />
)}
{/* REPORTS */}
{activeTab === "Reports" && (
  <HospitalReports />
)}
          <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50 p-5">
            <h3 className="font-bold text-[#102A56]">Manager Reminder</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Protect patient information and make sure appointment and doctor
              records are updated accurately. The Overview displays hospital statistics retrieved from the backend API.
            </p>
          </div>
        </main>
      </div>

      <footer className="bg-[#102A56] px-5 py-6 text-center text-sm text-blue-100">
        © 2026 MediChannel – Lanka Care Hospital. All rights reserved.
      </footer>
    </div>
  );
}
