package com.medichannel.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ResetStaffPasswordRequest(

        @NotBlank(message = "Temporary password is required")
        @Size(
                min = 12,
                max = 72,
                message = "Password must contain 12 to 72 characters"
        )
        @Pattern(
                regexp = "(?s)(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9\\s]).+",
                message = "Password must contain uppercase, lowercase, number and special character"
        )
        String temporaryPassword

) {

    @Override
    public String toString() {
        return "ResetStaffPasswordRequest[temporaryPassword=REDACTED]";
    }
}