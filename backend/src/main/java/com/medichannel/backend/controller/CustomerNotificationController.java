package com.medichannel.backend.controller;

import com.medichannel.backend.dto.CustomerNotificationResponse;
import com.medichannel.backend.service.CustomerNotificationService;

import org.springframework.data.domain.Page;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/customer/notifications")
public class CustomerNotificationController {

    private final CustomerNotificationService service;

    public CustomerNotificationController(
            CustomerNotificationService service) {

        this.service = service;
    }

    @GetMapping
    public ResponseEntity<Page<CustomerNotificationResponse>>
            getNotifications(

            @AuthenticationPrincipal Jwt jwt,

            @RequestParam(defaultValue = "false")
            boolean unreadOnly,

            @RequestParam(defaultValue = "0")
            int page,

            @RequestParam(defaultValue = "20")
            int size) {

        Long userId = Long.valueOf(jwt.getSubject());

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.getNotifications(
                userId, unreadOnly, page, size));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(
            @AuthenticationPrincipal Jwt jwt) {

        Long userId = Long.valueOf(jwt.getSubject());

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(Map.of(
                "unreadCount",
                service.getUnreadCount(userId)));
    }

    @PatchMapping("/{notificationId}/read")
    public ResponseEntity<CustomerNotificationResponse>
            markAsRead(

            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long notificationId) {

        Long userId = Long.valueOf(jwt.getSubject());

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(service.markAsRead(
                userId, notificationId));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Map<String, Object>> markAllAsRead(
            @AuthenticationPrincipal Jwt jwt) {

        Long userId = Long.valueOf(jwt.getSubject());

        int updated = service.markAllAsRead(userId);

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(Map.of(
                "updatedCount", updated,
                "message", "Notifications marked as read"));
    }
}
