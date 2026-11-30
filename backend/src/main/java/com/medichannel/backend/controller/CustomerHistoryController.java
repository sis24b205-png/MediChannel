package com.medichannel.backend.controller;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.service.*;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.http.*;
import org.springframework.data.domain.Page;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.List;

@RestController
@RequestMapping("/api/customer")
public class CustomerHistoryController {

    private final CustomerHistoryService service;
    private final AuditLogService audit;

    public CustomerHistoryController(
            CustomerHistoryService service,
            AuditLogService audit) {

        this.service = service;
        this.audit = audit;
    }

    private Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping("/consultations")
    public ResponseEntity<List<CustomerConsultationResponse>>
            consultations(@AuthenticationPrincipal Jwt jwt) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.getConsultations(userId(jwt)));
    }

    @GetMapping("/consultations/{consultationId}")
    public ResponseEntity<CustomerConsultationResponse>
            consultation(
                @AuthenticationPrincipal Jwt jwt,
                @PathVariable Long consultationId) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.getConsultation(
                userId(jwt), consultationId));
    }

    @PostMapping("/appointments/{appointmentId}/feedback")
    public ResponseEntity<CustomerFeedbackResponse>
            submitFeedback(
                @AuthenticationPrincipal Jwt jwt,
                @PathVariable Long appointmentId,
                @Valid @RequestBody CustomerFeedbackRequest request,
                HttpServletRequest httpRequest)
                throws UnknownHostException {

        Long id = userId(jwt);

        InetAddress ip = InetAddress.getByName(
            httpRequest.getRemoteAddr());

        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(service.submitFeedback(
                    id, appointmentId, request, ip));

        } catch (ResponseStatusException ex) {

            audit.recordFailure(
                id,
                "FEEDBACK_SUBMISSION_FAILED",
                "APPOINTMENT",
                appointmentId,
                ip);

            throw ex;
        }
    }

    @GetMapping("/appointments/{appointmentId}/feedback")
    public ResponseEntity<CustomerFeedbackResponse>
            feedback(
                @AuthenticationPrincipal Jwt jwt,
                @PathVariable Long appointmentId) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.getFeedback(
                userId(jwt), appointmentId));
    }

    @GetMapping("/notices")
    public ResponseEntity<Page<CustomerNoticeResponse>>
            notices(
                @RequestParam(defaultValue = "0") int page,
                @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.getNotices(page, size));
    }
}