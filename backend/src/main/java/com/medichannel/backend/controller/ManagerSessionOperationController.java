package com.medichannel.backend.controller;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.service.*;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.net.UnknownHostException;

@RestController
@RequestMapping("/api/manager/sessions")
public class ManagerSessionOperationController {

    private final ManagerSessionOperationService service;
    private final AuditLogService auditLogService;

    public ManagerSessionOperationController(
            ManagerSessionOperationService service,
            AuditLogService auditLogService) {

        this.service = service;
        this.auditLogService = auditLogService;
    }

    @PatchMapping("/{sessionId}/delay")
    public ResponseEntity<SessionResponse> delaySession(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long sessionId,
            @Valid @RequestBody SessionDelayRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long userId = Long.valueOf(jwt.getSubject());

        InetAddress ip = InetAddress.getByName(
                httpRequest.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(service.delaySession(
                            userId, sessionId, request, ip));

        } catch (ResponseStatusException ex) {

            auditFailure(userId,
                    "SESSION_DELAY_FAILED",
                    sessionId, ip);

            throw ex;
        }
    }

    @PostMapping("/{sessionId}/cancel")
    public ResponseEntity<SessionResponse> cancelSession(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long sessionId,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long userId = Long.valueOf(jwt.getSubject());

        InetAddress ip = InetAddress.getByName(
                httpRequest.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(service.cancelSession(
                            userId, sessionId, ip));

        } catch (ResponseStatusException ex) {

            auditFailure(userId,
                    "SESSION_CANCEL_FAILED",
                    sessionId, ip);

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
