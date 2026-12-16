package com.medichannel.backend.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record CustomerAppointmentResponse(
    Long appointmentId,
    Long sessionId,
    Long doctorId,
    String doctorName,
    Long roomId,
    String sessionType,
    Integer appointmentNumber,
    String bookingReference,
    String reason,
    String status,
    String paymentStatus,
    String paymentMethod,
    BigDecimal bookedFee,
    OffsetDateTime estimatedTime,
    OffsetDateTime sessionStartsAt,
    OffsetDateTime cancelledAt,
    boolean canCancel,
    Long consultationId
) {
    @Override
    public String toString() {
        return "CustomerAppointmentResponse[redacted]";
    }
}