package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;

public record WalkInRequest(

    @NotNull @Positive
    Long patientId,

    @NotNull @Positive
    Long sessionId

) {}
