package com.medichannel.backend.service;

import com.medichannel.backend.dto.DoctorSessionResponse;
import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.Session;
import com.medichannel.backend.entity.Room;
import com.medichannel.backend.repository.SessionRepository;
import com.medichannel.backend.repository.RoomRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Locale;
import java.util.Set;

@Service
public class DoctorSessionService {

    private static final ZoneId COLOMBO =
            ZoneId.of("Asia/Colombo");

    private static final Set<String> VALID_STATUSES =
            Set.of(
                "SCHEDULED",
                "OPEN",
                "IN_PROGRESS",
                "COMPLETED",
                "CANCELLED"
            );

    private final DoctorProfileService doctorProfileService;
    private final SessionRepository sessionRepository;
    private final RoomRepository roomRepository;

    public DoctorSessionService(
            DoctorProfileService doctorProfileService,
            SessionRepository sessionRepository,
            RoomRepository roomRepository) {

        this.doctorProfileService = doctorProfileService;
        this.sessionRepository = sessionRepository;
        this.roomRepository = roomRepository;
    }

    @Transactional(readOnly = true)
    public Page<DoctorSessionResponse> listOwnSessions(
            Long userId,
            LocalDate date,
            String status,
            int page,
            int size) {

        Doctor doctor =
                doctorProfileService.requireActiveDoctor(userId);

        validatePagination(page, size);

        Specification<Session> specification =
                (root, query, cb) ->
                    cb.equal(
                        root.get("doctorId"),
                        doctor.getDoctorId()
                    );

        if (date != null) {

            OffsetDateTime from = date
                    .atStartOfDay(COLOMBO)
                    .toOffsetDateTime();

            OffsetDateTime to = date
                    .plusDays(1)
                    .atStartOfDay(COLOMBO)
                    .toOffsetDateTime();

            specification = specification.and(
                (root, query, cb) ->
                    cb.and(
                        cb.greaterThanOrEqualTo(
                            root.<OffsetDateTime>get("startsAt"),
                            from),
                        cb.lessThan(
                            root.<OffsetDateTime>get("startsAt"),
                            to)
                    )
            );
        }

        if (status != null && !status.isBlank()) {

            String normalizedStatus =
                    status.trim().toUpperCase(Locale.ROOT);

            if (!VALID_STATUSES.contains(normalizedStatus)) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid session status");
            }

            specification = specification.and(
                (root, query, cb) ->
                    cb.equal(
                        root.get("status"),
                        normalizedStatus)
            );
        }

        PageRequest pageable = PageRequest.of(
                page,
                size,
                Sort.by(
                    Sort.Order.asc("startsAt"),
                    Sort.Order.asc("sessionId")
                )
        );

        return sessionRepository
                .findAll(specification, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<DoctorSessionResponse> listTodaySessions(
            Long userId,
            String status,
            int page,
            int size) {

        return listOwnSessions(
                userId,
                LocalDate.now(COLOMBO),
                status,
                page,
                size);
    }

    @Transactional(readOnly = true)
    public DoctorSessionResponse getOwnSession(
            Long userId,
            Long sessionId) {

        Doctor doctor =
                doctorProfileService.requireActiveDoctor(userId);

        if (sessionId == null || sessionId <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid session ID");
        }

        Session session = sessionRepository
                .findBySessionIdAndDoctorId(
                    sessionId,
                    doctor.getDoctorId())
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Session not found"));

        return toResponse(session);
    }

    private void validatePagination(int page, int size) {

        if (page < 0 || size < 1 || size > 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid pagination");
        }
    }

    private DoctorSessionResponse toResponse(Session session) {

        String roomNumber = null;

        if (session.getRoomId() != null) {

            roomNumber = roomRepository
                    .findById(session.getRoomId())
                    .map(Room::getRoomNumber)
                    .orElse(null);
        }

        OffsetDateTime startsAt = session.getStartsAt()
                .atZoneSameInstant(COLOMBO)
                .toOffsetDateTime();

        OffsetDateTime endsAt = session.getEndsAt()
                .atZoneSameInstant(COLOMBO)
                .toOffsetDateTime();

        int delay = session.getDelayMinutes();

        return new DoctorSessionResponse(
                session.getSessionId(),
                session.getDoctorId(),
                session.getRoomId(),
                roomNumber,
                startsAt,
                endsAt,
                startsAt.plusMinutes(delay),
                endsAt.plusMinutes(delay),
                session.getSessionType(),
                session.getMaxPatients(),
                session.getMinutesPerPatient(),
                session.getFee(),
                session.getStatus(),
                delay,
                session.getLastIssuedNumber(),
                session.getNowServingNumber()
        );
    }
}