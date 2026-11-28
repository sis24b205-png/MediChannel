package com.medichannel.backend.dto;

public record StaffAccountResponse(

        Long userId,

        Long doctorId,

        String role,

        boolean active,

        boolean mustChangePassword,

        String message

) {
}
