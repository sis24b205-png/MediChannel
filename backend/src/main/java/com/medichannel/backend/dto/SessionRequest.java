package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record SessionRequest(

    @NotNull
    @Positive
    Long doctorId,

    @Positive
    Long roomId,

    @NotNull
    OffsetDateTime startsAt,

    @NotNull
    OffsetDateTime endsAt,

    @NotBlank
    @Pattern(regexp = "PHYSICAL|ONLINE")
    String sessionType,

    @NotNull
    @Min(1)
    @Max(60)
    Integer maxPatients,

    @NotNull
    @Min(5)
    @Max(30)
    Integer minutesPerPatient,

    @NotNull
    @DecimalMin("0.00")
    @Digits(integer = 8, fraction = 2)
    BigDecimal fee

) {}
