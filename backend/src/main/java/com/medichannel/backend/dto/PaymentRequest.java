package com.medichannel.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record PaymentRequest(

    @NotBlank
    @Pattern(regexp = "CASH|CARD")
    String paymentMethod

) {}