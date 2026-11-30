package com.medichannel.backend.service;

import com.medichannel.backend.dto.ConsultationRecordRequest;
import com.medichannel.backend.dto.ConsultationRecordResponse;

import com.medichannel.backend.entity.Appointment;
import com.medichannel.backend.entity.Consultation;
import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.Session;

import com.medichannel.backend.repository.AppointmentRepository;
import com.medichannel.backend.repository.ConsultationRepository;
import com.medichannel.backend.repository.SessionRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.time.OffsetDateTime;
import java.time.ZoneId;

@Service
public class DoctorConsultationService {


    @org.springframework.beans.factory.annotation.Autowired
    private RealtimeNotificationService realtimeNotificationService;

    private static final ZoneId COLOMBO =
            ZoneId.of("Asia/Colombo");

    private final DoctorProfileService doctorProfileService;
    private final AppointmentRepository appointmentRepository;
    private final ConsultationRepository consultationRepository;
    private final SessionRepository sessionRepository;
    private final EncryptionService encryptionService;
    private final AuditLogService auditLogService;
    private final EntityManager entityManager;

    public DoctorConsultationService(
            DoctorProfileService doctorProfileService,
            AppointmentRepository appointmentRepository,
            ConsultationRepository consultationRepository,
            SessionRepository sessionRepository,
            EncryptionService encryptionService,
            AuditLogService auditLogService,
            EntityManager entityManager) {

        this.doctorProfileService = doctorProfileService;
        this.appointmentRepository = appointmentRepository;
        this.consultationRepository = consultationRepository;
        this.sessionRepository = sessionRepository;
        this.encryptionService = encryptionService;
        this.auditLogService = auditLogService;
        this.entityManager = entityManager;
    }

    private record ConsultationContext(
            Doctor doctor,
            Session session,
            Appointment appointment,
            Consultation consultation) {
    }

    @Transactional
    public ConsultationRecordResponse getConsultation(
            Long userId,
            Long appointmentId,
            InetAddress ipAddress) {

        ConsultationContext context =
                requireOwnedConsultation(
                    userId,
                    appointmentId);

        ConsultationRecordResponse response =
                toResponse(context);

        auditLogService.record(
                userId,
                "DOCTOR_CONSULTATION_VIEWED",
                "CONSULTATION",
                context.consultation().getConsultationId(),
                "SUCCESS",
                ipAddress);

        return response;
    }

    @Transactional
    public ConsultationRecordResponse updateConsultation(
            Long userId,
            Long appointmentId,
            ConsultationRecordRequest request,
            InetAddress ipAddress) {

        ConsultationContext context =
                requireOwnedConsultation(
                    userId,
                    appointmentId);

        if (!isEditable(context)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Consultation is not editable");
        }

        Consultation consultation =
                context.consultation();

        consultation.setDiagnosisEncrypted(
                encryptionService.encrypt(
                    request.diagnosis().trim()));

        consultation.setAdviceEncrypted(
                encryptionService.encrypt(
                    normalizeOptional(request.advice())));

        consultation.setPrescriptionEncrypted(
                encryptionService.encrypt(
                    normalizeOptional(request.prescription())));

        consultationRepository.saveAndFlush(
                consultation);

        ConsultationRecordResponse response =
                toResponse(context);

        auditLogService.record(
                userId,
                "DOCTOR_CONSULTATION_UPDATED",
                "CONSULTATION",
                consultation.getConsultationId(),
                "SUCCESS",
                ipAddress);

        return response;
    }

