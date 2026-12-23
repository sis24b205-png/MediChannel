package com.medichannel.backend.dto;

public record RoomResponse(
        Long roomId,
        String roomNumber,
        String description,
        boolean active
) {}
