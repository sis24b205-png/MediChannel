package com.medichannel.backend.dto;

public record CustomerProfileResponse(
    Long patientId,
    Long userId,
    String fullName,
    String nic,
    String dateOfBirth,
    String gender,
    String phone,
    String email,
    String address
) {
    @Override
    public String toString() {
        return "CustomerProfileResponse[redacted]";
    }
}