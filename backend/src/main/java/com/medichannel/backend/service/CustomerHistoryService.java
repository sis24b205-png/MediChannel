package com.medichannel.backend.service;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;

import jakarta.persistence.EntityManager;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.*;

import java.net.InetAddress;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.*;

@Service
public class CustomerHistoryService {

    private static final ZoneId COLOMBO =
        ZoneId.of("Asia/Colombo");

    private final PatientRepository patients;
    private final AppointmentRepository appointments;
    private final ConsultationRepository consultations;
    private final SessionRepository sessions;
    private final DoctorRepository doctors;
    private final FeedbackRepository feedback;
    private final NoticeRepository notices;
    private final UserRepository users;
    private final EncryptionService encryption;
    private final AuditLogService audit;
    private final EntityManager entityManager;

    public CustomerHistoryService(
            PatientRepository patients,
            AppointmentRepository appointments,
            ConsultationRepository consultations,
            SessionRepository sessions,
            DoctorRepository doctors,
            FeedbackRepository feedback,
            NoticeRepository notices,
            UserRepository users,
            EncryptionService encryption,
            AuditLogService audit,
            EntityManager entityManager) {

        this.patients = patients;
        this.appointments = appointments;
        this.consultations = consultations;
        this.sessions = sessions;
        this.doctors = doctors;
        this.feedback = feedback;
        this.notices = notices;
        this.users = users;
        this.encryption = encryption;
        this.audit = audit;
        this.entityManager = entityManager;
    }

    @Transactional(readOnly = true)
    public List<CustomerConsultationResponse>
            getConsultations(Long userId) {

        Patient patient = requirePatient(userId);

        List<CustomerConsultationResponse> result =
            new ArrayList<>();

        for (Appointment appointment :
                appointments.findByPatientId(
                    patient.getPatientId())) {

            if (!"COMPLETED".equals(
                    appointment.getStatus())) {
                continue;
            }

            consultations.findByAppointmentId(
                appointment.getAppointmentId())
                .filter(c -> c.getEndedAt() != null)
                .ifPresent(c ->
                    result.add(toConsultation(c, appointment)));
        }

        result.sort(
            Comparator.comparing(
                CustomerConsultationResponse::endedAt)
                .reversed());

        return result;
    }

    @Transactional(readOnly = true)
    public CustomerConsultationResponse getConsultation(
            Long userId, Long consultationId) {

        validateId(consultationId);

        Patient patient = requirePatient(userId);

        Consultation consultation =
            consultations.findById(consultationId)
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Consultation not found"));

        Appointment appointment =
            ownedAppointment(
                patient,
                consultation.getAppointmentId());

        if (!"COMPLETED".equals(appointment.getStatus())
                || consultation.getEndedAt() == null) {

            throw error(HttpStatus.NOT_FOUND,
                "Consultation not found");
        }

        return toConsultation(consultation, appointment);
    }

    @Transactional
    public CustomerFeedbackResponse submitFeedback(
            Long userId,
            Long appointmentId,
            CustomerFeedbackRequest request,
            InetAddress ipAddress) {

        validateId(appointmentId);

        User user = users.findOneByUserId(userId)
            .orElseThrow(() -> error(
                HttpStatus.FORBIDDEN, "Access denied"));

        if (!user.isActive()
                || !"CUSTOMER".equals(user.getRole())
                || user.isMustChangePassword()
                || (user.getLockedUntil() != null
                    && user.getLockedUntil()
                        .isAfter(OffsetDateTime.now()))) {

            throw error(HttpStatus.FORBIDDEN,
                "Access denied");
        }

        Patient patient = requirePatient(userId);

        Appointment appointment =
            appointments.lockAppointmentById(appointmentId)
                .filter(a -> Objects.equals(
                    a.getPatientId(),
                    patient.getPatientId()))
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Appointment not found"));

        if (!"COMPLETED".equals(appointment.getStatus())) {

            throw error(HttpStatus.CONFLICT,
                "Only completed appointments allow feedback");
        }

        if (feedback.findByAppointmentId(
                appointmentId).isPresent()) {

            throw error(HttpStatus.CONFLICT,
                "Feedback already submitted");
        }

        if (request.rating() == null
                || request.rating() < 1
                || request.rating() > 5) {

            throw error(HttpStatus.BAD_REQUEST,
                "Rating must be between 1 and 5");
        }

        Feedback item = new Feedback();

        item.setAppointmentId(appointmentId);
        item.setRating(request.rating());

        String comment = request.comment() == null
            ? null : request.comment().trim();

        item.setComment(
            comment == null || comment.isEmpty()
                ? null : comment);

        item.setModerationStatus("PENDING");

        Feedback saved = feedback.saveAndFlush(item);

        entityManager.refresh(saved);

        audit.record(
            userId,
            "FEEDBACK_SUBMITTED",
            "FEEDBACK",
            saved.getFeedbackId(),
            "SUCCESS",
            ipAddress);

        return toFeedback(saved);
    }

