package com.ousl.lfs.ousl_lfs_backend.auth.dto;

public record LoginResponse(
        Long id,
        String token,
        String role,
        String fullName,
        String email,
        String universityId,
        boolean verified,
        long expiresInSeconds
) {}
