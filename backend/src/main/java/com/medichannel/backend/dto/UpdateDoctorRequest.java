package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record UpdateDoctorRequest(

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
    @Size(max = 2000)
    String qualifications,

    @NotNull
    @DecimalMin("0.00")
    @Digits(integer = 8, fraction = 2)
    BigDecimal consultationFee,

    @Size(max = 5000)
    String bio

) {}
