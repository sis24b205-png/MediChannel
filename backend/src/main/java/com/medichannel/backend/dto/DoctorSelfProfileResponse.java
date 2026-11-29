package com.medichannel.backend.dto;

import java.math.BigDecimal;

public record DoctorSelfProfileResponse(
        Long doctorId,
        Long userId,
        String fullName,
        Long specialisationId,
        String specialisationName,
        String slmcRegistrationNumber,
        String qualifications,
        BigDecimal consultationFee,
        String bio,
        boolean active
) {
}