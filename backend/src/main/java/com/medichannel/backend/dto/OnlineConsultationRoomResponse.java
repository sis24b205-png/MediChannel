package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record OnlineConsultationRoomResponse(
    Long consultationId,
    Long appointmentId,
    Long sessionId,
    Long doctorId,
    Long patientId,
    String appointmentStatus,
    String sessionStatus,
    boolean readOnly,
    OffsetDateTime startedAt,
    OffsetDateTime endedAt
) {
}