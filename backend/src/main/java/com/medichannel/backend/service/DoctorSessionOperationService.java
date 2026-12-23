package com.medichannel.backend.service;

import com.medichannel.backend.dto.DoctorSessionStartResponse;

import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.Session;
import com.medichannel.backend.entity.User;
import com.medichannel.backend.entity.Room;

import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.SessionRepository;
import com.medichannel.backend.repository.UserRepository;
import com.medichannel.backend.repository.RoomRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.time.OffsetDateTime;
import java.time.ZoneId;

@Service
public class DoctorSessionOperationService {


    @org.springframework.beans.factory.annotation.Autowired
    private RealtimeNotificationService realtimeNotificationService;

    private static final ZoneId COLOMBO =
            ZoneId.of("Asia/Colombo");

    private final DoctorRepository doctorRepository;
    private final SessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final RoomRepository roomRepository;
    private final AuditLogService auditLogService;

    public DoctorSessionOperationService(
            DoctorRepository doctorRepository,
            SessionRepository sessionRepository,
            UserRepository userRepository,
            RoomRepository roomRepository,
            AuditLogService auditLogService) {

        this.doctorRepository = doctorRepository;
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
        this.roomRepository = roomRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public DoctorSessionStartResponse startSession(
            Long userId,
            Long sessionId,
            InetAddress ipAddress) {

        validateId(sessionId);

        User user = userRepository
                .findOneByUserId(userId)
                .orElseThrow(() -> error(
                    HttpStatus.FORBIDDEN,
                    "Access denied"));

        validateDoctorAccount(user);

        Doctor doctor = doctorRepository
                .findByUserId(userId)
                .orElseThrow(() -> error(
                    HttpStatus.FORBIDDEN,
                    "Doctor profile not found"));

        Session session = sessionRepository
                .lockOwnedSession(
                    sessionId,
                    doctor.getDoctorId())
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Session not found"));

        Doctor lockedDoctor = doctorRepository
                .findOneByDoctorId(doctor.getDoctorId())
                .orElseThrow(() -> error(
                    HttpStatus.FORBIDDEN,
                    "Doctor profile not found"));

        if (!lockedDoctor.isActive()
                || !userId.equals(
                    lockedDoctor.getUserId())) {

            throw error(
                    HttpStatus.FORBIDDEN,
                    "Doctor is not active");
        }

        if ("IN_PROGRESS".equals(session.getStatus())) {

            return toResponse(
                    session,
                    true,
                    "Session is already in progress");
        }

        if (!"OPEN".equals(session.getStatus())) {

            throw error(
                    HttpStatus.CONFLICT,
                    "Only open sessions can be started");
        }

        OffsetDateTime now =
                OffsetDateTime.now(COLOMBO);

        OffsetDateTime effectiveStart =
                session.getStartsAt()
                    .plusMinutes(
                        session.getDelayMinutes());

        OffsetDateTime effectiveEnd =
                session.getEndsAt()
                    .plusMinutes(
                        session.getDelayMinutes());

        if (now.isBefore(effectiveStart)) {

            throw error(
                    HttpStatus.CONFLICT,
                    "Session start time has not arrived");
        }

        if (!now.isBefore(effectiveEnd)) {

            throw error(
                    HttpStatus.CONFLICT,
                    "Session time has expired");
        }

        if (sessionRepository
                .existsByDoctorIdAndStatusAndSessionIdNot(
                    lockedDoctor.getDoctorId(),
                    "IN_PROGRESS",
                    sessionId)) {

            throw error(
                    HttpStatus.CONFLICT,
                    "Doctor already has an active session");
        }

        validateRoom(session);

        if (session.getNowServingNumber() != null) {

            throw error(
                    HttpStatus.CONFLICT,
                    "Invalid initial queue state");
        }

        session.setStatus("IN_PROGRESS");

        Session saved =
                sessionRepository.saveAndFlush(session);

        auditLogService.record(
                userId,
                "DOCTOR_SESSION_STARTED",
                "SESSION",
                sessionId,
                "SUCCESS",
                ipAddress);

        realtimeNotificationService.refreshSession(saved);

        return toResponse(
                saved,
                false,
                "Session started successfully");
    }

    private void validateDoctorAccount(User user) {

        if (!user.isActive()
                || !"DOCTOR".equals(user.getRole())
                || user.isMustChangePassword()
                || (user.getLockedUntil() != null
                    && user.getLockedUntil()
                        .isAfter(OffsetDateTime.now()))) {

            throw error(
                    HttpStatus.FORBIDDEN,
                    "Access denied");
        }
    }

    private void validateRoom(Session session) {

        if ("PHYSICAL".equals(
                session.getSessionType())) {

            if (session.getRoomId() == null) {

                throw error(
                        HttpStatus.CONFLICT,
                        "Physical session requires a room");
            }

            Room room = roomRepository
                    .findOneByRoomId(session.getRoomId())
                    .orElseThrow(() -> error(
                        HttpStatus.CONFLICT,
                        "Room not found"));

            if (!room.isActive()) {

                throw error(
                        HttpStatus.CONFLICT,
                        "Room is not active");
            }

        } else if ("ONLINE".equals(
                session.getSessionType())) {

            if (session.getRoomId() != null) {

                throw error(
                        HttpStatus.CONFLICT,
                        "Online session must not have a room");
            }

        } else {

            throw error(
                    HttpStatus.CONFLICT,
                    "Invalid session type");
        }
    }

    private void validateId(Long sessionId) {

        if (sessionId == null || sessionId <= 0) {

            throw error(
                    HttpStatus.BAD_REQUEST,
                    "Invalid session ID");
        }
    }

    private OffsetDateTime localTime(
            OffsetDateTime time) {

        return time.atZoneSameInstant(COLOMBO)
                .toOffsetDateTime();
    }

    private DoctorSessionStartResponse toResponse(
            Session session,
            boolean alreadyStarted,
            String message) {

        return new DoctorSessionStartResponse(
                session.getSessionId(),
                session.getDoctorId(),
                session.getSessionType(),
                session.getStatus(),
                localTime(session.getStartsAt())
                    .plusMinutes(
                        session.getDelayMinutes()),
                localTime(session.getEndsAt())
                    .plusMinutes(
                        session.getDelayMinutes()),
                session.getDelayMinutes(),
                session.getNowServingNumber(),
                session.getLastIssuedNumber(),
                alreadyStarted,
                message);
    }

    private ResponseStatusException error(
            HttpStatus status,
            String message) {

        return new ResponseStatusException(
                status,
                message);
    }

    @org.springframework.beans.factory.annotation.Autowired
    private com.medichannel.backend.repository.AppointmentRepository
            appointmentRepository;

    @org.springframework.beans.factory.annotation.Autowired
    private com.medichannel.backend.repository.ConsultationRepository
            consultationRepository;

    @Transactional
    public com.medichannel.backend.dto.DoctorCallNextResponse
            callNextPatient(
                Long userId,
                Long sessionId,
                InetAddress ipAddress) {

        validateId(sessionId);

        User user = userRepository
                .findOneByUserId(userId)
                .orElseThrow(() -> error(
                    HttpStatus.FORBIDDEN,
                    "Access denied"));

        validateDoctorAccount(user);

        Doctor doctor = doctorRepository
                .findByUserId(userId)
                .orElseThrow(() -> error(
                    HttpStatus.FORBIDDEN,
                    "Doctor profile not found"));

        Session session = sessionRepository
                .lockOwnedSession(
                    sessionId,
                    doctor.getDoctorId())
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Session not found"));

        Doctor lockedDoctor = doctorRepository
                .findOneByDoctorId(doctor.getDoctorId())
                .orElseThrow(() -> error(
                    HttpStatus.FORBIDDEN,
                    "Doctor profile not found"));

        if (!lockedDoctor.isActive()
                || !userId.equals(
                    lockedDoctor.getUserId())) {

            throw error(
                    HttpStatus.FORBIDDEN,
                    "Doctor is not active");
        }

        if (!"IN_PROGRESS".equals(
                session.getStatus())) {

            throw error(
                    HttpStatus.CONFLICT,
                    "Session is not in progress");
        }

        validateRoom(session);

        java.util.List<
            com.medichannel.backend.entity.Appointment>
                appointments =
                    appointmentRepository
                        .lockSessionAppointments(sessionId);

        boolean consultationInProgress =
                appointments.stream()
                    .anyMatch(a ->
                        "IN_CONSULTATION".equals(
                            a.getStatus()));

        if (consultationInProgress) {

            throw error(
                    HttpStatus.CONFLICT,
                    "A consultation is already in progress");
        }

        String eligibleStatus;

        if ("PHYSICAL".equals(
                session.getSessionType())) {

            eligibleStatus = "ARRIVED";

        } else if ("ONLINE".equals(
                session.getSessionType())) {

            eligibleStatus = "BOOKED";

        } else {

            throw error(
                    HttpStatus.CONFLICT,
                    "Invalid session type");
        }

        var nextAppointment = appointments.stream()
                .filter(a ->
                    eligibleStatus.equals(
                        a.getStatus()))
                .findFirst();

        if (nextAppointment.isEmpty()) {

            return new com.medichannel.backend.dto
                    .DoctorCallNextResponse(
                        sessionId,
                        lockedDoctor.getDoctorId(),
                        null,
                        null,
                        null,
                        null,
                        null,
                        session.getSessionType(),
                        session.getStatus(),
                        null,
                        null,
                        session.getNowServingNumber(),
                        false,
                        "No eligible patients in queue");
        }

        var appointment = nextAppointment.get();

        if (appointment.getAppointmentNumber()
                > session.getLastIssuedNumber()) {

            throw error(
                    HttpStatus.CONFLICT,
                    "Invalid appointment queue number");
        }

        if (consultationRepository
                .findByAppointmentId(
                    appointment.getAppointmentId())
                .isPresent()) {

            throw error(
                    HttpStatus.CONFLICT,
                    "Consultation already exists");
        }

        appointment.setStatus("IN_CONSULTATION");

        session.setNowServingNumber(
                appointment.getAppointmentNumber());

        appointmentRepository.saveAndFlush(
                appointment);

        sessionRepository.saveAndFlush(session);

        var consultation =
                new com.medichannel.backend.entity
                    .Consultation();

        consultation.setAppointmentId(
                appointment.getAppointmentId());

        var savedConsultation =
                consultationRepository
                    .saveAndFlush(consultation);

        auditLogService.record(
                userId,
                "DOCTOR_PATIENT_CALLED",
                "APPOINTMENT",
                appointment.getAppointmentId(),
                "SUCCESS",
                ipAddress);

        realtimeNotificationService.patientCalled(
                session, appointment);

        return new com.medichannel.backend.dto
                .DoctorCallNextResponse(
                    sessionId,
                    lockedDoctor.getDoctorId(),
                    appointment.getAppointmentId(),
                    appointment.getPatientId(),
                    savedConsultation.getConsultationId(),
                    appointment.getAppointmentNumber(),
                    appointment.getBookingReference(),
                    session.getSessionType(),
                    session.getStatus(),
                    appointment.getStatus(),
                    appointment.getPaymentStatus(),
                    session.getNowServingNumber(),
                    true,
                    "Next patient called successfully");
    }


    @Transactional
    public com.medichannel.backend.dto.DoctorSessionEndResponse
            endSession(
                Long userId,
                Long sessionId,
                InetAddress ipAddress) {

        validateId(sessionId);

        User user = userRepository
                .findOneByUserId(userId)
                .orElseThrow(() -> error(
                    HttpStatus.FORBIDDEN,
                    "Access denied"));

        validateDoctorAccount(user);

        Doctor doctor = doctorRepository
                .findByUserId(userId)
                .orElseThrow(() -> error(
                    HttpStatus.FORBIDDEN,
                    "Doctor profile not found"));

        Session session = sessionRepository
                .lockOwnedSession(
                    sessionId,
                    doctor.getDoctorId())
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Session not found"));

        Doctor lockedDoctor = doctorRepository
                .findOneByDoctorId(doctor.getDoctorId())
                .orElseThrow(() -> error(
                    HttpStatus.FORBIDDEN,
                    "Doctor profile not found"));

        if (!lockedDoctor.isActive()
                || !userId.equals(
                    lockedDoctor.getUserId())) {

            throw error(
                    HttpStatus.FORBIDDEN,
                    "Doctor is not active");
        }

        if (!"IN_PROGRESS".equals(session.getStatus())
                && !"COMPLETED".equals(session.getStatus())) {

            throw error(
                    HttpStatus.CONFLICT,
                    "Only active sessions can be ended");
        }

        var appointments = appointmentRepository
                .lockSessionAppointments(sessionId);

        long completed = appointments.stream()
                .filter(a -> "COMPLETED".equals(a.getStatus()))
                .count();

        long noShow = appointments.stream()
                .filter(a -> "NO_SHOW".equals(a.getStatus()))
                .count();

        long cancelled = appointments.stream()
                .filter(a -> "CANCELLED".equals(a.getStatus()))
                .count();

        if (appointments.size()
                != completed + noShow + cancelled) {

            throw error(
                    HttpStatus.CONFLICT,
                    "Unresolved appointments remain");
        }

        if (session.getNowServingNumber() != null) {

            throw error(
                    HttpStatus.CONFLICT,
                    "An active queue number remains");
        }

        for (var appointment : appointments) {

            var consultation = consultationRepository
                    .findByAppointmentId(
                        appointment.getAppointmentId());

            if (consultation.isPresent()
                    && consultation.get().getEndedAt() == null) {

                throw error(
                        HttpStatus.CONFLICT,
                        "An unfinished consultation remains");
            }

            if ("COMPLETED".equals(appointment.getStatus())
                    && consultation.isEmpty()) {

                throw error(
                        HttpStatus.CONFLICT,
                        "Completed consultation record missing");
            }
        }

        boolean alreadyEnded =
                "COMPLETED".equals(session.getStatus());

        if (!alreadyEnded) {

            session.setStatus("COMPLETED");
            session.setNowServingNumber(null);

            sessionRepository.saveAndFlush(session);

            auditLogService.record(
                    userId,
                    "DOCTOR_SESSION_ENDED",
                    "SESSION",
                    sessionId,
                    "SUCCESS",
                    ipAddress);
        }

        if (!alreadyEnded) {
            realtimeNotificationService.refreshSession(session);
        }

        return new com.medichannel.backend.dto
                .DoctorSessionEndResponse(
                    session.getSessionId(),
                    lockedDoctor.getDoctorId(),
                    session.getSessionType(),
                    session.getStatus(),
                    session.getNowServingNumber(),
                    session.getLastIssuedNumber(),
                    appointments.size(),
                    completed,
                    noShow,
                    cancelled,
                    alreadyEnded,
                    alreadyEnded
                        ? "Session is already completed"
                        : "Session ended successfully");
    }
}