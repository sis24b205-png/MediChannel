package com.medichannel.backend.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record PaymentResponse(

    Long appointmentId,
    String bookingReference,
    String appointmentStatus,
    BigDecimal bookedFee,
    String paymentStatus,
    String paymentMethod,
    OffsetDateTime paidAt

) {}