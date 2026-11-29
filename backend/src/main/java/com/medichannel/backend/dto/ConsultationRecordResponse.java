package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record ConsultationRecordResponse(

    Long consultationId,
    Long appointmentId,
    Long sessionId,
    Long doctorId,
    Long patientId,

    String appointmentStatus,
    String diagnosis,
    String advice,
    String prescription,

    OffsetDateTime startedAt,
    OffsetDateTime endedAt,

    boolean editable

) {
    @Override
    public String toString() {
        return "ConsultationRecordResponse[REDACTED]";
    }
}