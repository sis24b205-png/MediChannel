package com.medichannel.backend.controller;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.service.ManagerSessionService;
import com.medichannel.backend.service.AuditLogService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/manager/sessions")
public class ManagerSessionController {

    private final ManagerSessionService sessionService;
    private final AuditLogService auditLogService;

    public ManagerSessionController(
            ManagerSessionService sessionService,
            AuditLogService auditLogService) {

        this.sessionService = sessionService;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    public ResponseEntity<Page<SessionResponse>> listSessions(

            @RequestParam(required = false)
            Long doctorId,

            @RequestParam(required = false)
            Long roomId,

            @RequestParam(required = false)
            String status,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date,

            @RequestParam(defaultValue = "0")
            int page,

            @RequestParam(defaultValue = "20")
            int size) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(sessionService.listSessions(
                        doctorId, roomId, status,
                        date, page, size));
    }

    @GetMapping("/{sessionId}")
    public ResponseEntity<SessionResponse> getSession(
            @PathVariable Long sessionId) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(sessionService.getSession(sessionId));
    }

    @PostMapping
    public ResponseEntity<SessionResponse> createSession(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody SessionRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long userId = Long.valueOf(jwt.getSubject());

        InetAddress ip = InetAddress.getByName(
                httpRequest.getRemoteAddr());

        try {

            SessionResponse response =
                    sessionService.createSession(
                            userId, request, ip);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .cacheControl(CacheControl.noStore())
                    .body(response);

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                    userId,
                    "SESSION_CREATE_FAILED",
                    null,
                    null,
                    ip);

            throw ex;
        }
    }

    @PutMapping("/{sessionId}")
    public ResponseEntity<SessionResponse> updateSession(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long sessionId,
            @Valid @RequestBody SessionRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long userId = Long.valueOf(jwt.getSubject());

        InetAddress ip = InetAddress.getByName(
                httpRequest.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(sessionService.updateSession(
                            userId, sessionId, request, ip));

        } catch (ResponseStatusException ex) {

            auditFailure(
                    userId,
                    "SESSION_UPDATE_FAILED",
                    sessionId,
                    ip);

            throw ex;
        }
    }

    @PatchMapping("/{sessionId}/status")
    public ResponseEntity<SessionResponse> updateStatus(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long sessionId,
            @Valid @RequestBody SessionStatusRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long userId = Long.valueOf(jwt.getSubject());

        InetAddress ip = InetAddress.getByName(
                httpRequest.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(sessionService.updateStatus(
                            userId, sessionId, request, ip));

        } catch (ResponseStatusException ex) {

            auditFailure(
                    userId,
                    "SESSION_STATUS_UPDATE_FAILED",
                    sessionId,
                    ip);

            throw ex;
        }
    }

    private void auditFailure(
            Long userId,
            String action,
            Long sessionId,
            InetAddress ip) {

        boolean validId =
                sessionId != null && sessionId > 0;

        auditLogService.recordFailure(
                userId,
                action,
                validId ? "SESSION" : null,
                validId ? sessionId : null,
                ip);
    }
}
