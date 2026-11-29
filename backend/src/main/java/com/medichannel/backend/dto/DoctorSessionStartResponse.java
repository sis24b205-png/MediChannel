package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record DoctorSessionStartResponse(

    Long sessionId,
    Long doctorId,
    String sessionType,
    String status,
    OffsetDateTime effectiveStartsAt,
    OffsetDateTime effectiveEndsAt,
    Integer delayMinutes,
    Integer nowServingNumber,
    Integer lastIssuedNumber,
    boolean alreadyStarted,
    String message

) {}