package com.medichannel.backend.dto;

import jakarta.validation.constraints.NotNull;

public record SpecialisationStatusRequest(

        @NotNull
        Boolean active

) {
}
