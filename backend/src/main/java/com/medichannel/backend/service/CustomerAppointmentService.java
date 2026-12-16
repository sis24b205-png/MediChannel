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
public class CustomerAppointmentService {

    private static final ZoneId COLOMBO =
        ZoneId.of("Asia/Colombo");

    private static final List<String> ACTIVE =
        List.of("BOOKED", "ARRIVED", "IN_CONSULTATION");

    private final AppointmentRepository appointments;
    private final ConsultationRepository consultations;
    private final SessionRepository sessions;
    private final PatientRepository patients;
    private final UserRepository users;
    private final DoctorRepository doctors;
    private final RoomRepository rooms;
    private final SpecialisationRepository specialisations;
    private final EncryptionService encryption;
    private final AuditLogService audit;
    private final RealtimeNotificationService realtime;

    public CustomerAppointmentService(
            AppointmentRepository appointments,
            SessionRepository sessions,
            PatientRepository patients,
            UserRepository users,
            DoctorRepository doctors,
            RoomRepository rooms,
            SpecialisationRepository specialisations,
            EncryptionService encryption,
            AuditLogService audit,
            RealtimeNotificationService realtime,
            ConsultationRepository consultations) {

        this.appointments = appointments;
        this.consultations = consultations;
        this.sessions = sessions;
        this.patients = patients;
        this.users = users;
        this.doctors = doctors;
        this.rooms = rooms;
        this.specialisations = specialisations;
        this.encryption = encryption;
        this.audit = audit;
        this.realtime = realtime;
    }

    private Patient requirePatient(
            Long userId, boolean lock) {

        User user = (lock
            ? users.findOneByUserId(userId)
            : users.findById(userId))
            .orElseThrow(() -> error(
                HttpStatus.FORBIDDEN, "Access denied"));

        if (!user.isActive()
                || !"CUSTOMER".equals(user.getRole())
                || user.isMustChangePassword()
                || (user.getLockedUntil() != null
                    && user.getLockedUntil()
                        .isAfter(OffsetDateTime.now()))) {

            throw error(
                HttpStatus.FORBIDDEN, "Access denied");
        }

        return patients.findByUserId(userId)
            .orElseThrow(() -> error(
                HttpStatus.NOT_FOUND,
                "Patient profile not found"));
    }

    private Session requireSession(Long sessionId) {

        return sessions.findById(sessionId)
            .orElseThrow(() -> error(
                HttpStatus.NOT_FOUND,
                "Session not found"));
    }

    private Appointment ownedAppointment(
            Patient patient, Long appointmentId) {

        return appointments.findById(appointmentId)
            .filter(a -> patient.getPatientId()
                .equals(a.getPatientId()))
            .orElseThrow(() -> error(
                HttpStatus.NOT_FOUND,
                "Appointment not found"));
    }

    private void validateAvailability(Session session) {

        if (!"OPEN".equals(session.getStatus())) {
            throw error(HttpStatus.CONFLICT,
                "Session is not open");
        }

        OffsetDateTime cutoff;

        if ("PHYSICAL".equals(session.getSessionType())) {

            cutoff = session.getStartsAt().minusHours(1);

            if (session.getRoomId() == null
                    || rooms.findById(session.getRoomId())
                        .filter(Room::isActive).isEmpty()) {

                throw error(HttpStatus.CONFLICT,
                    "Room unavailable");
            }

        } else if ("ONLINE".equals(session.getSessionType())) {

            cutoff = session.getStartsAt().minusMinutes(30);

            if (session.getRoomId() != null) {
                throw error(HttpStatus.CONFLICT,
                    "Invalid online session");
            }

        } else {
            throw error(HttpStatus.CONFLICT,
                "Invalid session type");
        }

        if (!OffsetDateTime.now(COLOMBO).isBefore(cutoff)) {
            throw error(HttpStatus.CONFLICT,
                "Booking has closed");
        }

        Doctor doctor = doctors.findById(session.getDoctorId())
            .filter(Doctor::isActive)
            .orElseThrow(() -> error(
                HttpStatus.CONFLICT, "Doctor unavailable"));

        if (users.findById(doctor.getUserId())
                .filter(u -> u.isActive()
                    && "DOCTOR".equals(u.getRole()))
                .isEmpty()) {

            throw error(HttpStatus.CONFLICT,
                "Doctor account unavailable");
        }

        if (specialisations
                .findById(doctor.getSpecialisationId())
                .filter(Specialisation::isActive)
                .isEmpty()) {

            throw error(HttpStatus.CONFLICT,
                "Specialisation unavailable");
        }
    }

