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
import java.util.function.Supplier;

@RestController
@RequestMapping("/api/manager/notices")
public class ManagerNoticeController {

    private final ManagerNoticeService noticeService;
    private final AuditLogService auditLogService;

    public ManagerNoticeController(
            ManagerNoticeService noticeService,
            AuditLogService auditLogService) {

        this.noticeService = noticeService;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    public ResponseEntity<Page<NoticeResponse>> listNotices(

            @RequestParam(required = false)
            String search,

            @RequestParam(required = false)
            String status,

            @RequestParam(defaultValue = "0")
            int page,

            @RequestParam(defaultValue = "20")
            int size) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(noticeService.listNotices(
                    search, status, page, size));
    }

    @GetMapping("/{noticeId}")
    public ResponseEntity<NoticeResponse> getNotice(
            @PathVariable Long noticeId) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(noticeService.getNotice(noticeId));
    }

    @PostMapping
    public ResponseEntity<NoticeResponse> createNotice(

            @AuthenticationPrincipal Jwt jwt,

            @Valid @RequestBody NoticeRequest request,

            HttpServletRequest servletRequest)
            throws UnknownHostException {

        Long managerId = Long.valueOf(jwt.getSubject());

        InetAddress ipAddress = InetAddress.getByName(
                servletRequest.getRemoteAddr());

        return execute(
                managerId,
                null,
                "NOTICE_CREATE_FAILED",
                ipAddress,
                HttpStatus.CREATED,
                () -> noticeService.createNotice(
                    managerId, request, ipAddress));
    }

    @PutMapping("/{noticeId}")
    public ResponseEntity<NoticeResponse> updateNotice(

            @AuthenticationPrincipal Jwt jwt,

            @PathVariable Long noticeId,

            @Valid @RequestBody NoticeRequest request,

            HttpServletRequest servletRequest)
            throws UnknownHostException {

        Long managerId = Long.valueOf(jwt.getSubject());

        InetAddress ipAddress = InetAddress.getByName(
                servletRequest.getRemoteAddr());

        return execute(
                managerId,
                noticeId,
                "NOTICE_UPDATE_FAILED",
                ipAddress,
                HttpStatus.OK,
                () -> noticeService.updateNotice(
                    managerId, noticeId,
                    request, ipAddress));
    }

    @PatchMapping("/{noticeId}/publish")
    public ResponseEntity<NoticeResponse> publishNotice(

            @AuthenticationPrincipal Jwt jwt,

            @PathVariable Long noticeId,

            @Valid @RequestBody
            NoticePublishRequest request,

            HttpServletRequest servletRequest)
            throws UnknownHostException {

        Long managerId = Long.valueOf(jwt.getSubject());

        InetAddress ipAddress = InetAddress.getByName(
                servletRequest.getRemoteAddr());

        return execute(
                managerId,
                noticeId,
                "NOTICE_PUBLISH_FAILED",
                ipAddress,
                HttpStatus.OK,
                () -> noticeService.publishNotice(
                    managerId, noticeId,
                    request, ipAddress));
    }

    @PatchMapping("/{noticeId}/archive")
    public ResponseEntity<NoticeResponse> archiveNotice(

            @AuthenticationPrincipal Jwt jwt,

            @PathVariable Long noticeId,

            HttpServletRequest servletRequest)
            throws UnknownHostException {

        Long managerId = Long.valueOf(jwt.getSubject());

        InetAddress ipAddress = InetAddress.getByName(
                servletRequest.getRemoteAddr());

        return execute(
                managerId,
                noticeId,
                "NOTICE_ARCHIVE_FAILED",
                ipAddress,
                HttpStatus.OK,
                () -> noticeService.archiveNotice(
                    managerId, noticeId, ipAddress));
    }

    private ResponseEntity<NoticeResponse> execute(
            Long managerId,
            Long noticeId,
            String failureAction,
            InetAddress ipAddress,
            HttpStatus successStatus,
            Supplier<NoticeResponse> operation) {

        try {

            return ResponseEntity
                    .status(successStatus)
                    .cacheControl(CacheControl.noStore())
                    .body(operation.get());

        } catch (ResponseStatusException ex) {

            boolean validId =
                    noticeId != null && noticeId > 0;

            auditLogService.recordFailure(
                    managerId,
                    failureAction,
                    validId ? "NOTICE" : null,
                    validId ? noticeId : null,
                    ipAddress);

            throw ex;
        }
    }
}