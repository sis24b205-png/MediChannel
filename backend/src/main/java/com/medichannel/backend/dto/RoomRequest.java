package com.medichannel.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RoomRequest(

        @NotBlank
        @Size(max = 30)
        String roomNumber,

        @Size(max = 2000)
        String description
) {}
