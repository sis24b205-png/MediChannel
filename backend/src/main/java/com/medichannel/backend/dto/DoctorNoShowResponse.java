package com.medichannel.backend.dto;

public record DoctorNoShowResponse(

        Long appointmentId,
        Long sessionId,
        Long doctorId,
        Long patientId,
        Integer appointmentNumber,
        String appointmentStatus,
        String sessionStatus,
        String paymentStatus,
        Integer nowServingNumber,
        boolean consultationEnded,
        String message

) {
}