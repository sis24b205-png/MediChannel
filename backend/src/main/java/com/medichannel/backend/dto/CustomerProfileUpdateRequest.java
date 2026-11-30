package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;

public record CustomerProfileUpdateRequest(
    @NotBlank @Size(max = 150)
    String fullName,

    @NotBlank @Size(max = 30)
    String gender,

    @NotBlank
    @Pattern(regexp = "07[0-9]{8}")
    String phone,

    @NotBlank @Size(max = 500)
    String address
) {
    @Override
    public String toString() {
        return "CustomerProfileUpdateRequest[redacted]";
    }
}