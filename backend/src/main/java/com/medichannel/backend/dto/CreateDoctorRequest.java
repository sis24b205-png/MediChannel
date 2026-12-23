package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record CreateDoctorRequest(

        @NotBlank
        @Email
        @Size(max = 254)
        String email,

        @NotBlank
        @Size(min = 12, max = 72)
        @Pattern(
            regexp = "(?s)(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9\\s]).+"
        )
        String temporaryPassword,

        @NotBlank
        @Size(max = 150)
        String fullName,

        @NotBlank
        @Size(max = 50)
        String slmcRegistrationNumber,

        @NotNull
        @Positive
        Long specialisationId,

        @NotBlank
        String qualifications,

        @NotNull
        @DecimalMin("0.00")
        @Digits(integer = 8, fraction = 2)
        BigDecimal consultationFee,

        String bio

) {

    @Override
    public String toString() {
        return "CreateDoctorRequest[REDACTED]";
    }
}