    @Transactional
    public CustomerAppointmentResponse book(
            Long userId,
            CustomerBookingRequest request,
            InetAddress ip) {

        Patient patient = requirePatient(userId, true);

        Session session = sessions
            .lockById(request.sessionId())
            .orElseThrow(() -> error(
                HttpStatus.NOT_FOUND,
                "Session not found"));

        validateAvailability(session);

        if (appointments
                .existsBySessionIdAndPatientIdAndStatusIn(
                    session.getSessionId(),
                    patient.getPatientId(),
                    ACTIVE)) {

            throw error(HttpStatus.CONFLICT,
                "Active appointment already exists");
        }

        if (session.getLastIssuedNumber()
                >= session.getMaxPatients()) {

            throw error(HttpStatus.CONFLICT,
                "Session capacity reached");
        }

        int number = session.getLastIssuedNumber() + 1;

        Appointment appointment = new Appointment();

        appointment.setSessionId(session.getSessionId());
        appointment.setPatientId(patient.getPatientId());
        appointment.setAppointmentNumber(number);
        appointment.setBookingReference(
            "MC-" + UUID.randomUUID());

        appointment.setReasonEncrypted(
            encryption.encrypt(request.reason().trim()));

        appointment.setStatus("BOOKED");
        appointment.setPaymentStatus("PENDING");
        appointment.setBookedFee(session.getFee());

        session.setLastIssuedNumber(number);

        try {
            sessions.save(session);
            appointments.saveAndFlush(appointment);

        } catch (DataIntegrityViolationException ex) {

            if (ex.getMostSpecificCause() instanceof SQLException sql
                    && "23505".equals(sql.getSQLState())) {

                throw error(HttpStatus.CONFLICT,
                    "Appointment booking conflict");
            }

            throw ex;
        }

        audit.record(
            userId,
            "APPOINTMENT_BOOKED",
            "APPOINTMENT",
            appointment.getAppointmentId(),
            "SUCCESS",
            ip);

        realtime.refreshSession(session);

        return response(appointment, session);
    }

    @Transactional(readOnly = true)
    public List<CustomerAppointmentResponse> getAppointments(
            Long userId, String status) {

        Patient patient = requirePatient(userId, false);

        String filter = status == null
            ? null : status.trim().toUpperCase(Locale.ROOT);

        if (filter != null && !Set.of(
                "BOOKED", "ARRIVED", "IN_CONSULTATION",
                "COMPLETED", "NO_SHOW", "CANCELLED")
                .contains(filter)) {

            throw error(HttpStatus.BAD_REQUEST,
                "Invalid appointment status");
        }

        return appointments.findByPatientId(
                patient.getPatientId())
            .stream()
            .filter(a -> filter == null
                || filter.equals(a.getStatus()))
            .sorted(Comparator.comparing(
                Appointment::getAppointmentId).reversed())
            .map(a -> response(
                a, requireSession(a.getSessionId())))
            .toList();
    }

    @Transactional(readOnly = true)
    public CustomerAppointmentResponse getAppointment(
            Long userId, Long appointmentId) {

        Patient patient = requirePatient(userId, false);

        Appointment appointment =
            ownedAppointment(patient, appointmentId);

        return response(
            appointment,
            requireSession(appointment.getSessionId()));
    }

    private boolean canCancel(
            Appointment appointment, Session session) {

        return "BOOKED".equals(appointment.getStatus())
            && "PENDING".equals(appointment.getPaymentStatus())
            && Set.of("SCHEDULED", "OPEN")
                .contains(session.getStatus())
            && !OffsetDateTime.now(COLOMBO)
                .isAfter(session.getStartsAt().minusHours(3));
    }

