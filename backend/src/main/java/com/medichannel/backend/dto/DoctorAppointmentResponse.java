package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record DoctorAppointmentResponse(

    Long appointmentId,
    Long sessionId,
    Long patientId,
    String patientName,
    Integer appointmentNumber,
    String bookingReference,
    String reason,
    String status,
    String paymentStatus,
    OffsetDateTime estimatedTime,
    OffsetDateTime arrivedAt

) {

    @Override
    public String toString() {
        return "DoctorAppointmentResponse[REDACTED]";
    }
}