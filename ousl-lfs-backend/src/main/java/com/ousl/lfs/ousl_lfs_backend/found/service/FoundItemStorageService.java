package com.ousl.lfs.ousl_lfs_backend.found.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class FoundItemStorageService {

    private static final long MAX_FILE_BYTES = 5L * 1024 * 1024;

    @Value("${app.uploads.dir:uploads}")
    private String uploadsDir;

    public List<String> saveFoundPhotos(String trackingNumber, List<MultipartFile> files) {
        return saveFiles("found-items", trackingNumber, files, false);
    }

    public List<String> saveLostPhotos(String trackingNumber, List<MultipartFile> files) {
        return saveFiles("lost-items", trackingNumber, files, false);
    }

    public List<String> saveClaimProofs(Long claimId, List<MultipartFile> files) {
        return saveFiles("claims", "CLM-" + claimId, files, true);
    }

    private List<String> saveFiles(String categoryFolder, String subFolder, List<MultipartFile> files, boolean allowPdf) {
        if (files == null || files.isEmpty()) return List.of();

        List<MultipartFile> nonEmpty = files.stream()
                .filter(f -> f != null && !f.isEmpty())
                .toList();
        if (nonEmpty.isEmpty()) return List.of();

        if (nonEmpty.size() > 3) {
            throw new IllegalArgumentException("Maximum 3 files allowed");
        }

        for (MultipartFile f : nonEmpty) {
            if (f.getSize() > MAX_FILE_BYTES) {
                throw new IllegalArgumentException("Each file must be <= 5MB");
            }
            validateContentType(f, allowPdf);
        }

        List<String> saved = new ArrayList<>();
        Path base = Paths.get(uploadsDir, categoryFolder, subFolder).toAbsolutePath().normalize();

        try {
            Files.createDirectories(base);
        } catch (IOException e) {
            throw new RuntimeException("Cannot create upload directory: " + base, e);
        }

        for (MultipartFile f : nonEmpty) {
            String ext = guessExt(f.getOriginalFilename(), f.getContentType(), allowPdf);
            String filename = UUID.randomUUID() + ext;
            Path target = base.resolve(filename).normalize();

            try {
                Files.copy(f.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException e) {
                throw new RuntimeException("Failed to save file: " + filename, e);
            }

            saved.add("/uploads/" + categoryFolder + "/" + subFolder + "/" + filename);
        }

        return saved;
    }

    private void validateContentType(MultipartFile f, boolean allowPdf) {
        String ct = f.getContentType() == null ? "" : f.getContentType().toLowerCase();
        String name = f.getOriginalFilename() == null ? "" : f.getOriginalFilename().toLowerCase();
        boolean isImage = ct.startsWith("image/") || name.endsWith(".jpg") || name.endsWith(".jpeg")
                || name.endsWith(".png") || name.endsWith(".webp") || name.endsWith(".gif");
        boolean isPdf = allowPdf && (ct.equals("application/pdf") || name.endsWith(".pdf"));
        if (!isImage && !isPdf) {
            throw new IllegalArgumentException(allowPdf
                    ? "Only image files (JPG, PNG, WEBP) or PDF are allowed"
                    : "Only image files (JPG, PNG, WEBP) are allowed");
        }
    }

    private String guessExt(String originalName, String contentType, boolean allowPdf) {
        String lower = originalName == null ? "" : originalName.toLowerCase();
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return ".jpg";
        if (lower.endsWith(".png")) return ".png";
        if (lower.endsWith(".webp")) return ".webp";
        if (lower.endsWith(".gif")) return ".gif";
        if (allowPdf && lower.endsWith(".pdf")) return ".pdf";
        if (contentType != null) {
            if (contentType.contains("png")) return ".png";
            if (contentType.contains("webp")) return ".webp";
            if (allowPdf && contentType.contains("pdf")) return ".pdf";
        }
        return ".jpg";
    }
}
