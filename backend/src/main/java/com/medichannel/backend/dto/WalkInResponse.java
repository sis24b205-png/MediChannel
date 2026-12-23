package com.medichannel.backend.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record WalkInResponse(
    Long appointmentId,
    Long patientId,
    Long sessionId,
    Long roomId,
    Integer appointmentNumber,
    String bookingReference,
    String status,
    String paymentStatus,
    BigDecimal bookedFee,
    OffsetDateTime estimatedTime
) {}
