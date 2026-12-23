package com.medichannel.backend.service;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;

import jakarta.persistence.EntityManager;
import org.springframework.context.ApplicationEventPublisher;
import com.medichannel.backend.websocket.RealtimeUpdateEvent;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.net.InetAddress;
import java.time.ZoneId;
import java.util.List;

@Service
public class OnlineConsultationService {

    private final ConsultationRepository consultationRepository;
    private final AppointmentRepository appointmentRepository;
    private final SessionRepository sessionRepository;
    private final DoctorRepository doctorRepository;
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final EncryptionService encryptionService;
    private final AuditLogService auditLogService;
    private final EntityManager entityManager;
    private final ApplicationEventPublisher eventPublisher;

    private static final ZoneId COLOMBO =
        ZoneId.of("Asia/Colombo");

    public OnlineConsultationService(
            ConsultationRepository consultationRepository,
            AppointmentRepository appointmentRepository,
            SessionRepository sessionRepository,
            DoctorRepository doctorRepository,
            PatientRepository patientRepository,
            UserRepository userRepository,
            ChatMessageRepository chatMessageRepository,
            EncryptionService encryptionService,
            AuditLogService auditLogService,
            EntityManager entityManager,
            ApplicationEventPublisher eventPublisher) {

        this.consultationRepository = consultationRepository;
        this.appointmentRepository = appointmentRepository;
        this.sessionRepository = sessionRepository;
        this.doctorRepository = doctorRepository;
        this.patientRepository = patientRepository;
        this.userRepository = userRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.encryptionService = encryptionService;
        this.auditLogService = auditLogService;
        this.entityManager = entityManager;
        this.eventPublisher = eventPublisher;
    }

    private record RoomContext(
        Consultation consultation,
        Appointment appointment,
        Session session,
        Doctor doctor,
        Patient patient,
        User actor
    ) {}

    private ResponseStatusException notFound() {
        return new ResponseStatusException(
            HttpStatus.NOT_FOUND,
            "Online consultation not found");
    }

    private RoomContext requireRoom(
            Long userId,
            Long consultationId) {

        if (consultationId == null || consultationId <= 0) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid consultation ID");
        }

        User actor = userRepository.findOneByUserId(userId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.FORBIDDEN));

        if (!actor.isActive()
                || actor.isMustChangePassword()
                || (actor.getLockedUntil() != null
                && actor.getLockedUntil().isAfter(
                    java.time.OffsetDateTime.now()))) {

            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN);
        }

        if (!List.of("DOCTOR", "CUSTOMER")
                .contains(actor.getRole())) {

            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN);
        }

        Consultation initial = consultationRepository
            .findById(consultationId)
            .orElseThrow(this::notFound);

        Appointment initialAppointment = appointmentRepository
            .findById(initial.getAppointmentId())
            .orElseThrow(this::notFound);

        Session session = sessionRepository
            .lockById(initialAppointment.getSessionId())
            .orElseThrow(this::notFound);

        entityManager.refresh(initial);
        entityManager.refresh(initialAppointment);

        Doctor doctor = doctorRepository
            .findById(session.getDoctorId())
            .orElseThrow(this::notFound);

        Patient patient = patientRepository
            .findById(initialAppointment.getPatientId())
            .orElseThrow(this::notFound);

        boolean allowed =
            ("DOCTOR".equals(actor.getRole())
                && doctor.getUserId().equals(userId)
                && doctor.isActive())
            ||
            ("CUSTOMER".equals(actor.getRole())
                && patient.getUserId().equals(userId));

        if (!allowed || !"ONLINE".equals(session.getSessionType())) {
            throw notFound();
        }

        return new RoomContext(
            initial,
            initialAppointment,
            session,
            doctor,
            patient,
            actor);
    }

    private boolean isReadOnly(RoomContext room) {

        return room.consultation().getEndedAt() != null
            || !"IN_PROGRESS".equals(
                room.session().getStatus())
            || !"IN_CONSULTATION".equals(
                room.appointment().getStatus());
    }

    @Transactional
    public OnlineConsultationRoomResponse getRoom(
            Long userId,
            Long consultationId,
            InetAddress ipAddress) {

        RoomContext room = requireRoom(
            userId, consultationId);

        Consultation c = room.consultation();

        auditLogService.record(
            userId,
            "ONLINE_ROOM_VIEWED",
            "CONSULTATION",
            consultationId,
            "SUCCESS",
            ipAddress);

        return new OnlineConsultationRoomResponse(
            c.getConsultationId(),
            room.appointment().getAppointmentId(),
            room.session().getSessionId(),
            room.doctor().getDoctorId(),
            room.patient().getPatientId(),
            room.appointment().getStatus(),
            room.session().getStatus(),
            isReadOnly(room),
            c.getStartedAt() == null ? null :
                c.getStartedAt()
                    .atZoneSameInstant(COLOMBO)
                    .toOffsetDateTime(),
            c.getEndedAt() == null ? null :
                c.getEndedAt()
                    .atZoneSameInstant(COLOMBO)
                    .toOffsetDateTime()
        );
    }

    @Transactional
    public List<ChatMessageResponse> getMessages(
            Long userId,
            Long consultationId,
            InetAddress ipAddress) {

        RoomContext room = requireRoom(
            userId, consultationId);

        List<ChatMessageResponse> messages =
            chatMessageRepository
                .findByConsultationIdOrderBySentAtAscMessageIdAsc(
                    consultationId)
                .stream()
                .map(message -> toResponse(message, room))
                .toList();

        auditLogService.record(
            userId,
            "ONLINE_CHAT_VIEWED",
            "CONSULTATION",
            consultationId,
            "SUCCESS",
            ipAddress);

        return messages;
    }

    @Transactional
    public ChatMessageResponse sendMessage(
            Long userId,
            Long consultationId,
            ChatMessageRequest request,
            InetAddress ipAddress) {

        RoomContext room = requireRoom(
            userId, consultationId);

        if (isReadOnly(room)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Consultation chat is read-only");
        }

        if (request == null
                || request.message() == null
                || request.message().isBlank()
                || request.message().length() > 1000) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid message");
        }

        ChatMessage message = new ChatMessage();

        message.setConsultationId(consultationId);
        message.setSenderUserId(userId);
        message.setMessageEncrypted(
            encryptionService.encrypt(
                request.message().trim()));

        message = chatMessageRepository.saveAndFlush(message);

        entityManager.refresh(message);

        auditLogService.record(
            userId,
            "ONLINE_CHAT_MESSAGE_SENT",
            "CONSULTATION",
            consultationId,
            "SUCCESS",
            ipAddress);

        eventPublisher.publishEvent(
            new RealtimeUpdateEvent(
                room.doctor().getUserId()));

        eventPublisher.publishEvent(
            new RealtimeUpdateEvent(
                room.patient().getUserId()));

        return toResponse(message, room);
    }

    private ChatMessageResponse toResponse(
            ChatMessage message,
            RoomContext room) {

        String senderRole;

        if (room.doctor().getUserId()
                .equals(message.getSenderUserId())) {

            senderRole = "DOCTOR";

        } else if (room.patient().getUserId()
                .equals(message.getSenderUserId())) {

            senderRole = "CUSTOMER";

        } else {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Invalid chat participant");
        }

        return new ChatMessageResponse(
            message.getMessageId(),
            message.getConsultationId(),
            message.getSenderUserId(),
            senderRole,
            encryptionService.decrypt(
                message.getMessageEncrypted()),
            message.getSentAt() == null ? null :
                message.getSentAt()
                    .atZoneSameInstant(COLOMBO)
                    .toOffsetDateTime()
        );
    }
}