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
@RequestMapping("/api/manager/reception/appointments")
public class ManagerPaymentController {

    private final ManagerPaymentService service;
    private final AuditLogService auditLogService;

    public ManagerPaymentController(
            ManagerPaymentService service,
            AuditLogService auditLogService) {

        this.service = service;
        this.auditLogService = auditLogService;
    }

    @GetMapping("/{appointmentId}/payment")
    public ResponseEntity<PaymentResponse> getPayment(
            @PathVariable Long appointmentId) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(service.getPayment(appointmentId));
    }

    @PatchMapping("/{appointmentId}/payment")
    public ResponseEntity<PaymentResponse> recordPayment(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long appointmentId,
            @Valid @RequestBody PaymentRequest body,
            HttpServletRequest request)
            throws UnknownHostException {

        Long managerId = Long.valueOf(jwt.getSubject());

        InetAddress ip = InetAddress.getByName(
                request.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(service.recordPayment(
                        managerId,
                        appointmentId,
                        body,
                        ip));

        } catch (ResponseStatusException ex) {

            boolean validId =
                    appointmentId != null
                    && appointmentId > 0;

            auditLogService.recordFailure(
                    managerId,
                    "PAYMENT_RECORD_FAILED",
                    validId ? "APPOINTMENT" : null,
                    validId ? appointmentId : null,
                    ip);

            throw ex;
        }
    }
}