    private ConsultationContext requireOwnedConsultation(
            Long userId,
            Long appointmentId) {

        if (appointmentId == null || appointmentId <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid appointment ID");
        }

        Doctor doctor =
                doctorProfileService.requireActiveDoctor(
                    userId);

        Appointment appointment =
                appointmentRepository.findOwnedAppointment(
                    appointmentId,
                    doctor.getDoctorId())
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Appointment not found"));

        Session session =
                sessionRepository.lockOwnedSession(
                    appointment.getSessionId(),
                    doctor.getDoctorId())
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Appointment not found"));

        entityManager.refresh(
                appointment,
                LockModeType.PESSIMISTIC_WRITE);

        if (!session.getSessionId().equals(
                appointment.getSessionId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment changed");
        }

        Consultation consultation =
                consultationRepository
                    .findByAppointmentId(appointmentId)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Consultation not found"));

        entityManager.refresh(
                consultation,
                LockModeType.PESSIMISTIC_WRITE);

        return new ConsultationContext(
                doctor,
                session,
                appointment,
                consultation);
    }

    private boolean isEditable(
            ConsultationContext context) {

        return "IN_PROGRESS".equals(
                    context.session().getStatus())

                && "IN_CONSULTATION".equals(
                    context.appointment().getStatus())

                && context.consultation().getEndedAt() == null;
    }

    private String normalizeOptional(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }

    private OffsetDateTime localTime(
            OffsetDateTime value) {

        if (value == null) {
            return null;
        }

        return value.atZoneSameInstant(COLOMBO)
                .toOffsetDateTime();
    }

    private ConsultationRecordResponse toResponse(
            ConsultationContext context) {

        Consultation consultation =
                context.consultation();

        Appointment appointment =
                context.appointment();

        return new ConsultationRecordResponse(

                consultation.getConsultationId(),
                appointment.getAppointmentId(),
                context.session().getSessionId(),
                context.doctor().getDoctorId(),
                appointment.getPatientId(),

                appointment.getStatus(),

                encryptionService.decrypt(
                    consultation.getDiagnosisEncrypted()),

                encryptionService.decrypt(
                    consultation.getAdviceEncrypted()),

                encryptionService.decrypt(
                    consultation.getPrescriptionEncrypted()),

                localTime(consultation.getStartedAt()),
                localTime(consultation.getEndedAt()),

                isEditable(context)
        );
    }


    @Transactional
    public com.medichannel.backend.dto.ConsultationCompleteResponse
            completeConsultation(
                Long userId,
                Long appointmentId,
                InetAddress ipAddress) {

        ConsultationContext context =
                requireOwnedConsultation(
                    userId,
                    appointmentId);

        Session session = context.session();

        Appointment appointment =
                context.appointment();

        Consultation consultation =
                context.consultation();

        if (!isEditable(context)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Consultation cannot be completed");
        }

        if (!java.util.Objects.equals(
                session.getNowServingNumber(),
                appointment.getAppointmentNumber())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment is not currently being served");
        }

        if (consultation.getDiagnosisEncrypted() == null
                || consultation.getDiagnosisEncrypted().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Diagnosis must be saved before completion");
        }

        String diagnosis = encryptionService.decrypt(
                consultation.getDiagnosisEncrypted());

        if (diagnosis == null || diagnosis.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Diagnosis must be saved before completion");
        }

        long activeConsultations =
                appointmentRepository
                    .countBySessionIdAndStatusIn(
                        session.getSessionId(),
                        java.util.List.of("IN_CONSULTATION"));

        if (activeConsultations != 1) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid consultation queue state");
        }

        OffsetDateTime endedAt =
                OffsetDateTime.now(COLOMBO);

        if (consultation.getStartedAt() == null
                || endedAt.isBefore(
                    consultation.getStartedAt())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid consultation time");
        }

        consultation.setEndedAt(endedAt);

        appointment.setStatus("COMPLETED");

        session.setNowServingNumber(null);

        consultationRepository.saveAndFlush(
                consultation);

        appointmentRepository.saveAndFlush(
                appointment);

        sessionRepository.saveAndFlush(session);

        auditLogService.record(
                userId,
                "DOCTOR_CONSULTATION_COMPLETED",
                "CONSULTATION",
                consultation.getConsultationId(),
                "SUCCESS",
                ipAddress);

        realtimeNotificationService.refreshSession(session);

        return new com.medichannel.backend.dto
                .ConsultationCompleteResponse(

                    consultation.getConsultationId(),
                    appointment.getAppointmentId(),
                    session.getSessionId(),
                    context.doctor().getDoctorId(),
                    appointment.getPatientId(),
                    appointment.getAppointmentNumber(),
                    appointment.getStatus(),
                    session.getStatus(),
                    appointment.getPaymentStatus(),
                    localTime(consultation.getStartedAt()),
                    localTime(consultation.getEndedAt()),
                    session.getNowServingNumber(),
                    false,
                    "Consultation completed successfully"
                );
    }