    @Transactional(readOnly = true)
    public CustomerFeedbackResponse getFeedback(
            Long userId, Long appointmentId) {

        Patient patient = requirePatient(userId);

        ownedAppointment(patient, appointmentId);

        Feedback item =
            feedback.findByAppointmentId(appointmentId)
                .filter(f -> !"DELETED".equals(
                    f.getModerationStatus()))
                .orElseThrow(() -> error(
                    HttpStatus.NOT_FOUND,
                    "Feedback not found"));

        return toFeedback(item);
    }

    @Transactional(readOnly = true)
    public Page<CustomerNoticeResponse> getNotices(
            int page, int size) {

        if (page < 0 || size < 1 || size > 100) {

            throw error(HttpStatus.BAD_REQUEST,
                "Invalid pagination");
        }

        return notices.findVisibleNotices(
            OffsetDateTime.now(COLOMBO),
            PageRequest.of(page, size))
            .map(n -> new CustomerNoticeResponse(
                n.getNoticeId(),
                n.getTitle(),
                n.getContent(),
                local(n.getPublishedAt()),
                local(n.getExpiresAt())));
    }

    private Patient requirePatient(Long userId) {

        return patients.findByUserId(userId)
            .orElseThrow(() -> error(
                HttpStatus.FORBIDDEN,
                "Patient profile not found"));
    }

    private Appointment ownedAppointment(
            Patient patient, Long appointmentId) {

        validateId(appointmentId);

        return appointments.findById(appointmentId)
            .filter(a -> Objects.equals(
                a.getPatientId(),
                patient.getPatientId()))
            .orElseThrow(() -> error(
                HttpStatus.NOT_FOUND,
                "Appointment not found"));
    }

    private CustomerConsultationResponse toConsultation(
            Consultation c, Appointment a) {

        Session session = sessions.findById(a.getSessionId())
            .orElseThrow(() -> error(
                HttpStatus.NOT_FOUND, "Session not found"));

        Doctor doctor = doctors.findById(session.getDoctorId())
            .orElseThrow(() -> error(
                HttpStatus.NOT_FOUND, "Doctor not found"));

        return new CustomerConsultationResponse(
            c.getConsultationId(),
            a.getAppointmentId(),
            session.getSessionId(),
            doctor.getDoctorId(),
            doctor.getFullName(),
            encryption.decrypt(c.getDiagnosisEncrypted()),
            encryption.decrypt(c.getAdviceEncrypted()),
            encryption.decrypt(c.getPrescriptionEncrypted()),
            local(c.getStartedAt()),
            local(c.getEndedAt()));
    }

    private CustomerFeedbackResponse toFeedback(Feedback f) {

        return new CustomerFeedbackResponse(
            f.getFeedbackId(),
            f.getAppointmentId(),
            f.getRating(),
            f.getComment(),
            f.getModerationStatus(),
            local(f.getCreatedAt()));
    }

    private OffsetDateTime local(OffsetDateTime time) {

        return time == null ? null :
            time.atZoneSameInstant(COLOMBO)
                .toOffsetDateTime();
    }

    private void validateId(Long id) {

        if (id == null || id <= 0) {

            throw error(HttpStatus.BAD_REQUEST,
                "Invalid ID");
        }
    }

    private ResponseStatusException error(
            HttpStatus status, String message) {

        return new ResponseStatusException(status, message);
    }
}