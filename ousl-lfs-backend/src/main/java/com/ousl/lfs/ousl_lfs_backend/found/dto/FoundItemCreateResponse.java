package com.ousl.lfs.ousl_lfs_backend.found.dto;

public record FoundItemCreateResponse(
        Long id,
        String trackingNumber,
        int matchCount,
        String message
) {}
