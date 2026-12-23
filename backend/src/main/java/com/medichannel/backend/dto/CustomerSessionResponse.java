package com.medichannel.backend.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record CustomerSessionResponse(
    Long sessionId,
    Long doctorId,
    String doctorName,
    Long roomId,
    String sessionType,
    OffsetDateTime startsAt,
    OffsetDateTime endsAt,
    OffsetDateTime effectiveStartsAt,
    OffsetDateTime effectiveEndsAt,
    OffsetDateTime bookingClosesAt,
    Integer maxPatients,
    Integer availableSlots,
    Integer minutesPerPatient,
    Integer delayMinutes,
    BigDecimal fee,
    String status
) {}