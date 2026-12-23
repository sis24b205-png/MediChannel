
package com.medichannel.backend.controller;

import com.medichannel.backend.dto.SpecialisationRequest;
import com.medichannel.backend.dto.SpecialisationResponse;
import com.medichannel.backend.service.AdminSpecialisationService;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;

import org.springframework.data.domain.Page;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.net.InetAddress;
import java.net.UnknownHostException;

@RestController
@RequestMapping("/api/admin/specialisations")
public class AdminSpecialisationController {

    private final AdminSpecialisationService service;

    public AdminSpecialisationController(
            AdminSpecialisationService service) {

        this.service = service;
    }

    @GetMapping
    public ResponseEntity<Page<SpecialisationResponse>> list(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(service.list(
                        Long.valueOf(jwt.getSubject()),
                        search,
                        active,
                        page,
                        size));
    }

    @PostMapping
    public ResponseEntity<SpecialisationResponse> create(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody SpecialisationRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        return ResponseEntity.status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(service.create(
                        Long.valueOf(jwt.getSubject()),
                        request,
                        InetAddress.getByName(
                            httpRequest.getRemoteAddr())));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SpecialisationResponse> update(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody SpecialisationRequest request,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(service.update(
                        Long.valueOf(jwt.getSubject()),
                        id,
                        request,
                        InetAddress.getByName(
                            httpRequest.getRemoteAddr())));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            HttpServletRequest httpRequest)
            throws UnknownHostException {

        service.delete(
                Long.valueOf(jwt.getSubject()),
                id,
                InetAddress.getByName(
                    httpRequest.getRemoteAddr()));

        return ResponseEntity.noContent().build();
    }
}
