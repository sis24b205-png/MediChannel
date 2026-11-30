package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record ChatMessageResponse(
    Long messageId,
    Long consultationId,
    Long senderUserId,
    String senderRole,
    String message,
    OffsetDateTime sentAt
) {
    @Override
    public String toString() {
        return "ChatMessageResponse[message=REDACTED]";
    }
}