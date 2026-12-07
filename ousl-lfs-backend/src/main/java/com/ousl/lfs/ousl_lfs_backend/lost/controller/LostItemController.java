package com.ousl.lfs.ousl_lfs_backend.lost.controller;

import com.ousl.lfs.ousl_lfs_backend.lost.dto.LostItemDetailResponse;
import com.ousl.lfs.ousl_lfs_backend.lost.service.LostItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/lost-items")
@RequiredArgsConstructor
public class LostItemController {

    private final LostItemService lostItemService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<LostItemDetailResponse> createLostItemReport(
            @RequestParam("category") String category,
            @RequestParam("description") String description,
            @RequestParam("lostLocation") String lostLocation,
            @RequestParam("lostDate") String lostDate,
            @RequestParam(value = "lostTime", required = false) String lostTime,
            @RequestParam(value = "serialNumberOrMarkings", required = false) String serialNumberOrMarkings,
            @RequestParam(value = "distinguishingFeatures", required = false) String distinguishingFeatures,
            @RequestParam(value = "estimatedValue", required = false) Double estimatedValue,
            @RequestParam(value = "rewardAmount", required = false) Double rewardAmount,
            @RequestPart(value = "photos", required = false) List<MultipartFile> photos,
            Authentication auth
    ) {
        LostItemDetailResponse res = lostItemService.createReport(
                auth.getName(), category, description, lostLocation, lostDate, lostTime,
                serialNumberOrMarkings, distinguishingFeatures, estimatedValue, rewardAmount, photos
        );
        return ResponseEntity.ok(res);
    }

    @GetMapping("/{id}")
    public ResponseEntity<LostItemDetailResponse> getLostItem(
            @PathVariable Long id,
            Authentication auth
    ) {
        String email = auth != null ? auth.getName() : null;
        boolean isAdmin = auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()) || "ROLE_SYSTEM_ADMIN".equals(a.getAuthority()));
        return ResponseEntity.ok(lostItemService.getDetail(id, email, isAdmin));
    }
}
