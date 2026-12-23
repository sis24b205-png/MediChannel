package com.medichannel.backend.service;

import com.medichannel.backend.dto.DoctorAppointmentResponse;
import com.medichannel.backend.dto.DoctorQueueResponse;

import com.medichannel.backend.entity.Appointment;
import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.Patient;
import com.medichannel.backend.entity.Session;

import com.medichannel.backend.repository.AppointmentRepository;
import com.medichannel.backend.repository.PatientRepository;
import com.medichannel.backend.repository.SessionRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.net.InetAddress;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;

@Service
public class DoctorAppointmentService {

    private static final ZoneId COLOMBO =
            ZoneId.of("Asia/Colombo");

    private static final Set<String> QUEUE_STATUSES =
            Set.of(
                "BOOKED",
                "ARRIVED",
                "IN_CONSULTATION"
            );

    private final DoctorProfileService doctorProfileService;
    private final SessionRepository sessionRepository;
    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final EncryptionService encryptionService;
    private final AuditLogService auditLogService;

    public DoctorAppointmentService(
            DoctorProfileService doctorProfileService,
            SessionRepository sessionRepository,
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            EncryptionService encryptionService,
            AuditLogService auditLogService) {

        this.doctorProfileService = doctorProfileService;
        this.sessionRepository = sessionRepository;
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.encryptionService = encryptionService;
        this.auditLogService = auditLogService;
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public List<DoctorAppointmentResponse> listAppointments(
            Long userId,
            Long sessionId,
            InetAddress ipAddress) {

        Doctor doctor =
                doctorProfileService.requireActiveDoctor(userId);

        Session session = requireOwnedSession(
                doctor.getDoctorId(),
                sessionId);

        List<Appointment> appointments =
                appointmentRepository
                    .findBySessionIdOrderByAppointmentNumber(
                        sessionId);

        List<DoctorAppointmentResponse> response =
                appointments.stream()
                    .map(a -> toResponse(a, session, false))
                    .toList();

        auditLogService.record(
                userId,
                "DOCTOR_APPOINTMENTS_VIEWED",
                "SESSION",
                sessionId,
                "SUCCESS",
                ipAddress);

        return response;
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public DoctorQueueResponse getQueue(
            Long userId,
            Long sessionId,
            InetAddress ipAddress) {

        Doctor doctor =
                doctorProfileService.requireActiveDoctor(userId);

        Session session = requireOwnedSession(
                doctor.getDoctorId(),
                sessionId);

        List<Appointment> appointments =
                appointmentRepository
                    .findBySessionIdOrderByAppointmentNumber(
                        sessionId);

        List<DoctorAppointmentResponse> queue =
                appointments.stream()
                    .filter(a ->
                        QUEUE_STATUSES.contains(a.getStatus()))
                    .map(a -> toResponse(a, session, false))
                    .toList();

        DoctorQueueResponse response =
                new DoctorQueueResponse(
                    session.getSessionId(),
                    session.getDoctorId(),
                    session.getSessionType(),
                    session.getStatus(),
                    localTime(session.getStartsAt())
                        .plusMinutes(session.getDelayMinutes()),
                    session.getDelayMinutes(),
                    session.getNowServingNumber(),
                    session.getLastIssuedNumber(),
                    appointments.size(),
                    countStatus(appointments, "BOOKED"),
                    countStatus(appointments, "ARRIVED"),
                    countStatus(appointments, "IN_CONSULTATION"),
                    countStatus(appointments, "COMPLETED"),
                    countStatus(appointments, "NO_SHOW"),
                    countStatus(appointments, "CANCELLED"),
                    queue
                );

        auditLogService.record(
                userId,
                "DOCTOR_QUEUE_VIEWED",
                "SESSION",
                sessionId,
                "SUCCESS",
                ipAddress);

        return response;
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public DoctorAppointmentResponse getAppointment(
            Long userId,
            Long appointmentId,
            InetAddress ipAddress) {

        Doctor doctor =
                doctorProfileService.requireActiveDoctor(userId);

        validateId(appointmentId);

        Appointment appointment =
                appointmentRepository.findOwnedAppointment(
                    appointmentId,
                    doctor.getDoctorId())
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Appointment not found"));

        Session session = requireOwnedSession(
                doctor.getDoctorId(),
                appointment.getSessionId());

        DoctorAppointmentResponse response =
                toResponse(appointment, session, true);

        auditLogService.record(
                userId,
                "DOCTOR_APPOINTMENT_VIEWED",
                "APPOINTMENT",
                appointmentId,
                "SUCCESS",
                ipAddress);

        return response;
    }

    private Session requireOwnedSession(
            Long doctorId,
            Long sessionId) {

        validateId(sessionId);

        return sessionRepository
                .findBySessionIdAndDoctorId(
                    sessionId,
                    doctorId)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Session not found"));
    }

    private void validateId(Long id) {

        if (id == null || id <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid ID");
        }
    }

    private long countStatus(
            List<Appointment> appointments,
            String status) {

        return appointments.stream()
                .filter(a -> status.equals(a.getStatus()))
                .count();
    }

    private OffsetDateTime localTime(OffsetDateTime time) {

        if (time == null) {
            return null;
        }

        return time.atZoneSameInstant(COLOMBO)
                .toOffsetDateTime();
    }

    private DoctorAppointmentResponse toResponse(
            Appointment appointment,
            Session session,
            boolean includeReason) {

        Patient patient = patientRepository
                .findById(appointment.getPatientId())
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Patient record unavailable"));

        String patientName = encryptionService.decrypt(
                patient.getFullNameEncrypted());

        String reason = includeReason
                ? encryptionService.decrypt(
                    appointment.getReasonEncrypted())
                : null;

        long offset =
                (appointment.getAppointmentNumber() - 1L)
                * session.getMinutesPerPatient()
                + session.getDelayMinutes();

        OffsetDateTime estimatedTime =
                localTime(session.getStartsAt())
                    .plusMinutes(offset);

        return new DoctorAppointmentResponse(
                appointment.getAppointmentId(),
                appointment.getSessionId(),
                appointment.getPatientId(),
                patientName,
                appointment.getAppointmentNumber(),
                appointment.getBookingReference(),
                reason,
                appointment.getStatus(),
                appointment.getPaymentStatus(),
                estimatedTime,
                localTime(appointment.getArrivedAt())
        );
    }
}