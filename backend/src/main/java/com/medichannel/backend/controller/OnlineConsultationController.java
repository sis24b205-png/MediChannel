package com.medichannel.backend.controller;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.service.*;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.List;

@RestController
@RequestMapping({
    "/api/doctor/consultations",
    "/api/customer/consultations"
})
public class OnlineConsultationController {

    private final OnlineConsultationService service;
    private final AuditLogService auditLogService;

    public OnlineConsultationController(
            OnlineConsultationService service,
            AuditLogService auditLogService) {

        this.service = service;
        this.auditLogService = auditLogService;
    }

    @GetMapping("/{consultationId}/room")
    public ResponseEntity<OnlineConsultationRoomResponse> getRoom(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long consultationId,
            HttpServletRequest request) {

        Long userId = Long.valueOf(jwt.getSubject());
        InetAddress ip = getIp(request);

        try {
            return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(service.getRoom(
                    userId, consultationId, ip));

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                userId,
                "ONLINE_ROOM_VIEW_FAILED",
                "CONSULTATION",
                consultationId,
                ip);

            throw ex;
        }
    }

    @GetMapping("/{consultationId}/messages")
    public ResponseEntity<List<ChatMessageResponse>> getMessages(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long consultationId,
            HttpServletRequest request) {

        Long userId = Long.valueOf(jwt.getSubject());
        InetAddress ip = getIp(request);

        try {
            return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(service.getMessages(
                    userId, consultationId, ip));

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                userId,
                "ONLINE_CHAT_VIEW_FAILED",
                "CONSULTATION",
                consultationId,
                ip);

            throw ex;
        }
    }

    @PostMapping("/{consultationId}/messages")
    public ResponseEntity<ChatMessageResponse> sendMessage(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long consultationId,
            @Valid @RequestBody ChatMessageRequest body,
            HttpServletRequest request) {

        Long userId = Long.valueOf(jwt.getSubject());
        InetAddress ip = getIp(request);

        try {
            return ResponseEntity
                .status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(service.sendMessage(
                    userId, consultationId, body, ip));

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                userId,
                "ONLINE_CHAT_SEND_FAILED",
                "CONSULTATION",
                consultationId,
                ip);

            throw ex;
        }
    }

    private InetAddress getIp(HttpServletRequest request) {

        try {
            return InetAddress.getByName(
                request.getRemoteAddr());

        } catch (UnknownHostException ex) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid client address");
        }
    }
}