    @Transactional
    public com.medichannel.backend.dto.DoctorNoShowResponse
            markNoShow(
                Long userId,
                Long appointmentId,
                InetAddress ipAddress) {

        if (appointmentId == null || appointmentId <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid appointment ID");
        }

        Doctor doctor =
                doctorProfileService.requireActiveDoctor(
                    userId);

        Appointment appointment =
                appointmentRepository.findOwnedAppointment(
                    appointmentId,
                    doctor.getDoctorId())
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Appointment not found"));

        Session session =
                sessionRepository.lockOwnedSession(
                    appointment.getSessionId(),
                    doctor.getDoctorId())
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Appointment not found"));

        entityManager.refresh(
                appointment,
                LockModeType.PESSIMISTIC_WRITE);

        if (!session.getSessionId().equals(
                appointment.getSessionId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment changed");
        }

        if (!"IN_PROGRESS".equals(session.getStatus())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Session is not in progress");
        }

        String status = appointment.getStatus();

        boolean booked = "BOOKED".equals(status);

        boolean inConsultation =
                "IN_CONSULTATION".equals(status);

        if (!booked && !inConsultation) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Appointment cannot be marked as no-show");
        }

        var consultationOptional =
                consultationRepository.findByAppointmentId(
                    appointmentId);

        boolean consultationEnded = false;

        if (inConsultation) {

            if (!java.util.Objects.equals(
                    session.getNowServingNumber(),
                    appointment.getAppointmentNumber())) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Invalid current queue state");
            }

            long activeConsultations =
                    appointmentRepository
                        .countBySessionIdAndStatusIn(
                            session.getSessionId(),
                            java.util.List.of(
                                "IN_CONSULTATION"));

            if (activeConsultations != 1) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Invalid consultation queue state");
            }

            Consultation consultation =
                    consultationOptional.orElseThrow(() ->
                        new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Consultation not found"));

            entityManager.refresh(
                    consultation,
                    LockModeType.PESSIMISTIC_WRITE);

            if (consultation.getEndedAt() != null) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Consultation has already ended");
            }

            if (consultation.getDiagnosisEncrypted() != null
                    || consultation.getAdviceEncrypted() != null
                    || consultation.getPrescriptionEncrypted() != null) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Medical records already exist");
            }

            OffsetDateTime endedAt =
                    OffsetDateTime.now(COLOMBO);

            if (consultation.getStartedAt() == null
                    || endedAt.isBefore(
                        consultation.getStartedAt())) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Invalid consultation time");
            }

            consultation.setEndedAt(endedAt);

            consultationRepository.saveAndFlush(
                    consultation);

            session.setNowServingNumber(null);

            consultationEnded = true;

        } else {

            if (consultationOptional.isPresent()) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Unexpected consultation record");
            }

            if (java.util.Objects.equals(
                    session.getNowServingNumber(),
                    appointment.getAppointmentNumber())) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Invalid appointment queue state");
            }
        }

        appointment.setStatus("NO_SHOW");

        appointmentRepository.saveAndFlush(
                appointment);

        sessionRepository.saveAndFlush(session);

        auditLogService.record(
                userId,
                "DOCTOR_PATIENT_NO_SHOW",
                "APPOINTMENT",
                appointmentId,
                "SUCCESS",
                ipAddress);

        realtimeNotificationService.refreshSession(session);

        return new com.medichannel.backend.dto
                .DoctorNoShowResponse(

                    appointment.getAppointmentId(),
                    session.getSessionId(),
                    doctor.getDoctorId(),
                    appointment.getPatientId(),
                    appointment.getAppointmentNumber(),
                    appointment.getStatus(),
                    session.getStatus(),
                    appointment.getPaymentStatus(),
                    session.getNowServingNumber(),
                    consultationEnded,
                    "Patient marked as no-show successfully"
                );
    }
}