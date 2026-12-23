package com.medichannel.backend.service;

import com.medichannel.backend.dto.ReceptionAppointmentResponse;
import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.net.InetAddress;
import java.time.*;
import java.util.*;

@Service
public class ManagerReceptionService {

    private static final ZoneId COLOMBO =
            ZoneId.of("Asia/Colombo");

    private final AppointmentRepository appointmentRepository;
    private final SessionRepository sessionRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;
    private final EncryptionService encryptionService;
    private final AuditLogService auditLogService;

    public ManagerReceptionService(
            AppointmentRepository appointmentRepository,
            SessionRepository sessionRepository,
            PatientRepository patientRepository,
            DoctorRepository doctorRepository,
            UserRepository userRepository,
            EncryptionService encryptionService,
            AuditLogService auditLogService) {

        this.appointmentRepository = appointmentRepository;
        this.sessionRepository = sessionRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.userRepository = userRepository;
        this.encryptionService = encryptionService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<ReceptionAppointmentResponse> listToday(
            String search) {

        String keyword = search == null
                ? ""
                : search.trim().toLowerCase(Locale.ROOT);

        if (keyword.length() > 150) {
            throw error(HttpStatus.BAD_REQUEST,
                    "Search is too long");
        }

        LocalDate today = LocalDate.now(COLOMBO);

        List<Session> sessions =
                sessionRepository.findAll(
                    (root, query, cb) -> cb.and(
                        cb.greaterThanOrEqualTo(
                            root.<OffsetDateTime>get("startsAt"),
                            today.atStartOfDay(COLOMBO)
                                .toOffsetDateTime()
                                .minusMinutes(1440)),
                        cb.lessThan(
                            root.<OffsetDateTime>get("startsAt"),
                            today.plusDays(1)
                                .atStartOfDay(COLOMBO)
                                .toOffsetDateTime())
                    ))
                .stream()
                .filter(s -> effectiveDate(s).equals(today))
                .toList();

        if (sessions.isEmpty()) {
            return List.of();
        }

        Map<Long, Session> sessionMap = new HashMap<>();

        for (Session session : sessions) {
            sessionMap.put(session.getSessionId(), session);
        }

        List<Appointment> appointments =
                appointmentRepository
                    .findBySessionIdInOrderBySessionIdAscAppointmentNumberAsc(
                        new ArrayList<>(sessionMap.keySet()));

        List<ReceptionAppointmentResponse> results =
                new ArrayList<>();

        for (Appointment appointment : appointments) {

            ReceptionAppointmentResponse response =
                    toResponse(
                        appointment,
                        sessionMap.get(appointment.getSessionId()));

            if (keyword.isEmpty()
                    || response.patientName()
                        .toLowerCase(Locale.ROOT).contains(keyword)
                    || response.bookingReference()
                        .toLowerCase(Locale.ROOT).contains(keyword)
                    || response.appointmentNumber()
                        .toString().equals(keyword)) {

                results.add(response);
            }
        }

        return results;
    }

    @Transactional
    public ReceptionAppointmentResponse checkIn(
            Long managerId,
            Long appointmentId,
            InetAddress ipAddress) {

        validateManager(managerId);

        if (appointmentId == null || appointmentId <= 0) {
            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid appointment ID");
        }

        Appointment initial = appointmentRepository
                .findById(appointmentId)
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Appointment not found"));

        Session session = sessionRepository
                .lockById(initial.getSessionId())
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Session not found"));

        Appointment appointment = appointmentRepository
                .lockAppointmentById(appointmentId)
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Appointment not found"));

        if (!session.getSessionId()
                .equals(appointment.getSessionId())) {

            throw error(HttpStatus.CONFLICT,
                    "Appointment session changed");
        }

        if (!"PHYSICAL".equals(session.getSessionType())) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Only physical appointments can check in");
        }

        if (!effectiveDate(session)
                .equals(LocalDate.now(COLOMBO))) {

            throw error(HttpStatus.CONFLICT,
                    "Appointment is not scheduled for today");
        }

        if (!Set.of("OPEN", "IN_PROGRESS")
                .contains(session.getStatus())) {

            throw error(HttpStatus.CONFLICT,
                    "Session is not accepting arrivals");
        }

        OffsetDateTime now = OffsetDateTime.now(COLOMBO);

        if (!now.isBefore(session.getEndsAt()
                .plusMinutes(session.getDelayMinutes()))) {

            throw error(HttpStatus.CONFLICT,
                    "Session has ended");
        }

        if ("ARRIVED".equals(appointment.getStatus())) {
            return toResponse(appointment, session);
        }

        if (!"BOOKED".equals(appointment.getStatus())) {

            throw error(HttpStatus.CONFLICT,
                    "Appointment cannot be checked in");
        }

        appointment.setStatus("ARRIVED");
        appointment.setArrivedAt(now);

        appointmentRepository.saveAndFlush(appointment);

        auditLogService.record(
                managerId,
                "PATIENT_CHECKED_IN",
                "APPOINTMENT",
                appointmentId,
                "SUCCESS",
                ipAddress);

        return toResponse(appointment, session);
    }

    private LocalDate effectiveDate(Session session) {

        return session.getStartsAt()
                .plusMinutes(session.getDelayMinutes())
                .atZoneSameInstant(COLOMBO)
                .toLocalDate();
    }

    private ReceptionAppointmentResponse toResponse(
            Appointment appointment,
            Session session) {

        Patient patient = patientRepository
                .findById(appointment.getPatientId())
                .orElseThrow(() -> error(
                    HttpStatus.CONFLICT,
                    "Patient record not found"));

        Doctor doctor = doctorRepository
                .findById(session.getDoctorId())
                .orElseThrow(() -> error(
                    HttpStatus.CONFLICT,
                    "Doctor record not found"));

        String patientName = encryptionService.decrypt(
                patient.getFullNameEncrypted());

        OffsetDateTime estimatedTime =
                session.getStartsAt()
                    .plusMinutes(
                        (long) (appointment.getAppointmentNumber() - 1)
                        * session.getMinutesPerPatient())
                    .plusMinutes(session.getDelayMinutes())
                    .atZoneSameInstant(COLOMBO)
                    .toOffsetDateTime();

        return new ReceptionAppointmentResponse(
                appointment.getAppointmentId(),
                appointment.getSessionId(),
                appointment.getPatientId(),
                patientName,
                session.getDoctorId(),
                doctor.getFullName(),
                session.getRoomId(),
                appointment.getAppointmentNumber(),
                appointment.getBookingReference(),
                session.getSessionType(),
                appointment.getStatus(),
                appointment.getPaymentStatus(),
                appointment.getBookedFee(),
                estimatedTime,
                appointment.getArrivedAt());
    }

    private void validateManager(Long userId) {

        User user = userRepository.findOneByUserId(userId)
                .orElseThrow(() -> error(
                    HttpStatus.FORBIDDEN,
                    "Access denied"));

        if (!user.isActive()
                || !"MANAGER".equals(user.getRole())
                || user.isMustChangePassword()
                || (user.getLockedUntil() != null
                    && user.getLockedUntil()
                        .isAfter(OffsetDateTime.now()))) {

            throw error(HttpStatus.FORBIDDEN,
                    "Access denied");
        }
    }

    private ResponseStatusException error(
            HttpStatus status,
            String message) {

        return new ResponseStatusException(status, message);
    }
}
