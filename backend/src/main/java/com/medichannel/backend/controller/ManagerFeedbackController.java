package com.medichannel.backend.controller;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.service.*;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.net.UnknownHostException;

@RestController
@RequestMapping("/api/manager/feedback")
public class ManagerFeedbackController {

    private final ManagerFeedbackService feedbackService;
    private final AuditLogService auditLogService;

    public ManagerFeedbackController(
            ManagerFeedbackService feedbackService,
            AuditLogService auditLogService) {

        this.feedbackService = feedbackService;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    public ResponseEntity<Page<FeedbackResponse>>
            listFeedback(

            @RequestParam(required = false)
            String status,

            @RequestParam(required = false)
            Short rating,

            @RequestParam(defaultValue = "0")
            int page,

            @RequestParam(defaultValue = "20")
            int size) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(feedbackService.listFeedback(
                    status, rating, page, size));
    }

    @GetMapping("/{feedbackId}")
    public ResponseEntity<FeedbackResponse> getFeedback(

            @PathVariable Long feedbackId) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(feedbackService.getFeedback(
                    feedbackId));
    }

    @PatchMapping("/{feedbackId}/moderation")
    public ResponseEntity<FeedbackResponse>
            moderateFeedback(

            @AuthenticationPrincipal Jwt jwt,

            @PathVariable Long feedbackId,

            @Valid @RequestBody
            FeedbackModerationRequest request,

            HttpServletRequest servletRequest)
            throws UnknownHostException {

        Long managerId =
                Long.valueOf(jwt.getSubject());

        InetAddress ipAddress =
                InetAddress.getByName(
                    servletRequest.getRemoteAddr());

        try {

            FeedbackResponse response =
                    feedbackService.moderateFeedback(
                        managerId,
                        feedbackId,
                        request,
                        ipAddress);

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(response);

        } catch (ResponseStatusException ex) {

            boolean validId =
                    feedbackId != null
                    && feedbackId > 0;

            auditLogService.recordFailure(
                    managerId,
                    "FEEDBACK_MODERATION_FAILED",
                    validId ? "FEEDBACK" : null,
                    validId ? feedbackId : null,
                    ipAddress);

            throw ex;
        }
    }
}