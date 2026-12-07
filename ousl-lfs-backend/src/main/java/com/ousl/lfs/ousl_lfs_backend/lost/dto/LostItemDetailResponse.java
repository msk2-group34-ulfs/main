package com.ousl.lfs.ousl_lfs_backend.lost.dto;

import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostReportStatus;

import java.time.Instant;
import java.util.List;

public record LostItemDetailResponse(
        Long id,
        String trackingNumber,
        ItemCategory category,
        String categoryLabel,
        String description,
        String lostLocation,
        Instant lostAt,
        LostReportStatus status,
        Instant createdAt,
        String serialNumberOrMarkings,
        String distinguishingFeatures,
        Double estimatedValue,
        Double rewardAmount,
        List<String> photoUrls,
        long matchCount,
        long daysSinceReported,
        boolean editable,
        boolean owner,
        String reporterName
) {}
