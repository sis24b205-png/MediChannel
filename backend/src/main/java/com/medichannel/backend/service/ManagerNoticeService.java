package com.medichannel.backend.service;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.entity.Notice;
import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.NoticeRepository;
import com.medichannel.backend.repository.UserRepository;

import jakarta.persistence.EntityManager;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.*;

import java.net.InetAddress;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Set;
import java.util.Locale;

@Service
public class ManagerNoticeService {

    private static final ZoneId COLOMBO =
            ZoneId.of("Asia/Colombo");

    private static final Set<String> STATUSES =
            Set.of("DRAFT", "PUBLISHED", "ARCHIVED");

    private final NoticeRepository noticeRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final EntityManager entityManager;

    public ManagerNoticeService(
            NoticeRepository noticeRepository,
            UserRepository userRepository,
            AuditLogService auditLogService,
            EntityManager entityManager) {

        this.noticeRepository = noticeRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
        this.entityManager = entityManager;
    }

    @Transactional(readOnly = true)
    public Page<NoticeResponse> listNotices(
            String search,
            String status,
            int page,
            int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid pagination");
        }

        String term = search == null
                ? "" : search.trim();

        if (term.length() > 200) {
            throw error(HttpStatus.BAD_REQUEST,
                    "Search text too long");
        }

        String filter = status == null
                ? "" : status.trim()
                    .toUpperCase(Locale.ROOT);

        if (!filter.isEmpty()
                && !STATUSES.contains(filter)) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid notice status");
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "noticeId"));

        Page<Notice> notices;

        if (!term.isEmpty() && !filter.isEmpty()) {

            notices = noticeRepository
                .findByTitleContainingIgnoreCaseAndStatus(
                    term, filter, pageable);

        } else if (!term.isEmpty()) {

            notices = noticeRepository
                .findByTitleContainingIgnoreCase(
                    term, pageable);

        } else if (!filter.isEmpty()) {

            notices = noticeRepository
                .findByStatus(filter, pageable);

        } else {

            notices = noticeRepository.findAll(pageable);
        }

        return notices.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public NoticeResponse getNotice(Long noticeId) {

        validateId(noticeId);

        Notice notice = noticeRepository
                .findById(noticeId)
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Notice not found"));

        return toResponse(notice);
    }

    @Transactional
    public NoticeResponse createNotice(
            Long managerId,
            NoticeRequest request,
            InetAddress ipAddress) {

        validateManager(managerId);

        Notice notice = new Notice();

        notice.setTitle(request.title().trim());
        notice.setContent(request.content().trim());
        notice.setStatus("DRAFT");

        notice.setCreatedByUserId(managerId);
        notice.setUpdatedByUserId(managerId);

        return saveAndAudit(
                notice,
                managerId,
                "NOTICE_CREATED",
                ipAddress);
    }

    @Transactional
    public NoticeResponse updateNotice(
            Long managerId,
            Long noticeId,
            NoticeRequest request,
            InetAddress ipAddress) {

        validateManager(managerId);

        Notice notice = lockNotice(noticeId);

        if ("ARCHIVED".equals(notice.getStatus())) {

            throw error(HttpStatus.CONFLICT,
                    "Archived notice cannot be edited");
        }

        notice.setTitle(request.title().trim());
        notice.setContent(request.content().trim());
        notice.setUpdatedByUserId(managerId);

        return saveAndAudit(
                notice,
                managerId,
                "NOTICE_UPDATED",
                ipAddress);
    }

    @Transactional
    public NoticeResponse publishNotice(
            Long managerId,
            Long noticeId,
            NoticePublishRequest request,
            InetAddress ipAddress) {

        validateManager(managerId);

        Notice notice = lockNotice(noticeId);

        if (!"DRAFT".equals(notice.getStatus())) {

            throw error(HttpStatus.CONFLICT,
                    "Only draft notices can be published");
        }

        OffsetDateTime now =
                OffsetDateTime.now(COLOMBO);

        OffsetDateTime expiresAt = request.expiresAt();

        if (expiresAt != null
                && !expiresAt.isAfter(now.plusSeconds(1))) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Expiry must be after publication");
        }

        notice.setStatus("PUBLISHED");
        notice.setPublishedAt(now);
        notice.setExpiresAt(expiresAt);
        notice.setUpdatedByUserId(managerId);

        return saveAndAudit(
                notice,
                managerId,
                "NOTICE_PUBLISHED",
                ipAddress);
    }

    @Transactional
    public NoticeResponse archiveNotice(
            Long managerId,
            Long noticeId,
            InetAddress ipAddress) {

        validateManager(managerId);

        Notice notice = lockNotice(noticeId);

        if ("ARCHIVED".equals(notice.getStatus())) {
            return toResponse(notice);
        }

        notice.setStatus("ARCHIVED");
        notice.setUpdatedByUserId(managerId);

        return saveAndAudit(
                notice,
                managerId,
                "NOTICE_ARCHIVED",
                ipAddress);
    }

    private Notice lockNotice(Long noticeId) {

        validateId(noticeId);

        return noticeRepository
                .findOneByNoticeId(noticeId)
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Notice not found"));
    }

    private NoticeResponse saveAndAudit(
            Notice notice,
            Long managerId,
            String action,
            InetAddress ipAddress) {

        Notice saved =
                noticeRepository.saveAndFlush(notice);

        entityManager.refresh(saved);

        auditLogService.record(
                managerId,
                action,
                "NOTICE",
                saved.getNoticeId(),
                "SUCCESS",
                ipAddress);

        return toResponse(saved);
    }

    private void validateId(Long noticeId) {

        if (noticeId == null || noticeId <= 0) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid notice ID");
        }
    }

    private void validateManager(Long userId) {

        User user = userRepository
                .findOneByUserId(userId)
                .orElseThrow(() -> error(
                    HttpStatus.FORBIDDEN,
                    "Access denied"));

        if (!user.isActive()
                || !"MANAGER".equals(user.getRole())
                || user.isMustChangePassword()
                || (user.getLockedUntil() != null
                    && user.getLockedUntil()
                        .isAfter(OffsetDateTime.now()))) {

            throw error(HttpStatus.FORBIDDEN,
                    "Access denied");
        }
    }

    private NoticeResponse toResponse(Notice notice) {

        return new NoticeResponse(
                notice.getNoticeId(),
                notice.getTitle(),
                notice.getContent(),
                notice.getStatus(),
                notice.getPublishedAt(),
                notice.getExpiresAt(),
                notice.getCreatedByUserId(),
                notice.getUpdatedByUserId(),
                notice.getCreatedAt(),
                notice.getUpdatedAt());
    }

    private ResponseStatusException error(
            HttpStatus status,
            String message) {

        return new ResponseStatusException(
                status, message);
    }
}