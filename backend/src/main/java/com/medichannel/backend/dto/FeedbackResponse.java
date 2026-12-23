package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record FeedbackResponse(

    Long feedbackId,

    Long appointmentId,

    Short rating,

    String comment,

    String moderationStatus,

    Long moderatedByUserId,

    OffsetDateTime moderatedAt,

    OffsetDateTime createdAt,

    OffsetDateTime updatedAt

) {}