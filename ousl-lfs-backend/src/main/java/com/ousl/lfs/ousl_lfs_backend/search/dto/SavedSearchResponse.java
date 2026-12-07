package com.ousl.lfs.ousl_lfs_backend.search.dto;

import java.time.Instant;
import java.time.LocalDate;

public record SavedSearchResponse(
        Long id,
        String type,
        String name,
        String category,
        String keyword,
        String location,
        LocalDate dateFrom,
        LocalDate dateTo,
        Instant createdAt
) {}
