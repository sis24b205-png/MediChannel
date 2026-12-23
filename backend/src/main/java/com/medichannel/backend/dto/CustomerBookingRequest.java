package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;

public record CustomerBookingRequest(
    @NotNull @Positive
    Long sessionId,

    @NotBlank @Size(max = 1000)
    String reason
) {
    @Override
    public String toString() {
        return "CustomerBookingRequest[redacted]";
    }
}