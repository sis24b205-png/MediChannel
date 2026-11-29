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

import com.medichannel.backend.dto.AdminUserResponse;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.http.CacheControl;

import com.medichannel.backend.dto.UpdateUserStatusRequest;

import com.medichannel.backend.dto.ResetStaffPasswordRequest;
import java.util.Map;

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

    @GetMapping
    public ResponseEntity<Page<AdminUserResponse>> listUsers(
            @AuthenticationPrincipal Jwt jwt,

            @RequestParam(name = "role", required = false)
            String role,

            @RequestParam(name = "active", required = false)
            Boolean active,

            @RequestParam(name = "email", required = false)
            String email,

            @RequestParam(name = "page", defaultValue = "0")
            int page,

            @RequestParam(name = "size", defaultValue = "20")
            int size) {

        Long adminUserId =
                Long.valueOf(jwt.getSubject());

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(adminService.listUsers(
                        adminUserId,
                        role,
                        active,
                        email,
                        page,
                        size));
    }

    @GetMapping("/{userId}")
    public ResponseEntity<AdminUserResponse> getUserById(
            @AuthenticationPrincipal Jwt jwt,

            @PathVariable("userId") Long userId) {

        Long adminUserId =
                Long.valueOf(jwt.getSubject());

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(adminService.getUserById(
                        adminUserId,
                        userId));
    }
    @PatchMapping("/{userId}/status")
public ResponseEntity<AdminUserResponse> updateUserStatus(

        @AuthenticationPrincipal Jwt jwt,

        @PathVariable("userId") Long userId,

        @Valid @RequestBody UpdateUserStatusRequest request,

        HttpServletRequest httpRequest

) throws UnknownHostException {

    Long adminUserId =
            Long.valueOf(jwt.getSubject());

    InetAddress ipAddress =
            InetAddress.getByName(
                    httpRequest.getRemoteAddr());

    return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(adminService.updateUserStatus(
                    adminUserId,
                    userId,
                    request,
                    ipAddress));
}
    @PostMapping("/{userId}/reset-password")
    public ResponseEntity<Map<String, String>> resetStaffPassword(

            @AuthenticationPrincipal Jwt jwt,

            @PathVariable("userId") Long userId,

            @Valid @RequestBody ResetStaffPasswordRequest request,

            HttpServletRequest httpRequest

    ) throws UnknownHostException {

        Long adminUserId =
                Long.valueOf(jwt.getSubject());

        InetAddress ipAddress =
                InetAddress.getByName(
                        httpRequest.getRemoteAddr());

        adminService.resetStaffPassword(
                adminUserId,
                userId,
                request,
                ipAddress);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(Map.of(
                        "message",
                        "Staff password reset successfully"));
    }
}