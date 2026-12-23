package com.medichannel.backend.controller;

import com.medichannel.backend.dto.DoctorSessionStartResponse;

import com.medichannel.backend.service.DoctorSessionOperationService;
import com.medichannel.backend.service.AuditLogService;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.net.UnknownHostException;

@RestController
@RequestMapping("/api/doctor/sessions")
public class DoctorSessionOperationController {

    private final DoctorSessionOperationService
            doctorSessionOperationService;

    private final AuditLogService auditLogService;

    public DoctorSessionOperationController(
            DoctorSessionOperationService
                doctorSessionOperationService,
            AuditLogService auditLogService) {

        this.doctorSessionOperationService =
                doctorSessionOperationService;

        this.auditLogService = auditLogService;
    }

    @PostMapping("/{sessionId}/start")
    public ResponseEntity<DoctorSessionStartResponse>
            startSession(

            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long sessionId,
            HttpServletRequest request)
            throws UnknownHostException {

        Long userId =
                Long.valueOf(jwt.getSubject());

        InetAddress ipAddress =
                InetAddress.getByName(
                    request.getRemoteAddr());

        try {

            DoctorSessionStartResponse response =
                    doctorSessionOperationService
                        .startSession(
                            userId,
                            sessionId,
                            ipAddress);

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(response);

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                    userId,
                    "DOCTOR_SESSION_START_FAILED",
                    "SESSION",
                    sessionId,
                    ipAddress);

            throw ex;
        }
    }

    @PostMapping("/{sessionId}/call-next")
    public ResponseEntity<
        com.medichannel.backend.dto.DoctorCallNextResponse>
            callNextPatient(

            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long sessionId,
            HttpServletRequest request)
            throws UnknownHostException {

        Long userId =
                Long.valueOf(jwt.getSubject());

        InetAddress ipAddress =
                InetAddress.getByName(
                    request.getRemoteAddr());

        try {

            var response =
                    doctorSessionOperationService
                        .callNextPatient(
                            userId,
                            sessionId,
                            ipAddress);

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(response);

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                    userId,
                    "DOCTOR_CALL_NEXT_FAILED",
                    "SESSION",
                    sessionId,
                    ipAddress);

            throw ex;
        }
    }


    @PostMapping("/{sessionId}/end")
    public ResponseEntity<
        com.medichannel.backend.dto.DoctorSessionEndResponse>
            endSession(

            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long sessionId,
            HttpServletRequest request)
            throws UnknownHostException {

        Long userId =
                Long.valueOf(jwt.getSubject());

        InetAddress ipAddress =
                InetAddress.getByName(
                    request.getRemoteAddr());

        try {

            var response =
                    doctorSessionOperationService
                        .endSession(
                            userId,
                            sessionId,
                            ipAddress);

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(response);

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                    userId,
                    "DOCTOR_SESSION_END_FAILED",
                    "SESSION",
                    sessionId,
                    ipAddress);

            throw ex;
        }
    }
}