package com.medichannel.backend.dto;

import java.math.BigDecimal;

public record DoctorProfileResponse(
    Long doctorId,
    Long userId,
    Long specialisationId,
    String fullName,
    String slmcRegistrationNumber,
    String qualifications,
    BigDecimal consultationFee,
    String bio,
    boolean active
) {}
