package com.ousl.lfs.ousl_lfs_backend.match.dto;

import java.time.Instant;

public record MatchResultResponse(
        Long matchId,
        Long lostItemId,
        String lostTrackingNumber,
        int score,
        String likelihood,
        String userRating,
        boolean dismissed,
        Instant createdAt,
        MatchItemSummary item
) {}
