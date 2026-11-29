package com.medichannel.backend.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record SessionResponse(

    Long sessionId,
    Long doctorId,
    Long roomId,
    OffsetDateTime startsAt,
    OffsetDateTime endsAt,
    String sessionType,
    Integer maxPatients,
    Integer minutesPerPatient,
    BigDecimal fee,
    String status,
    Integer delayMinutes,
    Integer lastIssuedNumber,
    Integer nowServingNumber

) {}
