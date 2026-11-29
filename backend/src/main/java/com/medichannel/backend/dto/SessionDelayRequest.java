package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;

public record SessionDelayRequest(

    @NotNull
    @Min(0)
    @Max(1440)
    Integer delayMinutes

) {}
