package com.medichannel.backend.controller;

import com.medichannel.backend.dto.ConsultationRecordRequest;
import com.medichannel.backend.dto.ConsultationRecordResponse;

import com.medichannel.backend.service.DoctorConsultationService;
import com.medichannel.backend.service.AuditLogService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.net.UnknownHostException;

@RestController
@RequestMapping("/api/doctor/appointments")
public class DoctorConsultationController {

    private final DoctorConsultationService
            doctorConsultationService;

    private final AuditLogService auditLogService;

    public DoctorConsultationController(
            DoctorConsultationService doctorConsultationService,
            AuditLogService auditLogService) {

        this.doctorConsultationService =
                doctorConsultationService;

        this.auditLogService = auditLogService;
    }

    @GetMapping("/{appointmentId}/consultation")
    public ResponseEntity<ConsultationRecordResponse>
            getConsultation(

            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long appointmentId,
            HttpServletRequest request)
            throws UnknownHostException {

        Long userId = Long.valueOf(jwt.getSubject());

        InetAddress ipAddress =
                InetAddress.getByName(
                    request.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(
                        doctorConsultationService
                            .getConsultation(
                                userId,
                                appointmentId,
                                ipAddress));

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                    userId,
                    "DOCTOR_CONSULTATION_VIEW_FAILED",
                    "APPOINTMENT",
                    appointmentId,
                    ipAddress);

            throw ex;
        }
    }

    @PutMapping("/{appointmentId}/consultation")
    public ResponseEntity<ConsultationRecordResponse>
            updateConsultation(

            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long appointmentId,
            @Valid @RequestBody ConsultationRecordRequest body,
            HttpServletRequest request)
            throws UnknownHostException {

        Long userId = Long.valueOf(jwt.getSubject());

        InetAddress ipAddress =
                InetAddress.getByName(
                    request.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(
                        doctorConsultationService
                            .updateConsultation(
                                userId,
                                appointmentId,
                                body,
                                ipAddress));

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                    userId,
                    "DOCTOR_CONSULTATION_UPDATE_FAILED",
                    "APPOINTMENT",
                    appointmentId,
                    ipAddress);

            throw ex;
        }
    }


    @PostMapping("/{appointmentId}/complete")
    public ResponseEntity<
            com.medichannel.backend.dto.ConsultationCompleteResponse>
            completeConsultation(

            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long appointmentId,
            HttpServletRequest request)
            throws UnknownHostException {

        Long userId = Long.valueOf(jwt.getSubject());

        InetAddress ipAddress =
                InetAddress.getByName(
                    request.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(
                        doctorConsultationService
                            .completeConsultation(
                                userId,
                                appointmentId,
                                ipAddress));

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                    userId,
                    "DOCTOR_CONSULTATION_COMPLETE_FAILED",
                    "APPOINTMENT",
                    appointmentId,
                    ipAddress);

            throw ex;
        }
    }


    @PostMapping("/{appointmentId}/no-show")
    public ResponseEntity<
            com.medichannel.backend.dto.DoctorNoShowResponse>
            markNoShow(

            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long appointmentId,
            HttpServletRequest request)
            throws UnknownHostException {

        Long userId =
                Long.valueOf(jwt.getSubject());

        InetAddress ipAddress =
                InetAddress.getByName(
                    request.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(
                        doctorConsultationService
                            .markNoShow(
                                userId,
                                appointmentId,
                                ipAddress));

        } catch (ResponseStatusException ex) {

            auditLogService.recordFailure(
                    userId,
                    "DOCTOR_PATIENT_NO_SHOW_FAILED",
                    "APPOINTMENT",
                    appointmentId,
                    ipAddress);

            throw ex;
        }
    }
}