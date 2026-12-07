package com.ousl.lfs.ousl_lfs_backend.lost.controller;

import com.ousl.lfs.ousl_lfs_backend.common.dto.PageResponse;
import com.ousl.lfs.ousl_lfs_backend.lost.dto.LostItemDashboardItemResponse;
import com.ousl.lfs.ousl_lfs_backend.lost.service.LostItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/lost-items/my")
@RequiredArgsConstructor
public class LostItemMyController {

    private final LostItemService lostItemService;

    @GetMapping
    public ResponseEntity<PageResponse<LostItemDashboardItemResponse>> myReports(
            Authentication auth,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PageRequest.of(page, Math.min(Math.max(size, 1), 50));
        return ResponseEntity.ok(lostItemService.myReports(auth.getName(), pageable));
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<Map<String, String>> cancel(Authentication auth, @PathVariable Long id) {
        lostItemService.cancelMyReport(auth.getName(), id);
        return ResponseEntity.ok(Map.of("message", "Lost item report archived."));
    }
}
