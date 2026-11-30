package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record CustomerNotificationResponse(

    Long notificationId,
    Long sessionId,
    Long appointmentId,
    String notificationType,
    String message,
    boolean read,
    OffsetDateTime readAt,
    OffsetDateTime createdAt

) {}
