package com.medichannel.backend.controller;

import com.medichannel.backend.dto.CustomerSpecialisationResponse;
import com.medichannel.backend.service.AdminService;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/specialisations")
public class AdminSpecialisationController {

    private final AdminService adminService;

    public AdminSpecialisationController(
            AdminService adminService) {

        this.adminService = adminService;
    }

    @GetMapping
    public ResponseEntity<List<CustomerSpecialisationResponse>>
            getSpecialisations(
                @AuthenticationPrincipal Jwt jwt) {

        Long adminUserId =
                Long.valueOf(jwt.getSubject());

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(adminService.getActiveSpecialisations(
                        adminUserId));
    }
}