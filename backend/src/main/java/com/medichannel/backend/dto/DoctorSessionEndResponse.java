package com.medichannel.backend.dto;

public record DoctorSessionEndResponse(
        Long sessionId,
        Long doctorId,
        String sessionType,
        String status,
        Integer nowServingNumber,
        Integer lastIssuedNumber,
        long totalAppointments,
        long completedAppointments,
        long noShowAppointments,
        long cancelledAppointments,
        boolean alreadyEnded,
        String message
) {
}