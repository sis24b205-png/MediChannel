package com.medichannel.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SpecialisationRequest(

        @NotBlank
        @Size(max = 100)
        String name,

        @Size(max = 2000)
        String description

) {
}
