package com.medichannel.backend.dto;

import java.math.BigDecimal;

public record CustomerDoctorResponse(
    Long doctorId,
    String fullName,
    Long specialisationId,
    String specialisationName,
    String slmcRegistrationNumber,
    String qualifications,
    BigDecimal consultationFee,
    String bio
) {}