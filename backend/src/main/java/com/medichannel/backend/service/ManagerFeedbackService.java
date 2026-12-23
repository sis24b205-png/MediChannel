package com.medichannel.backend.service;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.entity.Feedback;
import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.FeedbackRepository;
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
import java.util.Locale;
import java.util.Set;

@Service
public class ManagerFeedbackService {

    private static final ZoneId COLOMBO =
            ZoneId.of("Asia/Colombo");

    private static final Set<String> STATUSES =
            Set.of("PENDING", "APPROVED",
                   "HIDDEN", "DELETED");

    private static final Set<String> MODERATION_ACTIONS =
            Set.of("APPROVED", "HIDDEN", "DELETED");

    private final FeedbackRepository feedbackRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final EntityManager entityManager;

    public ManagerFeedbackService(
            FeedbackRepository feedbackRepository,
            UserRepository userRepository,
            AuditLogService auditLogService,
            EntityManager entityManager) {

        this.feedbackRepository = feedbackRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
        this.entityManager = entityManager;
    }

    @Transactional(readOnly = true)
    public Page<FeedbackResponse> listFeedback(
            String status,
            Short rating,
            int page,
            int size) {

        if (page < 0 || size < 1 || size > 100) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid pagination");
        }

        if (rating != null &&
                (rating < 1 || rating > 5)) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Rating must be between 1 and 5");
        }

        String filter = status == null
                ? "" : status.trim()
                    .toUpperCase(Locale.ROOT);

        if (!filter.isEmpty()
                && !STATUSES.contains(filter)) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid feedback status");
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(
                    Sort.Direction.DESC,
                    "feedbackId"));

        Page<Feedback> feedback;

        if (!filter.isEmpty() && rating != null) {

            feedback = feedbackRepository
                .findByModerationStatusAndRating(
                    filter, rating, pageable);

        } else if (!filter.isEmpty()) {

            feedback = feedbackRepository
                .findByModerationStatus(
                    filter, pageable);

        } else if (rating != null) {

            feedback = feedbackRepository
                .findByRating(rating, pageable);

        } else {

            feedback = feedbackRepository
                .findAll(pageable);
        }

        return feedback.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public FeedbackResponse getFeedback(
            Long feedbackId) {

        validateId(feedbackId);

        Feedback feedback = feedbackRepository
                .findById(feedbackId)
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Feedback not found"));

        return toResponse(feedback);
    }

    @Transactional
    public FeedbackResponse moderateFeedback(
            Long managerId,
            Long feedbackId,
            FeedbackModerationRequest request,
            InetAddress ipAddress) {

        validateManager(managerId);
        validateId(feedbackId);

        String newStatus =
                request.moderationStatus();

        if (newStatus == null ||
                !MODERATION_ACTIONS.contains(newStatus)) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid moderation action");
        }

        Feedback feedback = feedbackRepository
                .findOneByFeedbackId(feedbackId)
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Feedback not found"));

        String currentStatus =
                feedback.getModerationStatus();

        // Repeated requests are idempotent.

        if (newStatus.equals(currentStatus)) {
            return toResponse(feedback);
        }

        // Deleted feedback cannot be restored.

        if ("DELETED".equals(currentStatus)) {

            throw error(HttpStatus.CONFLICT,
                    "Deleted feedback cannot be restored");
        }

        feedback.setModerationStatus(newStatus);

        feedback.setModeratedByUserId(managerId);

        feedback.setModeratedAt(
                OffsetDateTime.now(COLOMBO));

        Feedback saved =
                feedbackRepository.saveAndFlush(feedback);

        entityManager.refresh(saved);

        auditLogService.record(
                managerId,
                "FEEDBACK_" + newStatus,
                "FEEDBACK",
                feedbackId,
                "SUCCESS",
                ipAddress);

        return toResponse(saved);
    }

    private void validateId(Long feedbackId) {

        if (feedbackId == null || feedbackId <= 0) {

            throw error(HttpStatus.BAD_REQUEST,
                    "Invalid feedback ID");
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

    private FeedbackResponse toResponse(
            Feedback feedback) {

        return new FeedbackResponse(
                feedback.getFeedbackId(),
                feedback.getAppointmentId(),
                feedback.getRating(),
                feedback.getComment(),
                feedback.getModerationStatus(),
                feedback.getModeratedByUserId(),
                feedback.getModeratedAt(),
                feedback.getCreatedAt(),
                feedback.getUpdatedAt());
    }

    private ResponseStatusException error(
            HttpStatus status,
            String message) {

        return new ResponseStatusException(
                status, message);
    }
}