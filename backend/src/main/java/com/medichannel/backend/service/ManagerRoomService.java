package com.medichannel.backend.service;

import com.medichannel.backend.dto.RoomRequest;
import com.medichannel.backend.dto.RoomResponse;
import com.medichannel.backend.dto.RoomStatusRequest;

import com.medichannel.backend.entity.Room;
import com.medichannel.backend.entity.User;

import com.medichannel.backend.repository.RoomRepository;
import com.medichannel.backend.repository.SessionRepository;
import com.medichannel.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.net.InetAddress;
import java.time.OffsetDateTime;

@Service
public class ManagerRoomService {

    private final RoomRepository roomRepository;
    private final SessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public ManagerRoomService(
            RoomRepository roomRepository,
            SessionRepository sessionRepository,
            UserRepository userRepository,
            AuditLogService auditLogService) {

        this.roomRepository = roomRepository;
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public Page<RoomResponse> listRooms(
            String search,
            Boolean active,
            int page,
            int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid pagination parameters");
        }

        String keyword = search == null ? "" : search.trim();

        if (keyword.length() > 30) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Search value too long");
        }

        PageRequest pageable = PageRequest.of(
                page,
                size,
                Sort.by("roomId").ascending());

        Page<Room> result;

        if (!keyword.isEmpty() && active != null) {

            result = roomRepository
                    .findByRoomNumberContainingIgnoreCaseAndActive(
                            keyword, active, pageable);

        } else if (!keyword.isEmpty()) {

            result = roomRepository
                    .findByRoomNumberContainingIgnoreCase(
                            keyword, pageable);

        } else if (active != null) {

            result = roomRepository
                    .findByActive(active, pageable);

        } else {

            result = roomRepository.findAll(pageable);
        }

        return result.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public RoomResponse getRoom(Long id) {

        validateId(id);

        Room room = roomRepository
                .findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Room not found"));

        return toResponse(room);
    }

    @Transactional
    public RoomResponse createRoom(
            Long managerUserId,
            RoomRequest request,
            InetAddress ipAddress) {

        validateManager(managerUserId);

        String name = request.roomNumber().trim();

        if (roomRepository.existsByRoomNumberIgnoreCase(name)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Room number already exists");
        }

        Room room = new Room();

        room.setRoomNumber(name);
        room.setDescription(
                normaliseDescription(request.description()));
        room.setActive(true);

        saveRoom(room);

        auditLogService.record(
                managerUserId,
                "ROOM_CREATED",
                "ROOM",
                room.getRoomId(),
                "SUCCESS",
                ipAddress);

        return toResponse(room);
    }

    @Transactional
    public RoomResponse updateRoom(
            Long managerUserId,
            Long id,
            RoomRequest request,
            InetAddress ipAddress) {

        validateManager(managerUserId);

        Room room = findLocked(id);

        String name = request.roomNumber().trim();

        if (roomRepository
                .existsByRoomNumberIgnoreCaseAndRoomIdNot(
                        name, id)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Room number already exists");
        }

        room.setRoomNumber(name);
        room.setDescription(
                normaliseDescription(request.description()));

        saveRoom(room);

        auditLogService.record(
                managerUserId,
                "ROOM_UPDATED",
                "ROOM",
                id,
                "SUCCESS",
                ipAddress);

        return toResponse(room);
    }

    @Transactional
    public RoomResponse updateStatus(
            Long managerUserId,
            Long id,
            RoomStatusRequest request,
            InetAddress ipAddress) {

        validateManager(managerUserId);

        Room room = findLocked(id);

        boolean newStatus = request.active();

        if (room.isActive() == newStatus) {
            return toResponse(room);
        }

        if (!newStatus && sessionRepository
                .existsByRoomIdAndStatusIn(id, java.util.List.of("SCHEDULED", "OPEN", "IN_PROGRESS"))) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Room has scheduled or ongoing sessions");
        }

        room.setActive(newStatus);

        saveRoom(room);

        auditLogService.record(
                managerUserId,
                newStatus
                        ? "ROOM_ACTIVATED"
                        : "ROOM_DEACTIVATED",
                "ROOM",
                id,
                "SUCCESS",
                ipAddress);

        return toResponse(room);
    }

    private Room findLocked(Long id) {

        validateId(id);

        return roomRepository
                .findOneByRoomId(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Room not found"));
    }

    private void validateId(Long id) {

        if (id == null || id <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid room ID");
        }
    }

    private void saveRoom(
            Room room) {

        try {

            roomRepository.saveAndFlush(room);

        } catch (DataIntegrityViolationException exception) {

            Throwable cause = exception.getMostSpecificCause();

            if (cause instanceof java.sql.SQLException sqlException
                    && "23505".equals(sqlException.getSQLState())) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Room number already exists");
            }

            throw exception;
        }
    }

    private void validateManager(Long managerUserId) {

        User manager = userRepository
                .findOneByUserId(managerUserId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid account"));

        if (!manager.isActive()
                || (manager.getLockedUntil() != null
                && manager.getLockedUntil()
                        .isAfter(OffsetDateTime.now()))) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Account unavailable");
        }

        if (!"MANAGER".equals(manager.getRole())
                || manager.isMustChangePassword()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Manager access denied");
        }
    }

    private String normaliseDescription(String description) {

        return description == null || description.isBlank()
                ? null
                : description.trim();
    }

    private RoomResponse toResponse(
            Room room) {

        return new RoomResponse(
                room.getRoomId(),
                room.getRoomNumber(),
                room.getDescription(),
                room.isActive());
    }
}
