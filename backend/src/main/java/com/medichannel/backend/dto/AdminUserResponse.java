
package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record AdminUserResponse(

        Long userId,

        String email,

        String role,

        boolean active,

        boolean mustChangePassword,

        int failedLoginAttempts,

        OffsetDateTime lockedUntil,

        OffsetDateTime createdAt,

        OffsetDateTime updatedAt

) {
    @Override
    public String toString() {
        return "AdminUserResponse[REDACTED]";
    }
}
