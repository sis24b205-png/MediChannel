package com.medichannel.backend.controller;

import com.medichannel.backend.dto.ReceptionAppointmentResponse;
import com.medichannel.backend.service.ManagerReceptionService;
import com.medichannel.backend.service.AuditLogService;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.List;

@RestController
@RequestMapping("/api/manager/reception")
public class ManagerReceptionController {

    private final ManagerReceptionService service;
    private final AuditLogService auditLogService;

    public ManagerReceptionController(
            ManagerReceptionService service,
            AuditLogService auditLogService) {

        this.service = service;
        this.auditLogService = auditLogService;
    }

    @GetMapping("/appointments")
    public ResponseEntity<List<ReceptionAppointmentResponse>>
            listToday(
                @RequestParam(required = false)
                String search) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(service.listToday(search));
    }

    @PatchMapping("/appointments/{appointmentId}/check-in")
    public ResponseEntity<ReceptionAppointmentResponse>
            checkIn(
                @AuthenticationPrincipal Jwt jwt,
                @PathVariable Long appointmentId,
                HttpServletRequest request)
                throws UnknownHostException {

        Long managerId = Long.valueOf(jwt.getSubject());

        InetAddress ip = InetAddress.getByName(
                request.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(service.checkIn(
                        managerId, appointmentId, ip));

        } catch (ResponseStatusException ex) {

            boolean validId =
                    appointmentId != null
                    && appointmentId > 0;

            auditLogService.recordFailure(
                    managerId,
                    "PATIENT_CHECK_IN_FAILED",
                    validId ? "APPOINTMENT" : null,
                    validId ? appointmentId : null,
                    ip);

            throw ex;
        }
    }
}
