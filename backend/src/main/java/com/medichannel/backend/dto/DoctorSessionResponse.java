package com.medichannel.backend.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record DoctorSessionResponse(

    Long sessionId,
    Long doctorId,
    Long roomId,
    String roomNumber,
    OffsetDateTime startsAt,
    OffsetDateTime endsAt,
    OffsetDateTime effectiveStartsAt,
    OffsetDateTime effectiveEndsAt,
    String sessionType,
    Integer maxPatients,
    Integer minutesPerPatient,
    BigDecimal fee,
    String status,
    Integer delayMinutes,
    Integer lastIssuedNumber,
    Integer nowServingNumber

) {}