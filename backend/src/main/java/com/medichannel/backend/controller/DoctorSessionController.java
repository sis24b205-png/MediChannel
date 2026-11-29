package com.medichannel.backend.controller;

import com.medichannel.backend.dto.DoctorSessionResponse;
import com.medichannel.backend.service.DoctorSessionService;

import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;

import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/doctor/sessions")
public class DoctorSessionController {

    private final DoctorSessionService doctorSessionService;

    public DoctorSessionController(
            DoctorSessionService doctorSessionService) {

        this.doctorSessionService = doctorSessionService;
    }

    @GetMapping
    public ResponseEntity<Page<DoctorSessionResponse>>
            listOwnSessions(

            @AuthenticationPrincipal Jwt jwt,

            @RequestParam(required = false)
            @DateTimeFormat(
                iso = DateTimeFormat.ISO.DATE)
            LocalDate date,

            @RequestParam(required = false)
            String status,

            @RequestParam(defaultValue = "0")
            int page,

            @RequestParam(defaultValue = "20")
            int size) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(doctorSessionService.listOwnSessions(
                    Long.valueOf(jwt.getSubject()),
                    date,
                    status,
                    page,
                    size));
    }

    @GetMapping("/today")
    public ResponseEntity<Page<DoctorSessionResponse>>
            listTodaySessions(

            @AuthenticationPrincipal Jwt jwt,

            @RequestParam(required = false)
            String status,

            @RequestParam(defaultValue = "0")
            int page,

            @RequestParam(defaultValue = "20")
            int size) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(doctorSessionService.listTodaySessions(
                    Long.valueOf(jwt.getSubject()),
                    status,
                    page,
                    size));
    }

    @GetMapping("/{sessionId}")
    public ResponseEntity<DoctorSessionResponse>
            getOwnSession(

            @AuthenticationPrincipal Jwt jwt,

            @PathVariable Long sessionId) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(doctorSessionService.getOwnSession(
                    Long.valueOf(jwt.getSubject()),
                    sessionId));
    }
}