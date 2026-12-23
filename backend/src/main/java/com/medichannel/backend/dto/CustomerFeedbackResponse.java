package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record CustomerFeedbackResponse(
    Long feedbackId,
    Long appointmentId,
    Short rating,
    String comment,
    String moderationStatus,
    OffsetDateTime createdAt
) {
    @Override
    public String toString() {
        return "CustomerFeedbackResponse[redacted]";
    }
}