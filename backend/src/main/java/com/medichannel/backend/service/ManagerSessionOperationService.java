package com.medichannel.backend.service;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.dao.DataIntegrityViolationException;

import java.net.InetAddress;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;

@Service
public class ManagerSessionOperationService {

    private final SessionRepository sessionRepository;
    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;


    @org.springframework.beans.factory.annotation.Autowired
    private RealtimeNotificationService realtimeNotificationService;

    private static final ZoneId COLOMBO =
            ZoneId.of("Asia/Colombo");

    private static final Set<String> ACTIVE_APPOINTMENTS =
            Set.of("BOOKED", "ARRIVED", "IN_CONSULTATION");

    public ManagerSessionOperationService(
            SessionRepository sessionRepository,
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            NotificationRepository notificationRepository,
            UserRepository userRepository,
            AuditLogService auditLogService) {

        this.sessionRepository = sessionRepository;
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public SessionResponse delaySession(
            Long managerId,
            Long sessionId,
            SessionDelayRequest request,
            InetAddress ipAddress) {

        validateManager(managerId);

        Session session = lockSession(sessionId);

        if (!Set.of("SCHEDULED", "OPEN")
                .contains(session.getStatus())) {

            throw error(HttpStatus.CONFLICT,
                    "Session cannot be delayed");
        }

        if (session.getDelayMinutes()
                .equals(request.delayMinutes())) {

            return toResponse(session);
        }

        if (!session.getStartsAt()
                .plusMinutes(session.getDelayMinutes())
                .isAfter(OffsetDateTime.now(COLOMBO))) {

            throw error(HttpStatus.CONFLICT,
                    "Session has already started");
        }

        if (!session.getStartsAt()
                .plusMinutes(request.delayMinutes())
                .isAfter(OffsetDateTime.now(COLOMBO))) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid delayed start time");
        }

        session.setDelayMinutes(request.delayMinutes());

        saveSession(session);

        List<Appointment> appointments =
                appointmentRepository
                .findBySessionIdOrderByAppointmentNumber(
                        sessionId);

        for (Appointment appointment : appointments) {

            if (!ACTIVE_APPOINTMENTS.contains(
                    appointment.getStatus())) {
                continue;
            }

            OffsetDateTime estimatedTime =
                    session.getStartsAt()
                    .plusMinutes(
                        (long) (appointment.getAppointmentNumber() - 1)
                        * session.getMinutesPerPatient())
                    .plusMinutes(session.getDelayMinutes())
                    .atZoneSameInstant(COLOMBO)
                    .toOffsetDateTime();

            createNotification(
                    appointment,
                    "SESSION_DELAYED",
                    "Your session delay is now "
                    + session.getDelayMinutes()
                    + " minutes. Updated estimated time: "
                    + estimatedTime);
        }

        realtimeNotificationService.refreshSession(session);
        realtimeNotificationService.refreshUser(managerId);

        auditLogService.record(
                managerId,
                "SESSION_DELAYED",
                "SESSION",
                sessionId,
                "SUCCESS",
                ipAddress);

        return toResponse(session);
    }

    @Transactional
    public SessionResponse cancelSession(
            Long managerId,
            Long sessionId,
            InetAddress ipAddress) {

        validateManager(managerId);

        Session session = lockSession(sessionId);

        if ("CANCELLED".equals(session.getStatus())) {
            return toResponse(session);
        }

        if (!Set.of("SCHEDULED", "OPEN")
                .contains(session.getStatus())) {

            throw error(HttpStatus.CONFLICT,
                    "Session cannot be cancelled");
        }

        List<Appointment> appointments =
                appointmentRepository
                .findBySessionIdOrderByAppointmentNumber(
                        sessionId);

        for (Appointment appointment : appointments) {

            if (Set.of(
                    "IN_CONSULTATION",
                    "COMPLETED",
                    "NO_SHOW")
                    .contains(appointment.getStatus())) {

                throw error(HttpStatus.CONFLICT,
                        "Session contains consultation history");
            }
        }

        session.setStatus("CANCELLED");
        session.setNowServingNumber(null);

        saveSession(session);

        OffsetDateTime cancelledAt =
                OffsetDateTime.now(COLOMBO);

        for (Appointment appointment : appointments) {

            if ("CANCELLED".equals(
                    appointment.getStatus())) {
                continue;
            }

            appointment.setStatus("CANCELLED");
            appointment.setCancelledAt(cancelledAt);

            appointmentRepository.save(appointment);

            createNotification(
                    appointment,
                    "SESSION_CANCELLED",
                    "Your session and appointment have been cancelled.");
        }

        realtimeNotificationService.refreshSession(session);
        realtimeNotificationService.refreshUser(managerId);

        auditLogService.record(
                managerId,
                "SESSION_CANCELLED",
                "SESSION",
                sessionId,
                "SUCCESS",
                ipAddress);

        return toResponse(session);
    }

    private void createNotification(
            Appointment appointment,
            String type,
            String message) {

        Patient patient = patientRepository
                .findById(appointment.getPatientId())
                .orElseThrow(() -> error(
                        HttpStatus.CONFLICT,
                        "Patient record not found"));

        Notification notification = new Notification();

        notification.setRecipientUserId(patient.getUserId());
        notification.setSessionId(appointment.getSessionId());
        notification.setAppointmentId(
                appointment.getAppointmentId());
        notification.setNotificationType(type);
        notification.setMessage(message);

        realtimeNotificationService.refreshUser(
                patient.getUserId());

        notificationRepository.save(notification);
    }

    private void saveSession(Session session) {

        try {
            sessionRepository.saveAndFlush(session);

        } catch (DataIntegrityViolationException ex) {

            Throwable cause = ex;

            while (cause != null) {

                if (cause instanceof SQLException sql) {

                    if ("23P01".equals(sql.getSQLState())) {

                        throw error(HttpStatus.CONFLICT,
                                "Delayed session overlaps another session");
                    }

                    if ("23514".equals(sql.getSQLState())) {

                        throw error(HttpStatus.BAD_REQUEST,
                                "Invalid session data");
                    }
                }

                cause = cause.getCause();
            }

            throw ex;
        }
    }

    private Session lockSession(Long sessionId) {

        if (sessionId == null || sessionId <= 0) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid session ID");
        }

        return sessionRepository.lockById(sessionId)
                .orElseThrow(() -> error(
                        HttpStatus.NOT_FOUND,
                        "Session not found"));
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

    private SessionResponse toResponse(Session session) {

        return new SessionResponse(
                session.getSessionId(),
                session.getDoctorId(),
                session.getRoomId(),
                session.getStartsAt()
                    .atZoneSameInstant(COLOMBO)
                    .toOffsetDateTime(),
                session.getEndsAt()
                    .atZoneSameInstant(COLOMBO)
                    .toOffsetDateTime(),
                session.getSessionType(),
                session.getMaxPatients(),
                session.getMinutesPerPatient(),
                session.getFee(),
                session.getStatus(),
                session.getDelayMinutes(),
                session.getLastIssuedNumber(),
                session.getNowServingNumber());
    }

    private ResponseStatusException error(
            HttpStatus status,
            String message) {

        return new ResponseStatusException(status, message);
    }
}
