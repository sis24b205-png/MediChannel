package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record CustomerQueueResponse(
    Long appointmentId,
    Long sessionId,
    Integer appointmentNumber,
    Integer nowServingNumber,
    long patientsAhead,
    Integer delayMinutes,
    String appointmentStatus,
    String sessionStatus,
    OffsetDateTime estimatedTime
) {}