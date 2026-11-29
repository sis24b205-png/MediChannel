package com.medichannel.backend.dto;

import java.time.OffsetDateTime;
import java.math.BigDecimal;

public record ReceptionAppointmentResponse(
    Long appointmentId,
    Long sessionId,
    Long patientId,
    String patientName,
    Long doctorId,
    String doctorName,
    Long roomId,
    Integer appointmentNumber,
    String bookingReference,
    String sessionType,
    String status,
    String paymentStatus,
    BigDecimal bookedFee,
    OffsetDateTime estimatedTime,
    OffsetDateTime arrivedAt
) {}
