package com.medichannel.backend.dto;

public record SpecialisationResponse(

        Long specialisationId,
        String name,
        String description,
        boolean active

) {
}
