package com.ousl.lfs.ousl_lfs_backend.found.controller;

import com.ousl.lfs.ousl_lfs_backend.common.dto.PageResponse;
import com.ousl.lfs.ousl_lfs_backend.found.dto.*;
import com.ousl.lfs.ousl_lfs_backend.found.service.FoundItemService;
import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/found-items")
@RequiredArgsConstructor
public class FoundItemController {

    private final FoundItemService service;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<FoundItemCreateResponse> createFoundItem(
            @RequestParam("category") String category,
            @RequestParam("description") String description,
            @RequestParam("foundLocation") String foundLocation,
            @RequestParam("foundDate") String foundDate,
            @RequestParam(value = "foundTime", required = false) String foundTime,
            @RequestParam(value = "possessionStatus", required = false) String possessionStatus,
            @RequestParam("holdingLocationDetails") String holdingLocationDetails,
            @RequestParam(value = "availabilityTimes", required = false) String availabilityTimes,
            @RequestParam(value = "preferredContactMethod", required = false) String preferredContactMethod,
            @RequestParam(value = "serialNumberOrMarkings", required = false) String serialNumberOrMarkings,
            @RequestPart(value = "photos", required = false) List<MultipartFile> photos,
            Authentication auth
    ) {
        return ResponseEntity.ok(service.createFoundItem(
                auth.getName(),
                category,
                description,
                foundLocation,
                foundDate,
                foundTime,
                possessionStatus,
                holdingLocationDetails,
                availabilityTimes,
                preferredContactMethod,
                serialNumberOrMarkings,
                photos
        ));
    }

    @GetMapping("/search")
    public ResponseEntity<PageResponse<FoundItemSummaryResponse>> search(
            @RequestParam(required = false) String q,
            @RequestParam(value = "category", required = false) List<String> rawCategories,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "foundAt,desc") String sort
    ) {
        List<ItemCategory> categories = rawCategories == null ? null
                : rawCategories.stream().filter(s -> s != null && !s.isBlank()).map(ItemCategory::from).toList();
        return ResponseEntity.ok(service.searchPublic(q, categories, location, from, to, page, size, sort));
    }

    @GetMapping("/recent")
    public ResponseEntity<List<FoundItemSummaryResponse>> recent(
            @RequestParam(defaultValue = "8") int limit
    ) {
        return ResponseEntity.ok(service.recent(limit));
    }

    @GetMapping("/my")
    public ResponseEntity<PageResponse<FoundItemSummaryResponse>> myReports(
            Authentication auth,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(service.myReports(auth.getName(), page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<FoundItemDetailResponse> getDetail(
            @PathVariable Long id,
            Authentication auth
    ) {
        String email = auth != null ? auth.getName() : null;
        return ResponseEntity.ok(service.getDetail(id, email, isAdmin(auth)));
    }

    @PatchMapping("/{id}/location")
    public ResponseEntity<FoundItemDetailResponse> updateLocation(
            @PathVariable Long id,
            @RequestBody FoundItemLocationUpdateRequest req,
            Authentication auth
    ) {
        return ResponseEntity.ok(service.updateLocation(id, auth.getName(), isAdmin(auth), req));
    }

    private boolean isAdmin(Authentication auth) {
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()) || "ROLE_SYSTEM_ADMIN".equals(a.getAuthority()));
    }
}
