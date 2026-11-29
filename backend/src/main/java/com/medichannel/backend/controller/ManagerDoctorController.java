package com.medichannel.backend.controller;

import com.medichannel.backend.dto.DoctorProfileResponse;
import com.medichannel.backend.dto.UpdateDoctorRequest;
import com.medichannel.backend.service.ManagerDoctorService;
import com.medichannel.backend.service.AuditLogService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.net.UnknownHostException;

@RestController
@RequestMapping("/api/manager/doctors")
public class ManagerDoctorController {

    private final ManagerDoctorService managerDoctorService;
    private final AuditLogService auditLogService;

    public ManagerDoctorController(
            ManagerDoctorService managerDoctorService,
            AuditLogService auditLogService) {

        this.managerDoctorService = managerDoctorService;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    public ResponseEntity<Page<DoctorProfileResponse>> listDoctors(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(managerDoctorService.listDoctors(
                        search, page, size));
    }

    @GetMapping("/{doctorId}")
    public ResponseEntity<DoctorProfileResponse> getDoctor(
            @PathVariable Long doctorId) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(managerDoctorService.getDoctor(doctorId));
    }

    @PutMapping("/{doctorId}")
    public ResponseEntity<DoctorProfileResponse> updateDoctor(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long doctorId,
            @Valid @RequestBody UpdateDoctorRequest request,
            HttpServletRequest servletRequest)
            throws UnknownHostException {

        Long managerUserId = Long.valueOf(jwt.getSubject());

        InetAddress ipAddress = InetAddress.getByName(
                servletRequest.getRemoteAddr());

        try {

            DoctorProfileResponse response =
                    managerDoctorService.updateDoctor(
                            managerUserId,
                            doctorId,
                            request,
                            ipAddress);

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(response);

        } catch (ResponseStatusException exception) {

            auditLogService.recordFailure(
                    managerUserId,
                    "DOCTOR_PROFILE_UPDATE_FAILED",
                    "DOCTOR",
                    doctorId,
                    ipAddress);

            throw exception;
        }
    }
}
