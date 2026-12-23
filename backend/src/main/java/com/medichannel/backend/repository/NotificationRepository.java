package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Notification;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.List;

public interface NotificationRepository
        extends JpaRepository<Notification, Long> {

    List<Notification>
        findByRecipientUserIdOrderByCreatedAtDesc(Long userId);

    Page<Notification>
        findByRecipientUserId(Long userId, Pageable pageable);

    Page<Notification>
        findByRecipientUserIdAndReadAtIsNull(
            Long userId, Pageable pageable);

    long countByRecipientUserIdAndReadAtIsNull(Long userId);

    Optional<Notification>
        findByNotificationIdAndRecipientUserId(
            Long notificationId, Long userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE Notification n
        SET n.readAt = :readAt
        WHERE n.notificationId = :notificationId
        AND n.recipientUserId = :userId
        AND n.readAt IS NULL
        """)
    int markAsRead(
        @Param("notificationId") Long notificationId,
        @Param("userId") Long userId,
        @Param("readAt") OffsetDateTime readAt);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE Notification n
        SET n.readAt = :readAt
        WHERE n.recipientUserId = :userId
        AND n.readAt IS NULL
        """)
    int markAllAsRead(
        @Param("userId") Long userId,
        @Param("readAt") OffsetDateTime readAt);
}
