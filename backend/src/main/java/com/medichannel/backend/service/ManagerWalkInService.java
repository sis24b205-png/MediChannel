package com.medichannel.backend.service;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.dao.DataIntegrityViolationException;

import java.net.InetAddress;
import java.time.*;
import java.util.*;
import java.sql.SQLException;

@Service
public class ManagerWalkInService {

    private static final ZoneId COLOMBO =
            ZoneId.of("Asia/Colombo");

    private static final List<String> ACTIVE_STATUSES =
            List.of("BOOKED", "ARRIVED", "IN_CONSULTATION");

    private final AppointmentRepository appointmentRepository;
    private final SessionRepository sessionRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final RoomRepository roomRepository;
    private final UserRepository userRepository;
    private final EncryptionService encryptionService;
    private final AuditLogService auditLogService;

    public ManagerWalkInService(
            AppointmentRepository appointmentRepository,
            SessionRepository sessionRepository,
            PatientRepository patientRepository,
            DoctorRepository doctorRepository,
            RoomRepository roomRepository,
            UserRepository userRepository,
            EncryptionService encryptionService,
            AuditLogService auditLogService) {

        this.appointmentRepository = appointmentRepository;
        this.sessionRepository = sessionRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
        this.encryptionService = encryptionService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public WalkInResponse createWalkIn(
            Long managerId,
            WalkInRequest request,
            InetAddress ipAddress) {

        validateManager(managerId);

        Session session = sessionRepository
                .lockById(request.sessionId())
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Session not found"));

        if (!"PHYSICAL".equals(session.getSessionType())) {
            throw error(HttpStatus.BAD_REQUEST,
                    "Walk-in requires a physical session");
        }

        if (!"OPEN".equals(session.getStatus())) {
            throw error(HttpStatus.CONFLICT,
                    "Session is not open for booking");
        }

        OffsetDateTime now = OffsetDateTime.now(COLOMBO);

        OffsetDateTime cutoff =
                session.getStartsAt().minusHours(1);

        if (!now.isBefore(cutoff)) {
            throw error(HttpStatus.CONFLICT,
                    "Booking has closed");
        }

        Doctor doctor = doctorRepository
                .findById(session.getDoctorId())
                .orElseThrow(() -> error(
                    HttpStatus.CONFLICT,
                    "Doctor unavailable"));

        User doctorUser = userRepository
                .findById(doctor.getUserId())
                .orElseThrow(() -> error(
                    HttpStatus.CONFLICT,
                    "Doctor account unavailable"));

        if (!doctor.isActive()
                || !doctorUser.isActive()
                || !"DOCTOR".equals(doctorUser.getRole())) {

            throw error(HttpStatus.CONFLICT,
                    "Doctor unavailable");
        }

        if (session.getRoomId() == null) {
            throw error(HttpStatus.CONFLICT,
                    "Room unavailable");
        }

        Room room = roomRepository
                .findById(session.getRoomId())
                .orElseThrow(() -> error(
                    HttpStatus.CONFLICT,
                    "Room unavailable"));

        if (!room.isActive()) {
            throw error(HttpStatus.CONFLICT,
                    "Room unavailable");
        }

        Patient patient = patientRepository
                .findById(request.patientId())
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Patient not found"));

        User patientUser = userRepository
                .findById(patient.getUserId())
                .orElseThrow(() -> error(
                    HttpStatus.CONFLICT,
                    "Patient account unavailable"));

        if (!patientUser.isActive()
                || !"CUSTOMER".equals(patientUser.getRole())) {

            throw error(HttpStatus.CONFLICT,
                    "Patient account unavailable");
        }

        if (appointmentRepository
                .existsBySessionIdAndPatientIdAndStatusIn(
                    session.getSessionId(),
                    patient.getPatientId(),
                    ACTIVE_STATUSES)) {

            throw error(HttpStatus.CONFLICT,
                    "Patient already has an active appointment");
        }

        if (session.getLastIssuedNumber()
                >= session.getMaxPatients()) {

            throw error(HttpStatus.CONFLICT,
                    "Session capacity reached");
        }

        int nextNumber =
                session.getLastIssuedNumber() + 1;

        Appointment appointment = new Appointment();

        appointment.setSessionId(session.getSessionId());
        appointment.setPatientId(patient.getPatientId());
        appointment.setAppointmentNumber(nextNumber);

        appointment.setBookingReference(
                "MC-" + UUID.randomUUID());

        appointment.setReasonEncrypted(
                encryptionService.encrypt(
                    "Reason not provided at reception"));

        appointment.setStatus("BOOKED");
        appointment.setPaymentStatus("PENDING");
        appointment.setBookedFee(session.getFee());

        session.setLastIssuedNumber(nextNumber);

        try {

            sessionRepository.save(session);

            appointmentRepository.saveAndFlush(appointment);

        } catch (DataIntegrityViolationException ex) {

            if (ex.getMostSpecificCause() instanceof SQLException sql
                    && "23505".equals(sql.getSQLState())) {

                throw error(HttpStatus.CONFLICT,
                        "Appointment booking conflict");
            }

            throw ex;
        }

        OffsetDateTime estimatedTime =
                session.getStartsAt()
                    .plusMinutes(
                        (long) (nextNumber - 1)
                        * session.getMinutesPerPatient())
                    .plusMinutes(session.getDelayMinutes())
                    .atZoneSameInstant(COLOMBO)
                    .toOffsetDateTime();

        auditLogService.record(
                managerId,
                "WALK_IN_BOOKED",
                "APPOINTMENT",
                appointment.getAppointmentId(),
                "SUCCESS",
                ipAddress);

        return new WalkInResponse(
                appointment.getAppointmentId(),
                patient.getPatientId(),
                session.getSessionId(),
                session.getRoomId(),
                nextNumber,
                appointment.getBookingReference(),
                appointment.getStatus(),
                appointment.getPaymentStatus(),
                appointment.getBookedFee(),
                estimatedTime);
    }

    private void validateManager(Long userId) {

        User user = userRepository.findOneByUserId(userId)
                .orElseThrow(() -> error(
                    HttpStatus.FORBIDDEN,
                    "Access denied"));

        if (!user.isActive()
                || !"MANAGER".equals(user.getRole())
                || user.isMustChangePassword()
                || (user.getLockedUntil() != null
                    && user.getLockedUntil()
                        .isAfter(OffsetDateTime.now()))) {

            throw error(HttpStatus.FORBIDDEN,
                    "Access denied");
        }
    }

    private ResponseStatusException error(
            HttpStatus status,
            String message) {

        return new ResponseStatusException(status, message);
    }
}
