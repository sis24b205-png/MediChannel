package com.medichannel.backend.controller;

import com.medichannel.backend.dto.RoomRequest;
import com.medichannel.backend.dto.RoomResponse;
import com.medichannel.backend.dto.RoomStatusRequest;

import com.medichannel.backend.service.ManagerRoomService;
import com.medichannel.backend.service.AuditLogService;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;

import org.springframework.data.domain.Page;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.net.UnknownHostException;

@RestController
@RequestMapping("/api/manager/rooms")
public class ManagerRoomController {

    private final ManagerRoomService service;
    private final AuditLogService auditLogService;

    public ManagerRoomController(
            ManagerRoomService service,
            AuditLogService auditLogService) {

        this.service = service;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    public ResponseEntity<Page<RoomResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(service.listRooms(
                        search, active, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<RoomResponse> get(
            @PathVariable Long id) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(service.getRoom(id));
    }

    @PostMapping
    public ResponseEntity<RoomResponse> create(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody RoomRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long managerId = Long.valueOf(jwt.getSubject());

        InetAddress ip = InetAddress.getByName(
                httpRequest.getRemoteAddr());

        try {

            return ResponseEntity.status(HttpStatus.CREATED)
                    .cacheControl(CacheControl.noStore())
                    .body(service.createRoom(
                            managerId, request, ip));

        } catch (ResponseStatusException exception) {

            auditLogService.recordFailure(
                    managerId,
                    "ROOM_CREATE_FAILED",
                    null,
                    null,
                    ip);

            throw exception;
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<RoomResponse> update(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody RoomRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long managerId = Long.valueOf(jwt.getSubject());

        InetAddress ip = InetAddress.getByName(
                httpRequest.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(service.updateRoom(
                            managerId, id, request, ip));

        } catch (ResponseStatusException exception) {

            auditLogService.recordFailure(
                    managerId,
                    "ROOM_UPDATE_FAILED",
                    id > 0 ? "ROOM" : null,
                    id > 0 ? id : null,
                    ip);

            throw exception;
        }
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<RoomResponse> updateStatus(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody RoomStatusRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long managerId = Long.valueOf(jwt.getSubject());

        InetAddress ip = InetAddress.getByName(
                httpRequest.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(service.updateStatus(
                            managerId, id, request, ip));

        } catch (ResponseStatusException exception) {

            auditLogService.recordFailure(
                    managerId,
                    "ROOM_STATUS_UPDATE_FAILED",
                    id > 0 ? "ROOM" : null,
                    id > 0 ? id : null,
                    ip);

            throw exception;
        }
    }
}
