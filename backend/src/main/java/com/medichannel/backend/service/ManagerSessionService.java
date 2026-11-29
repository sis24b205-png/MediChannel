package com.medichannel.backend.service;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;

import java.net.InetAddress;
import java.sql.SQLException;
import java.time.*;
import java.util.Set;

@Service
public class ManagerSessionService {

    private final SessionRepository sessionRepository;
    private final DoctorRepository doctorRepository;
    private final RoomRepository roomRepository;
    private final AppointmentRepository appointmentRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    private static final ZoneId COLOMBO =
            ZoneId.of("Asia/Colombo");

    private static final Set<String> STATUSES = Set.of(
            "SCHEDULED", "OPEN", "IN_PROGRESS",
            "COMPLETED", "CANCELLED");

    public ManagerSessionService(
            SessionRepository sessionRepository,
            DoctorRepository doctorRepository,
            RoomRepository roomRepository,
            AppointmentRepository appointmentRepository,
            UserRepository userRepository,
            AuditLogService auditLogService) {

        this.sessionRepository = sessionRepository;
        this.doctorRepository = doctorRepository;
        this.roomRepository = roomRepository;
        this.appointmentRepository = appointmentRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public Page<SessionResponse> listSessions(
            Long doctorId,
            Long roomId,
            String status,
            LocalDate date,
            int page,
            int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid pagination");
        }

        if ((doctorId != null && doctorId <= 0)
                || (roomId != null && roomId <= 0)) {
            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid filter ID");
        }

        if (status != null && !STATUSES.contains(status)) {
            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid session status");
        }

        Specification<Session> spec =
                (root, query, cb) -> cb.conjunction();

        if (doctorId != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("doctorId"), doctorId));
        }

        if (roomId != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("roomId"), roomId));
        }

        if (status != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("status"), status));
        }

        if (date != null) {

            OffsetDateTime from =
                    date.atStartOfDay(COLOMBO)
                            .toOffsetDateTime();

            OffsetDateTime to =
                    date.plusDays(1)
                            .atStartOfDay(COLOMBO)
                            .toOffsetDateTime();

            spec = spec.and((root, query, cb) ->
                    cb.and(
                        cb.greaterThanOrEqualTo(
                            root.<OffsetDateTime>get("startsAt"),
                            from),
                        cb.lessThan(
                            root.<OffsetDateTime>get("startsAt"),
                            to)
                    ));
        }

        Pageable pageable = PageRequest.of(
                page, size,
                Sort.by("startsAt", "sessionId").ascending());

        return sessionRepository.findAll(spec, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public SessionResponse getSession(Long sessionId) {

        validateId(sessionId);

        return sessionRepository.findById(sessionId)
                .map(this::toResponse)
                .orElseThrow(() -> error(
                        HttpStatus.NOT_FOUND,
                        "Session not found"));
    }

    @Transactional
    public SessionResponse createSession(
            Long managerUserId,
            SessionRequest request,
            InetAddress ipAddress) {

        validateManager(managerUserId);
        validateRequest(request);

        validateResources(
                request.doctorId(),
                request.roomId(),
                request.sessionType());

        Session session = new Session();

        applyRequest(session, request);

        session.setStatus("SCHEDULED");
        session.setDelayMinutes(0);
        session.setLastIssuedNumber(0);
        session.setNowServingNumber(null);

        Session saved = saveSession(session);

        auditLogService.record(
                managerUserId,
                "SESSION_CREATED",
                "SESSION",
                saved.getSessionId(),
                "SUCCESS",
                ipAddress);

        return toResponse(saved);
    }

    @Transactional
    public SessionResponse updateSession(
            Long managerUserId,
            Long sessionId,
            SessionRequest request,
            InetAddress ipAddress) {

        validateManager(managerUserId);
        validateId(sessionId);

        Session session = lockSession(sessionId);

        validateEditable(session);
        validateRequest(request);

        validateResources(
                request.doctorId(),
                request.roomId(),
                request.sessionType());

        if ("OPEN".equals(session.getStatus())) {
            validateBookingDeadline(
                    request.startsAt(),
                    request.sessionType());
        }

        applyRequest(session, request);

        Session saved = saveSession(session);

        auditLogService.record(
                managerUserId,
                "SESSION_UPDATED",
                "SESSION",
                sessionId,
                "SUCCESS",
                ipAddress);

        return toResponse(saved);
    }

    @Transactional
    public SessionResponse updateStatus(
            Long managerUserId,
            Long sessionId,
            SessionStatusRequest request,
            InetAddress ipAddress) {

        validateManager(managerUserId);
        validateId(sessionId);

        Session session = lockSession(sessionId);

        if (!Set.of("SCHEDULED", "OPEN")
                .contains(session.getStatus())) {

            throw error(HttpStatus.CONFLICT,
                    "Session status cannot be changed");
        }

        if (session.getStatus().equals(request.status())) {
            return toResponse(session);
        }

        validateEditable(session);

        if ("OPEN".equals(request.status())) {

            validateResources(
                    session.getDoctorId(),
                    session.getRoomId(),
                    session.getSessionType());

            validateBookingDeadline(
                    session.getStartsAt(),
                    session.getSessionType());
        }

        session.setStatus(request.status());

        Session saved = saveSession(session);

        auditLogService.record(
                managerUserId,
                "OPEN".equals(request.status())
                        ? "SESSION_OPENED"
                        : "SESSION_SCHEDULED",
                "SESSION",
                sessionId,
                "SUCCESS",
                ipAddress);

        return toResponse(saved);
    }

    private void validateRequest(SessionRequest request) {

        OffsetDateTime now = OffsetDateTime.now(COLOMBO);

        if (!request.startsAt().isAfter(now)) {
            throw error(HttpStatus.BAD_REQUEST,
                    "Session must start in the future");
        }

        if (!request.endsAt().isAfter(request.startsAt())) {
            throw error(HttpStatus.BAD_REQUEST,
                    "End time must be after start time");
        }

        if ("PHYSICAL".equals(request.sessionType())
                && request.roomId() == null) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Physical session requires a room");
        }

        if ("ONLINE".equals(request.sessionType())
                && request.roomId() != null) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Online session must not have a room");
        }

        long requiredMinutes =
                (long) request.maxPatients()
                * request.minutesPerPatient();

        long availableMinutes = Duration.between(
                request.startsAt(),
                request.endsAt()).toMinutes();

        if (availableMinutes < requiredMinutes) {
            throw error(HttpStatus.BAD_REQUEST,
                    "Session duration is insufficient");
        }
    }

    private void validateResources(
            Long doctorId,
            Long roomId,
            String sessionType) {

        Doctor doctor = doctorRepository
                .findOneByDoctorId(doctorId)
                .orElseThrow(() -> error(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found"));

        User doctorUser = userRepository
                .findById(doctor.getUserId())
                .orElseThrow(() -> error(
                        HttpStatus.NOT_FOUND,
                        "Doctor account not found"));

        if (!doctor.isActive()
                || !doctorUser.isActive()
                || !"DOCTOR".equals(doctorUser.getRole())) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Doctor is not active");
        }

        if ("PHYSICAL".equals(sessionType)) {

            if (roomId == null) {
                throw error(HttpStatus.BAD_REQUEST,
                        "Room is required");
            }

            Room room = roomRepository
                    .findOneByRoomId(roomId)
                    .orElseThrow(() -> error(
                            HttpStatus.NOT_FOUND,
                            "Room not found"));

            if (!room.isActive()) {
                throw error(HttpStatus.BAD_REQUEST,
                        "Room is not active");
            }
        }

        if ("ONLINE".equals(sessionType) && roomId != null) {
            throw error(HttpStatus.BAD_REQUEST,
                    "Online session cannot have a room");
        }
    }

    private void validateEditable(Session session) {

        if (!Set.of("SCHEDULED", "OPEN")
                .contains(session.getStatus())) {

            throw error(HttpStatus.CONFLICT,
                    "Session cannot be edited");
        }

        if (!session.getStartsAt()
                .isAfter(OffsetDateTime.now(COLOMBO))) {

            throw error(HttpStatus.CONFLICT,
                    "Session has already started");
        }

        if (session.getLastIssuedNumber() > 0
                || appointmentRepository.existsBySessionId(
                        session.getSessionId())) {

            throw error(HttpStatus.CONFLICT,
                    "Session already has appointment history");
        }

        if (session.getDelayMinutes() != 0) {
            throw error(HttpStatus.CONFLICT,
                    "Delayed session cannot be edited here");
        }
    }

    private void validateBookingDeadline(
            OffsetDateTime startsAt,
            String sessionType) {

        long closingMinutes =
                "PHYSICAL".equals(sessionType) ? 60 : 30;

        OffsetDateTime deadline =
                startsAt.minusMinutes(closingMinutes);

        if (!OffsetDateTime.now(COLOMBO)
                .isBefore(deadline)) {

            throw error(HttpStatus.CONFLICT,
                    "Booking deadline has passed");
        }
    }

    private void applyRequest(
            Session session,
            SessionRequest request) {

        session.setDoctorId(request.doctorId());
        session.setRoomId(request.roomId());

        session.setStartsAt(
                request.startsAt()
                        .atZoneSameInstant(COLOMBO)
                        .toOffsetDateTime());

        session.setEndsAt(
                request.endsAt()
                        .atZoneSameInstant(COLOMBO)
                        .toOffsetDateTime());

        session.setSessionType(request.sessionType());
        session.setMaxPatients(request.maxPatients());
        session.setMinutesPerPatient(
                request.minutesPerPatient());

        session.setFee(request.fee());
    }

    private Session saveSession(Session session) {

        try {
            return sessionRepository.saveAndFlush(session);

        } catch (DataIntegrityViolationException ex) {

            Throwable cause = ex;

            while (cause != null) {

                if (cause instanceof SQLException sql) {

                    if ("23P01".equals(sql.getSQLState())) {
                        throw error(HttpStatus.CONFLICT,
                                "Doctor or room session overlaps");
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

    private void validateId(Long id) {

        if (id == null || id <= 0) {
            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid session ID");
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
