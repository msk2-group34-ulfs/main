package com.ousl.lfs.ousl_lfs_backend.notification.controller;

import com.ousl.lfs.ousl_lfs_backend.common.dto.PageResponse;
import com.ousl.lfs.ousl_lfs_backend.notification.dto.NotificationResponse;
import com.ousl.lfs.ousl_lfs_backend.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService service;

    @GetMapping
    public ResponseEntity<PageResponse<NotificationResponse>> list(
            Authentication auth,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(service.listForUser(auth.getName(), PageRequest.of(page, Math.min(size, 100))));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> unreadCount(Authentication auth) {
        return ResponseEntity.ok(Map.of("count", service.unreadCount(auth.getName())));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<Map<String, String>> markRead(Authentication auth, @PathVariable Long id) {
        service.markRead(auth.getName(), id);
        return ResponseEntity.ok(Map.of("message", "Marked as read."));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Map<String, String>> markAllRead(Authentication auth) {
        service.markAllRead(auth.getName());
        return ResponseEntity.ok(Map.of("message", "All notifications marked as read."));
    }

    @GetMapping("/preferences")
    public ResponseEntity<NotificationService.NotificationPreferencesDto> getPreferences(Authentication auth) {
        return ResponseEntity.ok(service.getPreferences(auth.getName()));
    }

    @PutMapping("/preferences")
    public ResponseEntity<NotificationService.NotificationPreferencesDto> updatePreferences(
            Authentication auth,
            @RequestBody NotificationService.NotificationPreferencesDto req
    ) {
        return ResponseEntity.ok(service.updatePreferences(auth.getName(), req));
    }
}
