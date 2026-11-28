package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;

public record CreateManagerRequest(

        @NotBlank
        @Email
        @Size(max = 254)
        String email,

        @NotBlank
        @Size(min = 12, max = 72)
        @Pattern(
            regexp = "(?s)(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9\\s]).+"
        )
        String temporaryPassword

) {

    @Override
    public String toString() {
        return "CreateManagerRequest[REDACTED]";
    }
}
