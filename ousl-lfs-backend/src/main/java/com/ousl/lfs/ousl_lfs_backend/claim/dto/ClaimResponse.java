package com.ousl.lfs.ousl_lfs_backend.claim.dto;

import com.ousl.lfs.ousl_lfs_backend.claim.model.ClaimStatus;
import com.ousl.lfs.ousl_lfs_backend.found.dto.FoundItemSummaryResponse;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

public record ClaimResponse(
        Long id,
        ClaimStatus status,
        FoundItemSummaryResponse foundItem,
        Long lostReportId,
        String lostTrackingNumber,
        String claimantName,
        String claimantEmail,
        String ownershipDescription,
        String proofDetails,
        String contactPhone,
        String alternativeContact,
        String additionalInfo,
        List<String> proofUrls,
        String adminNote,
        String pickupLocation,
        LocalDateTime pickupTime,
        LocalDateTime pickupSlotEnd,
        boolean highValue,
        Instant createdAt,
        Instant updatedAt,
        Instant reviewedAt
) {}
