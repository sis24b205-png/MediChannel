package com.medichannel.backend.controller;

import com.medichannel.backend.dto.DoctorSelfProfileResponse;
import com.medichannel.backend.service.DoctorProfileService;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/doctor/profile")
public class DoctorProfileController {

    private final DoctorProfileService doctorProfileService;

    public DoctorProfileController(
            DoctorProfileService doctorProfileService) {

        this.doctorProfileService = doctorProfileService;
    }

    @GetMapping
    public ResponseEntity<DoctorSelfProfileResponse> getOwnProfile(
            @AuthenticationPrincipal Jwt jwt) {

        Long userId = Long.valueOf(jwt.getSubject());

        DoctorSelfProfileResponse response =
                doctorProfileService.getOwnProfile(userId);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }
}