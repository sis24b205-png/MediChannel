package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record ConsultationCompleteResponse(

        Long consultationId,
        Long appointmentId,
        Long sessionId,
        Long doctorId,
        Long patientId,
        Integer appointmentNumber,
        String appointmentStatus,
        String sessionStatus,
        String paymentStatus,
        OffsetDateTime startedAt,
        OffsetDateTime endedAt,
        Integer nowServingNumber,
        boolean editable,
        String message

) {
}