package com.medichannel.backend.service;

import com.medichannel.backend.entity.Appointment;
import com.medichannel.backend.entity.Notification;
import com.medichannel.backend.entity.Session;

import com.medichannel.backend.repository.AppointmentRepository;
import com.medichannel.backend.repository.PatientRepository;
import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.NotificationRepository;

import com.medichannel.backend.websocket.RealtimeUpdateEvent;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;

import java.util.HashSet;
import java.util.Set;

@Service
@Transactional(propagation = Propagation.MANDATORY)
public class RealtimeNotificationService {

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final NotificationRepository notificationRepository;
    private final ApplicationEventPublisher eventPublisher;

    public RealtimeNotificationService(
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            DoctorRepository doctorRepository,
            NotificationRepository notificationRepository,
            ApplicationEventPublisher eventPublisher) {

        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.notificationRepository = notificationRepository;
        this.eventPublisher = eventPublisher;
    }

    public void refreshUser(Long userId) {

        if (userId != null) {
            eventPublisher.publishEvent(
                new RealtimeUpdateEvent(userId));
        }
    }

    public void refreshSession(Session session) {

        Set<Long> recipients = new HashSet<>();

        doctorRepository.findById(session.getDoctorId())
            .ifPresent(doctor ->
                recipients.add(doctor.getUserId()));

        for (Appointment appointment :
                appointmentRepository
                    .findBySessionIdOrderByAppointmentNumber(
                        session.getSessionId())) {

            if ("CANCELLED".equals(appointment.getStatus())
                    && !"CANCELLED".equals(session.getStatus())) {
                continue;
            }

            patientRepository
                .findById(appointment.getPatientId())
                .ifPresent(patient ->
                    recipients.add(patient.getUserId()));
        }

        recipients.forEach(this::refreshUser);
    }

    public void patientCalled(
            Session session,
            Appointment calledAppointment) {

        createNotification(
            calledAppointment,
            "CALLED",
            "Your appointment number "
                + calledAppointment.getAppointmentNumber()
                + " has been called.");

        long targetNumber =
            (long) calledAppointment.getAppointmentNumber() + 3;

        for (Appointment appointment :
                appointmentRepository
                    .findBySessionIdOrderByAppointmentNumber(
                        session.getSessionId())) {

            if (appointment.getAppointmentNumber() == targetNumber
                    && Set.of("BOOKED", "ARRIVED")
                        .contains(appointment.getStatus())) {

                createNotification(
                    appointment,
                    "THREE_AWAY",
                    "Your appointment number "
                        + appointment.getAppointmentNumber()
                        + " is three numbers away. Please be ready.");
            }
        }

        refreshSession(session);
    }

    private void createNotification(
            Appointment appointment,
            String type,
            String message) {

        var patient = patientRepository
            .findById(appointment.getPatientId())
            .orElseThrow(() ->
                new IllegalStateException(
                    "Patient record not found"));

        Notification notification = new Notification();

        notification.setRecipientUserId(
            patient.getUserId());

        notification.setSessionId(
            appointment.getSessionId());

        notification.setAppointmentId(
            appointment.getAppointmentId());

        notification.setNotificationType(type);
        notification.setMessage(message);

        notificationRepository.save(notification);
    }
}