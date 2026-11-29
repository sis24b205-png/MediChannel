package com.medichannel.backend.service;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.net.InetAddress;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Set;

@Service
public class ManagerPaymentService {

    private static final ZoneId COLOMBO =
            ZoneId.of("Asia/Colombo");

    private final AppointmentRepository appointmentRepository;
    private final SessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public ManagerPaymentService(
            AppointmentRepository appointmentRepository,
            SessionRepository sessionRepository,
            UserRepository userRepository,
            AuditLogService auditLogService) {

        this.appointmentRepository = appointmentRepository;
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public PaymentResponse getPayment(Long appointmentId) {

        validateId(appointmentId);

        Appointment appointment = appointmentRepository
                .findById(appointmentId)
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Appointment not found"));

        return toResponse(appointment);
    }

    @Transactional
    public PaymentResponse recordPayment(
            Long managerId,
            Long appointmentId,
            PaymentRequest request,
            InetAddress ipAddress) {

        validateManager(managerId);
        validateId(appointmentId);

        if (request == null
                || request.paymentMethod() == null
                || !Set.of("CASH", "CARD")
                    .contains(request.paymentMethod())) {

            throw error(
                HttpStatus.BAD_REQUEST,
                "Invalid payment method");
        }

        Appointment initial = appointmentRepository
                .findById(appointmentId)
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Appointment not found"));

        Session session = sessionRepository
                .lockById(initial.getSessionId())
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Session not found"));

        Appointment appointment = appointmentRepository
                .lockAppointmentById(appointmentId)
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Appointment not found"));

        if (!session.getSessionId()
                .equals(appointment.getSessionId())) {

            throw error(
                HttpStatus.CONFLICT,
                "Appointment session changed");
        }

        if ("PAID".equals(appointment.getPaymentStatus())) {

            if (request.paymentMethod()
                    .equals(appointment.getPaymentMethod())) {

                return toResponse(appointment);
            }

            throw error(
                HttpStatus.CONFLICT,
                "Payment has already been recorded");
        }

        if ("CANCELLED".equals(session.getStatus())
                || "CANCELLED".equals(appointment.getStatus())) {

            throw error(
                HttpStatus.CONFLICT,
                "Cancelled appointment cannot be paid");
        }

        if (!Set.of(
                "BOOKED",
                "ARRIVED",
                "IN_CONSULTATION",
                "COMPLETED")
                .contains(appointment.getStatus())) {

            throw error(
                HttpStatus.CONFLICT,
                "Appointment is not eligible for payment");
        }

        if (!"PENDING".equals(
                appointment.getPaymentStatus())) {

            throw error(
                HttpStatus.CONFLICT,
                "Invalid payment status");
        }

        appointment.setPaymentStatus("PAID");

        appointment.setPaymentMethod(
                request.paymentMethod());

        appointment.setPaidAt(
                OffsetDateTime.now(COLOMBO));

        appointmentRepository.saveAndFlush(appointment);

        auditLogService.record(
                managerId,
                "PAYMENT_RECORDED",
                "APPOINTMENT",
                appointmentId,
                "SUCCESS",
                ipAddress);

        return toResponse(appointment);
    }

    private PaymentResponse toResponse(
            Appointment appointment) {

        return new PaymentResponse(
                appointment.getAppointmentId(),
                appointment.getBookingReference(),
                appointment.getStatus(),
                appointment.getBookedFee(),
                appointment.getPaymentStatus(),
                appointment.getPaymentMethod(),
                appointment.getPaidAt());
    }

    private void validateId(Long id) {

        if (id == null || id <= 0) {
            throw error(
                HttpStatus.BAD_REQUEST,
                "Invalid appointment ID");
        }
    }

    private void validateManager(Long userId) {

        User user = userRepository
                .findOneByUserId(userId)
                .orElseThrow(() -> error(
                    HttpStatus.FORBIDDEN,
                    "Access denied"));

        if (!user.isActive()
                || !"MANAGER".equals(user.getRole())
                || user.isMustChangePassword()
                || (user.getLockedUntil() != null
                    && user.getLockedUntil()
                        .isAfter(OffsetDateTime.now()))) {

            throw error(
                HttpStatus.FORBIDDEN,
                "Access denied");
        }
    }

    private ResponseStatusException error(
            HttpStatus status,
            String message) {

        return new ResponseStatusException(status, message);
    }
}