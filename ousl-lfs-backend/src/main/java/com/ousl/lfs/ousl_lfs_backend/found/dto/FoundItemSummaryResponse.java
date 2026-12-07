package com.ousl.lfs.ousl_lfs_backend.found.dto;

import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemStatus;
import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;

import java.time.Instant;
import java.util.List;

public record FoundItemSummaryResponse(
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
        long claimCount
) {}
