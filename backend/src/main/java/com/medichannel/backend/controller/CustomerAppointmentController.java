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
import java.util.List;

@RestController
@RequestMapping("/api/customer/appointments")
public class CustomerAppointmentController {

    private final CustomerAppointmentService service;
    private final AuditLogService audit;

    public CustomerAppointmentController(
            CustomerAppointmentService service,
            AuditLogService audit) {

        this.service = service;
        this.audit = audit;
    }

    private Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @PostMapping
    public ResponseEntity<CustomerAppointmentResponse> book(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CustomerBookingRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long id = userId(jwt);

        InetAddress ip = InetAddress.getByName(
            httpRequest.getRemoteAddr());

        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(service.book(id, request, ip));

        } catch (ResponseStatusException ex) {

            audit.recordFailure(
                id,
                "APPOINTMENT_BOOKING_FAILED",
                "SESSION",
                request.sessionId(),
                ip);

            throw ex;
        }
    }

    @GetMapping
    public ResponseEntity<List<CustomerAppointmentResponse>>
            appointments(
                @AuthenticationPrincipal Jwt jwt,
                @RequestParam(required = false) String status) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.getAppointments(
                userId(jwt), status));
    }

    @GetMapping("/{appointmentId}")
    public ResponseEntity<CustomerAppointmentResponse> details(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long appointmentId) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.getAppointment(
                userId(jwt), appointmentId));
    }

    @PostMapping("/{appointmentId}/cancel")
    public ResponseEntity<CustomerAppointmentResponse> cancel(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long appointmentId,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long id = userId(jwt);

        InetAddress ip = InetAddress.getByName(
            httpRequest.getRemoteAddr());

        try {
            return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(service.cancel(id, appointmentId, ip));

        } catch (ResponseStatusException ex) {

            audit.recordFailure(
                id,
                "APPOINTMENT_CANCELLATION_FAILED",
                "APPOINTMENT",
                appointmentId,
                ip);

            throw ex;
        }
    }

    @GetMapping("/{appointmentId}/queue")
    public ResponseEntity<CustomerQueueResponse> queue(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long appointmentId) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.getQueue(
                userId(jwt), appointmentId));
    }
}