package com.ousl.lfs.ousl_lfs_backend.claim.controller;

import com.ousl.lfs.ousl_lfs_backend.claim.dto.ClaimResponse;
import com.ousl.lfs.ousl_lfs_backend.claim.service.ClaimService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/claims")
@RequiredArgsConstructor
public class ClaimController {

    private final ClaimService claimService;

    public record SchedulePickupRequest(
            LocalDateTime pickupTime,
            LocalDateTime slotStart,
            LocalDateTime slotEnd,
            String pickupLocation
    ) {}

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ClaimResponse> submitClaim(
            @RequestParam("foundItemId") Long foundItemId,
            @RequestParam(value = "lostReportId", required = false) Long lostReportId,
            @RequestParam("ownershipDescription") String ownershipDescription,
            @RequestParam(value = "proofDetails", required = false) String proofDetails,
            @RequestParam(value = "contactPhone", required = false) String contactPhone,
            @RequestParam(value = "alternativeContact", required = false) String alternativeContact,
            @RequestPart(value = "photos", required = false) List<MultipartFile> photos,
            Authentication auth
    ) {
        return ResponseEntity.ok(claimService.submitClaim(
                auth.getName(),
                foundItemId,
                lostReportId,
                ownershipDescription,
                proofDetails,
                contactPhone,
                alternativeContact,
                photos
        ));
    }

    @GetMapping({"/my", "/me"})
    public ResponseEntity<List<ClaimResponse>> myClaims(Authentication auth) {
        return ResponseEntity.ok(claimService.myClaims(auth.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ClaimResponse> getClaim(@PathVariable Long id, Authentication auth) {
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()) || "ROLE_SYSTEM_ADMIN".equals(a.getAuthority()));
        return ResponseEntity.ok(claimService.getClaim(id, auth.getName(), isAdmin));
    }

    @PatchMapping(value = "/{id}/info", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ClaimResponse> submitInfo(
            @PathVariable Long id,
            @RequestParam("additionalInfo") String additionalInfo,
            @RequestPart(value = "photos", required = false) List<MultipartFile> photos,
            Authentication auth
    ) {
        return ResponseEntity.ok(claimService.submitAdditionalInfo(id, auth.getName(), additionalInfo, photos));
    }

    @RequestMapping(value = "/{id}/pickup", method = {RequestMethod.PATCH, RequestMethod.POST})
    public ResponseEntity<ClaimResponse> schedulePickup(
            @PathVariable Long id,
            @RequestBody SchedulePickupRequest req,
            Authentication auth
    ) {
        LocalDateTime start = req == null ? null : (req.pickupTime() != null ? req.pickupTime() : req.slotStart());
        LocalDateTime end = req == null ? null : req.slotEnd();
        String location = req == null ? null : req.pickupLocation();
        return ResponseEntity.ok(claimService.schedulePickup(id, auth.getName(), start, end, location));
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<ClaimResponse> cancel(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(claimService.cancelClaim(id, auth.getName()));
    }
}
