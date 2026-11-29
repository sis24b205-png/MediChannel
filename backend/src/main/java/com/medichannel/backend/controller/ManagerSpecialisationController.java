package com.medichannel.backend.controller;

import com.medichannel.backend.dto.SpecialisationRequest;
import com.medichannel.backend.dto.SpecialisationResponse;
import com.medichannel.backend.dto.SpecialisationStatusRequest;

import com.medichannel.backend.service.ManagerSpecialisationService;
import com.medichannel.backend.service.AuditLogService;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;

import org.springframework.data.domain.Page;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.net.UnknownHostException;

@RestController
@RequestMapping("/api/manager/specialisations")
public class ManagerSpecialisationController {

    private final ManagerSpecialisationService service;
    private final AuditLogService auditLogService;

    public ManagerSpecialisationController(
            ManagerSpecialisationService service,
            AuditLogService auditLogService) {

        this.service = service;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    public ResponseEntity<Page<SpecialisationResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(service.listSpecialisations(
                        search, active, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<SpecialisationResponse> get(
            @PathVariable Long id) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(service.getSpecialisation(id));
    }

    @PostMapping
    public ResponseEntity<SpecialisationResponse> create(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody SpecialisationRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long managerId = Long.valueOf(jwt.getSubject());

        InetAddress ip = InetAddress.getByName(
                httpRequest.getRemoteAddr());

        try {

            return ResponseEntity.status(HttpStatus.CREATED)
                    .cacheControl(CacheControl.noStore())
                    .body(service.createSpecialisation(
                            managerId, request, ip));

        } catch (ResponseStatusException exception) {

            auditLogService.recordFailure(
                    managerId,
                    "SPECIALISATION_CREATE_FAILED",
                    null,
                    null,
                    ip);

            throw exception;
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<SpecialisationResponse> update(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody SpecialisationRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long managerId = Long.valueOf(jwt.getSubject());

        InetAddress ip = InetAddress.getByName(
                httpRequest.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(service.updateSpecialisation(
                            managerId, id, request, ip));

        } catch (ResponseStatusException exception) {

            auditLogService.recordFailure(
                    managerId,
                    "SPECIALISATION_UPDATE_FAILED",
                    id > 0 ? "SPECIALISATION" : null,
                    id > 0 ? id : null,
                    ip);

            throw exception;
        }
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<SpecialisationResponse> updateStatus(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody SpecialisationStatusRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long managerId = Long.valueOf(jwt.getSubject());

        InetAddress ip = InetAddress.getByName(
                httpRequest.getRemoteAddr());

        try {

            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore())
                    .body(service.updateStatus(
                            managerId, id, request, ip));

        } catch (ResponseStatusException exception) {

            auditLogService.recordFailure(
                    managerId,
                    "SPECIALISATION_STATUS_UPDATE_FAILED",
                    id > 0 ? "SPECIALISATION" : null,
                    id > 0 ? id : null,
                    ip);

            throw exception;
        }
    }
}
