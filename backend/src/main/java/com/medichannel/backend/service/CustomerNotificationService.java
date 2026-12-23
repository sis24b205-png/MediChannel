package com.medichannel.backend.service;

import com.medichannel.backend.dto.CustomerNotificationResponse;
import com.medichannel.backend.entity.Notification;
import com.medichannel.backend.repository.NotificationRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneId;

@Service
public class CustomerNotificationService {

    private final NotificationRepository repository;
    private final RealtimeNotificationService realtimeService;

    private static final ZoneId COLOMBO =
        ZoneId.of("Asia/Colombo");

    public CustomerNotificationService(
            NotificationRepository repository,
            RealtimeNotificationService realtimeService) {

        this.repository = repository;
        this.realtimeService = realtimeService;
    }

    @Transactional(readOnly = true)
    public Page<CustomerNotificationResponse> getNotifications(
            Long userId,
            boolean unreadOnly,
            int page,
            int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid pagination");
        }

        Pageable pageable = PageRequest.of(
            page,
            size,
            Sort.by(
                Sort.Order.desc("createdAt"),
                Sort.Order.desc("notificationId")
            )
        );

        Page<Notification> notifications = unreadOnly
            ? repository.findByRecipientUserIdAndReadAtIsNull(
                userId, pageable)
            : repository.findByRecipientUserId(
                userId, pageable);

        return notifications.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {

        return repository
            .countByRecipientUserIdAndReadAtIsNull(userId);
    }

    @Transactional
    public CustomerNotificationResponse markAsRead(
            Long userId,
            Long notificationId) {

        int updated = repository.markAsRead(
            notificationId,
            userId,
            OffsetDateTime.now(COLOMBO));

        Notification notification = repository
            .findByNotificationIdAndRecipientUserId(
                notificationId, userId)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Notification not found"));

        if (updated > 0) {
            realtimeService.refreshUser(userId);
        }

        return toResponse(notification);
    }

    @Transactional
    public int markAllAsRead(Long userId) {

        int updated = repository.markAllAsRead(
            userId,
            OffsetDateTime.now(COLOMBO));

        if (updated > 0) {
            realtimeService.refreshUser(userId);
        }

        return updated;
    }

    private CustomerNotificationResponse toResponse(
            Notification notification) {

        return new CustomerNotificationResponse(
            notification.getNotificationId(),
            notification.getSessionId(),
            notification.getAppointmentId(),
            notification.getNotificationType(),
            notification.getMessage(),
            notification.getReadAt() != null,
            toColombo(notification.getReadAt()),
            toColombo(notification.getCreatedAt())
        );
    }

    private OffsetDateTime toColombo(OffsetDateTime value) {

        return value == null
            ? null
            : value.atZoneSameInstant(COLOMBO)
                   .toOffsetDateTime();
    }
}
