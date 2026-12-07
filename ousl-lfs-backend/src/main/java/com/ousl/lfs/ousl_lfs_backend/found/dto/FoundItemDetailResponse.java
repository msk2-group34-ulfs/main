package com.ousl.lfs.ousl_lfs_backend.found.dto;

import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemStatus;
import com.ousl.lfs.ousl_lfs_backend.found.model.PossessionStatus;
import com.ousl.lfs.ousl_lfs_backend.found.model.PreferredContactMethod;
import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;

import java.time.Instant;
import java.util.List;

public record FoundItemDetailResponse(
        Long id,
        String trackingNumber,
        ItemCategory category,
        String categoryLabel,
        String description,
        String foundLocation,
        Instant foundAt,
        FoundItemStatus status,
        List<String> photoUrls,
        Instant createdAt,
        PossessionStatus possessionStatus,
        String holdingLocationDetails,
        String availabilityTimes,
        PreferredContactMethod preferredContactMethod,
        String finderName,
        String serialNumberOrMarkings,
        String adminNote,
        boolean owner,
        boolean canClaim,
        Long myClaimId
) {}
