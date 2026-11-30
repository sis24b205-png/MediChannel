package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record CustomerConsultationResponse(
    Long consultationId,
    Long appointmentId,
    Long sessionId,
    Long doctorId,
    String doctorName,
    String diagnosis,
    String advice,
    String prescription,
    OffsetDateTime startedAt,
    OffsetDateTime endedAt
) {
    @Override
    public String toString() {
        return "CustomerConsultationResponse[redacted]";
    }
}