package com.medichannel.backend.controller;

import com.medichannel.backend.dto.DoctorAppointmentResponse;
import com.medichannel.backend.dto.DoctorQueueResponse;

import com.medichannel.backend.service.DoctorAppointmentService;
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
import java.util.List;

@RestController
@RequestMapping("/api/doctor")
public class DoctorAppointmentController {

    private final DoctorAppointmentService doctorAppointmentService;
    private final AuditLogService auditLogService;

    public DoctorAppointmentController(
            DoctorAppointmentService doctorAppointmentService,
            AuditLogService auditLogService) {

        this.doctorAppointmentService =
                doctorAppointmentService;

        this.auditLogService = auditLogService;
    }

    @GetMapping("/sessions/{sessionId}/appointments")
    public ResponseEntity<List<DoctorAppointmentResponse>>
            listAppointments(

            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long sessionId,
            HttpServletRequest request)
            throws UnknownHostException {

        Long userId = Long.valueOf(jwt.getSubject());

        InetAddress ipAddress = getIpAddress(request);

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(
                        doctorAppointmentService.listAppointments(
                            userId,
                            sessionId,
                            ipAddress));

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                    userId,
                    "DOCTOR_APPOINTMENTS_VIEW_FAILED",
                    "SESSION",
                    sessionId,
                    ipAddress);

            throw ex;
        }
    }

    @GetMapping("/sessions/{sessionId}/queue")
    public ResponseEntity<DoctorQueueResponse> getQueue(

            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long sessionId,
            HttpServletRequest request)
            throws UnknownHostException {

        Long userId = Long.valueOf(jwt.getSubject());

        InetAddress ipAddress = getIpAddress(request);

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(
                        doctorAppointmentService.getQueue(
                            userId,
                            sessionId,
                            ipAddress));

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                    userId,
                    "DOCTOR_QUEUE_VIEW_FAILED",
                    "SESSION",
                    sessionId,
                    ipAddress);

            throw ex;
        }
    }

    @GetMapping("/appointments/{appointmentId}")
    public ResponseEntity<DoctorAppointmentResponse>
            getAppointment(

            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long appointmentId,
            HttpServletRequest request)
            throws UnknownHostException {

        Long userId = Long.valueOf(jwt.getSubject());

        InetAddress ipAddress = getIpAddress(request);

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(
                        doctorAppointmentService.getAppointment(
                            userId,
                            appointmentId,
                            ipAddress));

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                    userId,
                    "DOCTOR_APPOINTMENT_VIEW_FAILED",
                    "APPOINTMENT",
                    appointmentId,
                    ipAddress);

            throw ex;
        }
    }

    private InetAddress getIpAddress(
            HttpServletRequest request)
            throws UnknownHostException {

        return InetAddress.getByName(
                request.getRemoteAddr());
    }
}