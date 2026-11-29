package com.medichannel.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ConsultationRecordRequest(

    @NotBlank
    @Size(max = 10000)
    String diagnosis,

    @Size(max = 10000)
    String advice,

    @Size(max = 10000)
    String prescription

) {
    @Override
    public String toString() {
        return "ConsultationRecordRequest[REDACTED]";
    }
}