    @Transactional
    public CustomerAppointmentResponse cancel(
            Long userId,
            Long appointmentId,
            InetAddress ip) {

        Patient patient = requirePatient(userId, true);

        Appointment initial =
            ownedAppointment(patient, appointmentId);

        Session session = sessions
            .lockById(initial.getSessionId())
            .orElseThrow(() -> error(
                HttpStatus.NOT_FOUND, "Session not found"));

        Appointment appointment = appointments
            .lockAppointmentById(appointmentId)
            .filter(a -> patient.getPatientId()
                .equals(a.getPatientId()))
            .filter(a -> session.getSessionId()
                .equals(a.getSessionId()))
            .orElseThrow(() -> error(
                HttpStatus.NOT_FOUND,
                "Appointment not found"));

        if ("CANCELLED".equals(appointment.getStatus())) {
            return response(appointment, session);
        }

        if (!canCancel(appointment, session)) {
            throw error(HttpStatus.CONFLICT,
                "Appointment cannot be cancelled");
        }

        appointment.setStatus("CANCELLED");
        appointment.setCancelledAt(
            OffsetDateTime.now(COLOMBO));

        appointments.saveAndFlush(appointment);

        audit.record(
            userId,
            "APPOINTMENT_CANCELLED",
            "APPOINTMENT",
            appointmentId,
            "SUCCESS",
            ip);

        realtime.refreshSession(session);
        realtime.refreshUser(userId);

        return response(appointment, session);
    }

    @Transactional(readOnly = true)
    public CustomerQueueResponse getQueue(
            Long userId, Long appointmentId) {

        Patient patient = requirePatient(userId, false);

        Appointment appointment =
            ownedAppointment(patient, appointmentId);

        Session session =
            requireSession(appointment.getSessionId());

        long ahead = 0;

        if (Set.of("BOOKED", "ARRIVED")
                .contains(appointment.getStatus())) {

            ahead = appointments
                .findBySessionIdOrderByAppointmentNumber(
                    session.getSessionId())
                .stream()
                .filter(a -> a.getAppointmentNumber()
                    < appointment.getAppointmentNumber())
                .filter(a -> ACTIVE.contains(a.getStatus()))
                .count();
        }

        return new CustomerQueueResponse(
            appointmentId,
            session.getSessionId(),
            appointment.getAppointmentNumber(),
            session.getNowServingNumber(),
            ahead,
            session.getDelayMinutes(),
            appointment.getStatus(),
            session.getStatus(),
            estimatedTime(appointment, session)
        );
    }

    private OffsetDateTime local(OffsetDateTime time) {

        return time == null ? null
            : time.atZoneSameInstant(COLOMBO)
                .toOffsetDateTime();
    }

    private OffsetDateTime estimatedTime(
            Appointment appointment, Session session) {

        return local(session.getStartsAt()
            .plusMinutes(
                (long) (appointment.getAppointmentNumber() - 1)
                * session.getMinutesPerPatient())
            .plusMinutes(session.getDelayMinutes()));
    }

    private CustomerAppointmentResponse response(
            Appointment appointment, Session session) {

        Doctor doctor = doctors.findById(session.getDoctorId())
            .orElseThrow();

        return new CustomerAppointmentResponse(
            appointment.getAppointmentId(),
            session.getSessionId(),
            doctor.getDoctorId(),
            doctor.getFullName(),
            session.getRoomId(),
            session.getSessionType(),
            appointment.getAppointmentNumber(),
            appointment.getBookingReference(),
            encryption.decrypt(
                appointment.getReasonEncrypted()),
            appointment.getStatus(),
            appointment.getPaymentStatus(),
            appointment.getPaymentMethod(),
            appointment.getBookedFee(),
            estimatedTime(appointment, session),
            local(session.getStartsAt()),
            local(appointment.getCancelledAt()),
            canCancel(appointment, session),
            "ONLINE".equals(session.getSessionType())
                ? consultations.findByAppointmentId(
                    appointment.getAppointmentId())
                    .map(Consultation::getConsultationId)
                    .orElse(null)
                : null
        );
    }

    private ResponseStatusException error(
            HttpStatus status, String message) {

        return new ResponseStatusException(status, message);
    }
}