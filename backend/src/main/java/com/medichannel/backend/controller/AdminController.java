package com.medichannel.backend.controller;

import com.medichannel.backend.dto.CreateDoctorRequest;
import com.medichannel.backend.dto.CreateManagerRequest;
import com.medichannel.backend.dto.StaffAccountResponse;
import com.medichannel.backend.service.AdminService;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.net.InetAddress;
import java.net.UnknownHostException;

@RestController
@RequestMapping("/api/admin/users")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {

        this.adminService = adminService;
    }

    @PostMapping("/doctors")
    @ResponseStatus(HttpStatus.CREATED)
    public StaffAccountResponse createDoctor(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateDoctorRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long adminUserId =
                Long.valueOf(jwt.getSubject());

        InetAddress ipAddress =
                InetAddress.getByName(
                        httpRequest.getRemoteAddr());

        return adminService.createDoctor(
                adminUserId,
                request,
                ipAddress);
    }

    @PostMapping("/managers")
    @ResponseStatus(HttpStatus.CREATED)
    public StaffAccountResponse createManager(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateManagerRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        Long adminUserId =
                Long.valueOf(jwt.getSubject());

        InetAddress ipAddress =
                InetAddress.getByName(
                        httpRequest.getRemoteAddr());

        return adminService.createManager(
                adminUserId,
                request,
                ipAddress);
    }
}