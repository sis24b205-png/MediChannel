package com.medichannel.backend.dto;

import java.time.OffsetDateTime;
import java.util.List;

public record DoctorQueueResponse(

    Long sessionId,
    Long doctorId,
    String sessionType,
    String sessionStatus,
    OffsetDateTime effectiveStartsAt,
    Integer delayMinutes,
    Integer nowServingNumber,
    Integer lastIssuedNumber,
    long totalAppointments,
    long bookedCount,
    long arrivedCount,
    long inConsultationCount,
    long completedCount,
    long noShowCount,
    long cancelledCount,
    List<DoctorAppointmentResponse> queue

) {

    @Override
    public String toString() {
        return "DoctorQueueResponse[REDACTED]";
    }
}