package com.medichannel.backend.dto;

public record DoctorCallNextResponse(

        Long sessionId,
        Long doctorId,
        Long appointmentId,
        Long patientId,
        Long consultationId,
        Integer appointmentNumber,
        String bookingReference,
        String sessionType,
        String sessionStatus,
        String appointmentStatus,
        String paymentStatus,
        Integer nowServingNumber,
        boolean patientCalled,
        String message

) {
}