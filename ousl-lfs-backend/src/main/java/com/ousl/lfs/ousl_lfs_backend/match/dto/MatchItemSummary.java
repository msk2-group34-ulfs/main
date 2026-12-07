package com.ousl.lfs.ousl_lfs_backend.match.dto;

import java.time.Instant;
import java.util.List;

public record MatchItemSummary(
        Long id,
        String trackingNumber,
        String category,
        String categoryLabel,
        String description,
        String location,
        Instant dateTime,
        List<String> photoUrls,
        String type,   // "FOUND" | "LOST"
        String status
) {}
