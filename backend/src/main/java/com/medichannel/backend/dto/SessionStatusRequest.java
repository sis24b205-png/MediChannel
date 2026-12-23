package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;

public record SessionStatusRequest(

    @NotBlank
    @Pattern(regexp = "SCHEDULED|OPEN")
    String status

) {}
