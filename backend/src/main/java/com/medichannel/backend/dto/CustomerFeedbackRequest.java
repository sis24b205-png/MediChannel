package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;

public record CustomerFeedbackRequest(

    @NotNull
    @Min(1)
    @Max(5)
    Short rating,

    @Size(max = 1000)
    String comment

) {
    @Override
    public String toString() {
        return "CustomerFeedbackRequest[redacted]";
    }
}