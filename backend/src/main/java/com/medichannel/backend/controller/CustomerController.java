package com.medichannel.backend.controller;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.service.*;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.format.annotation.DateTimeFormat;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/customer")
public class CustomerController {

    private final CustomerService service;
    private final AuditLogService audit;

    public CustomerController(
            CustomerService service,
            AuditLogService audit) {

        this.service = service;
        this.audit = audit;
    }

    private Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping("/profile")
    public ResponseEntity<CustomerProfileResponse> profile(
            @AuthenticationPrincipal Jwt jwt) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.getProfile(userId(jwt)));
    }

    @PutMapping("/profile")
    public ResponseEntity<CustomerProfileResponse> update(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody
                CustomerProfileUpdateRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long id = userId(jwt);

        InetAddress ip = InetAddress.getByName(
            httpRequest.getRemoteAddr());

        try {
            return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(service.updateProfile(id, request, ip));

        } catch (ResponseStatusException ex) {

            audit.recordFailure(
                id,
                "CUSTOMER_PROFILE_UPDATE_FAILED",
                null,
                null,
                ip);

            throw ex;
        }
    }

    @GetMapping("/specialisations")
    public ResponseEntity<List<CustomerSpecialisationResponse>>
            specialisations(@AuthenticationPrincipal Jwt jwt) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.getSpecialisations(userId(jwt)));
    }

    @GetMapping("/doctors")
    public ResponseEntity<List<CustomerDoctorResponse>> doctors(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String search,
            @RequestParam(required = false)
                Long specialisationId) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.getDoctors(
                userId(jwt), search, specialisationId));
    }

    @GetMapping("/doctors/{doctorId}")
    public ResponseEntity<CustomerDoctorResponse> doctor(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long doctorId) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.getDoctor(userId(jwt), doctorId));
    }

    @GetMapping("/sessions")
    public ResponseEntity<List<CustomerSessionResponse>> sessions(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) Long doctorId,
            @RequestParam(required = false) String sessionType,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
                LocalDate date) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.getSessions(
                userId(jwt), doctorId, sessionType, date));
    }
}