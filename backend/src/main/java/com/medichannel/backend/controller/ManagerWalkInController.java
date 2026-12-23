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
@RequestMapping("/api/manager/reception")
public class ManagerWalkInController {

    private final ManagerWalkInService walkInService;
    private final AuditLogService auditLogService;

    public ManagerWalkInController(
            ManagerWalkInService walkInService,
            AuditLogService auditLogService) {

        this.walkInService = walkInService;
        this.auditLogService = auditLogService;
    }

    @PostMapping("/walk-in")
    public ResponseEntity<WalkInResponse> createWalkIn(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody WalkInRequest request,
            HttpServletRequest servletRequest)
            throws UnknownHostException {

        Long managerId = Long.valueOf(jwt.getSubject());

        InetAddress ipAddress = InetAddress.getByName(
                servletRequest.getRemoteAddr());

        try {

            WalkInResponse response =
                    walkInService.createWalkIn(
                        managerId,
                        request,
                        ipAddress);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .cacheControl(CacheControl.noStore())
                    .body(response);

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                    managerId,
                    "WALK_IN_BOOKING_FAILED",
                    "SESSION",
                    request.sessionId(),
                    ipAddress);

            throw ex;
        }
    }
}
