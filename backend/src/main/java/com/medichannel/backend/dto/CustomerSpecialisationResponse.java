package com.medichannel.backend.dto;

public record CustomerSpecialisationResponse(
    Long specialisationId,
    String name,
    String description
) {}