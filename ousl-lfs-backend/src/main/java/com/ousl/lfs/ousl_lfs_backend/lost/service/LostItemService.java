package com.ousl.lfs.ousl_lfs_backend.lost.service;

import com.ousl.lfs.ousl_lfs_backend.auth.service.MailService;
import com.ousl.lfs.ousl_lfs_backend.common.dto.PageResponse;
import com.ousl.lfs.ousl_lfs_backend.found.service.FoundItemStorageService;
import com.ousl.lfs.ousl_lfs_backend.lost.dto.LostItemDashboardItemResponse;
import com.ousl.lfs.ousl_lfs_backend.lost.dto.LostItemDetailResponse;
import com.ousl.lfs.ousl_lfs_backend.lost.dto.LostItemListItemResponse;
import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostItemAuditLog;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostItemPhoto;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostItemReport;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostReportStatus;
import com.ousl.lfs.ousl_lfs_backend.lost.repo.LostItemAuditLogRepository;
import com.ousl.lfs.ousl_lfs_backend.lost.repo.LostItemPhotoRepository;
import com.ousl.lfs.ousl_lfs_backend.lost.repo.LostItemReportRepository;
import com.ousl.lfs.ousl_lfs_backend.lost.repo.LostItemSpecs;
import com.ousl.lfs.ousl_lfs_backend.match.repo.MatchResultRepository;
import com.ousl.lfs.ousl_lfs_backend.match.service.MatchService;
import com.ousl.lfs.ousl_lfs_backend.user.model.User;
import com.ousl.lfs.ousl_lfs_backend.user.repo.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class LostItemService {

    private static final List<LostReportStatus> PUBLIC_LOST_STATUSES =
            List.of(LostReportStatus.ACTIVE, LostReportStatus.POTENTIAL_MATCH);

    private final LostItemReportRepository reportRepo;
    private final LostItemPhotoRepository photoRepo;
    private final UserRepository userRepo;
    private final MailService mailService;
    private final LostItemAuditLogRepository auditRepo;
    private final MatchService matchService;
    private final MatchResultRepository matchRepo;
    private final FoundItemStorageService storageService;

    @Transactional
    public LostItemDetailResponse createReport(
            String userEmail,
            String categoryRaw,
            String description,
            String lostLocation,
            String lostDateStr,
            String lostTimeStr,
            String serialNumberOrMarkings,
            String distinguishingFeatures,
            Double estimatedValue,
            Double rewardAmount,
            List<MultipartFile> photos
    ) {
        ItemCategory category = ItemCategory.from(categoryRaw);

        if (description == null || description.trim().length() < 20) {
            throw new IllegalArgumentException("Description must be at least 20 characters");
        }
        if (lostLocation == null || lostLocation.isBlank()) {
            throw new IllegalArgumentException("Lost location is required");
        }
        if (lostDateStr == null || lostDateStr.isBlank()) {
            throw new IllegalArgumentException("Lost date is required");
        }
        if (estimatedValue != null && estimatedValue < 0) {
            throw new IllegalArgumentException("Estimated value cannot be negative");
        }
        if (rewardAmount != null && rewardAmount < 0) {
            throw new IllegalArgumentException("Reward amount cannot be negative");
        }

        Instant lostDateTime = parseDateTime(lostDateStr, lostTimeStr);

        User user = userRepo.findByEmail(userEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user not found"));

        LostItemReport report = new LostItemReport();
        report.setCategory(category);
        report.setDescription(description.trim());
        report.setLostLocation(lostLocation.trim());
        report.setLostDate(lostDateTime);
        report.setLostTime(lostDateTime);
        report.setUser(user);
        report.setStatus(LostReportStatus.ACTIVE);
        report.setSerialNumberOrMarkings(trimOrNull(serialNumberOrMarkings));
        report.setDistinguishingFeatures(trimOrNull(distinguishingFeatures));
        report.setEstimatedValue(estimatedValue);
        report.setRewardAmount(rewardAmount);
        report.setTrackingNumber("TMP-" + UUID.randomUUID());

        report = reportRepo.save(report);

        String tracking = "LST-" +
                DateTimeFormatter.ofPattern("yyyyMMdd").format(OffsetDateTime.now()) +
                "-" + String.format("%06d", report.getId());
        report.setTrackingNumber(tracking);
        report = reportRepo.save(report);

        List<String> savedUrls = storageService.saveLostPhotos(tracking, photos);
        List<LostItemPhoto> photoEntities = new ArrayList<>();
        List<MultipartFile> nonEmptyPhotos = photos == null ? List.of()
                : photos.stream().filter(f -> f != null && !f.isEmpty()).toList();
        for (int i = 0; i < savedUrls.size(); i++) {
            LostItemPhoto p = new LostItemPhoto();
            p.setReport(report);
            p.setFilePath(savedUrls.get(i));
            String orig = i < nonEmptyPhotos.size() && nonEmptyPhotos.get(i).getOriginalFilename() != null
                    ? nonEmptyPhotos.get(i).getOriginalFilename() : "photo";
            p.setOriginalName(orig);
            photoRepo.save(p);
            photoEntities.add(p);
        }
        report.setPhotos(photoEntities);

        matchService.matchForLostItem(report);

        mailService.sendLostReportConfirmation(
                user.getEmail(),
                tracking,
                category.label(),
                report.getDescription(),
                report.getLostLocation(),
                report.getLostDate().toString()
        );

        return toDetail(report, userEmail, false);
    }

    @Transactional(readOnly = true)
    public LostItemDetailResponse getDetail(Long id, String viewerEmail, boolean isAdmin) {
        LostItemReport report = reportRepo.findWithUserById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lost report not found"));
        return toDetail(report, viewerEmail, isAdmin);
    }

    @Transactional
    public LostItemDetailResponse updateLostItemDetails(
            Long reportId,
            String userEmail,
            String description,
            String lostLocation,
            String serialNumberOrMarkings,
            String distinguishingFeatures,
            Double estimatedValue,
            Double rewardAmount,
            List<MultipartFile> newPhotos
    ) {
        LostItemReport report = reportRepo.findWithUserById(reportId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lost report not found"));

        if (!report.getUser().getEmail().equalsIgnoreCase(userEmail)) {
            throw new SecurityException("You are not allowed to edit this report");
        }

        if (!isEditable(report)) {
            throw new IllegalStateException("Edit window has passed (24 hours) or report is no longer active");
        }

        if (description != null && !description.isBlank()) {
            if (description.trim().length() < 20) {
                throw new IllegalArgumentException("Description must be at least 20 characters");
            }
            report.setDescription(description.trim());
        }
        if (lostLocation != null && !lostLocation.isBlank()) {
            report.setLostLocation(lostLocation.trim());
        }
        if (serialNumberOrMarkings != null) report.setSerialNumberOrMarkings(trimOrNull(serialNumberOrMarkings));
        if (distinguishingFeatures != null) report.setDistinguishingFeatures(trimOrNull(distinguishingFeatures));
        if (estimatedValue != null) {
            if (estimatedValue < 0) throw new IllegalArgumentException("Estimated value cannot be negative");
            report.setEstimatedValue(estimatedValue);
        }
        if (rewardAmount != null) {
            if (rewardAmount < 0) throw new IllegalArgumentException("Reward amount cannot be negative");
            report.setRewardAmount(rewardAmount);
        }

        List<MultipartFile> nonEmptyPhotos = newPhotos == null ? List.of()
                : newPhotos.stream().filter(f -> f != null && !f.isEmpty()).toList();
        if (!nonEmptyPhotos.isEmpty()) {
            int existingCount = report.getPhotos() == null ? 0 : report.getPhotos().size();
            if (existingCount + nonEmptyPhotos.size() > 3) {
                throw new IllegalArgumentException("Maximum 3 photos allowed in total (currently " + existingCount + ")");
            }
            List<String> addedUrls = storageService.saveLostPhotos(report.getTrackingNumber(), nonEmptyPhotos);
            if (report.getPhotos() == null) {
                report.setPhotos(new ArrayList<>());
            }
            for (int i = 0; i < addedUrls.size(); i++) {
                LostItemPhoto p = new LostItemPhoto();
                p.setReport(report);
                p.setFilePath(addedUrls.get(i));
                p.setOriginalName(Optional.ofNullable(nonEmptyPhotos.get(i).getOriginalFilename()).orElse("photo"));
                photoRepo.save(p);
                report.getPhotos().add(p);
            }
        }

        reportRepo.save(report);

        matchService.matchForLostItem(report);

        LostItemAuditLog log = new LostItemAuditLog();
        log.setReport(report);
        log.setAction("UPDATE_DETAILS");
        log.setUserEmail(userEmail);
        log.setDetails("Updated details / added " + nonEmptyPhotos.size() + " photos");
        auditRepo.save(log);

        return toDetail(report, userEmail, false);
    }

    @Transactional(readOnly = true)
    public PageResponse<LostItemListItemResponse> searchLostItems(
            List<ItemCategory> categories,
            String q,
            String location,
            LocalDate from,
            LocalDate to,
            Pageable pageable
    ) {
        Specification<LostItemReport> spec = Specification.allOf(
                LostItemSpecs.statusIn(PUBLIC_LOST_STATUSES),
                LostItemSpecs.categoriesIn(categories),
                LostItemSpecs.keywordLike(q),
                LostItemSpecs.locationLike(location),
                LostItemSpecs.lostAtFrom(from),
                LostItemSpecs.lostAtTo(to)
        );

        Page<LostItemListItemResponse> page = reportRepo.findAll(spec, pageable)
                .map(this::toListItem);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public PageResponse<LostItemDashboardItemResponse> myReports(String email, Pageable pageable) {
        Page<LostItemDashboardItemResponse> page = reportRepo
                .findByUser_EmailOrderByCreatedAtDesc(email, pageable)
                .map(r -> new LostItemDashboardItemResponse(
                        r.getId(),
                        r.getTrackingNumber(),
                        r.getCategory(),
                        r.getCategory().label(),
                        r.getDescription(),
                        r.getLostLocation(),
                        r.getLostDate(),
                        r.getStatus(),
                        r.getCreatedAt(),
                        extractPhotoPaths(r),
                        matchRepo.countByLostReport_IdAndDismissedFalse(r.getId()),
                        daysSince(r.getCreatedAt()),
                        isEditable(r)
                ));
        return PageResponse.from(page);
    }

    @Transactional
    public void cancelMyReport(String email, Long reportId) {
        LostItemReport report = reportRepo.findWithUserById(reportId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lost report not found"));

        if (!report.getUser().getEmail().equalsIgnoreCase(email)) {
            throw new SecurityException("You are not allowed to cancel this report");
        }

        report.setStatus(LostReportStatus.ARCHIVED);
        reportRepo.save(report);

        LostItemAuditLog log = new LostItemAuditLog();
        log.setReport(report);
        log.setAction("CANCEL");
        log.setUserEmail(email);
        log.setDetails("User archived lost item report");
        auditRepo.save(log);
    }

    public LostItemListItemResponse toListItem(LostItemReport r) {
        return new LostItemListItemResponse(
                r.getId(),
                r.getTrackingNumber(),
                r.getCategory(),
                r.getCategory().label(),
                r.getDescription(),
                r.getLostLocation(),
                r.getLostDate(),
                r.getStatus(),
                r.getCreatedAt(),
                extractPhotoPaths(r)
        );
    }

    private LostItemDetailResponse toDetail(LostItemReport r, String viewerEmail, boolean isAdmin) {
        boolean isOwner = viewerEmail != null && r.getUser() != null
                && r.getUser().getEmail().equalsIgnoreCase(viewerEmail);
        boolean privileged = isOwner || isAdmin;
        return new LostItemDetailResponse(
                r.getId(),
                r.getTrackingNumber(),
                r.getCategory(),
                r.getCategory().label(),
                r.getDescription(),
                r.getLostLocation(),
                r.getLostDate(),
                r.getStatus(),
                r.getCreatedAt(),
                privileged ? r.getSerialNumberOrMarkings() : null,
                privileged ? r.getDistinguishingFeatures() : null,
                privileged ? r.getEstimatedValue() : null,
                r.getRewardAmount(),
                extractPhotoPaths(r),
                matchRepo.countByLostReport_IdAndDismissedFalse(r.getId()),
                daysSince(r.getCreatedAt()),
                isOwner && isEditable(r),
                isOwner,
                r.getUser() == null ? "Community Member" : r.getUser().getFullName()
        );
    }

    private List<String> extractPhotoPaths(LostItemReport r) {
        if (r.getPhotos() == null) return List.of();
        return r.getPhotos().stream().map(LostItemPhoto::getFilePath).toList();
    }

    private long daysSince(Instant createdAt) {
        if (createdAt == null) return 0;
        return Math.max(0, Duration.between(createdAt, Instant.now()).toDays());
    }

    private boolean isEditable(LostItemReport r) {
        if (r.getStatus() == LostReportStatus.ARCHIVED || r.getStatus() == LostReportStatus.CLAIMED) {
            return false;
        }
        Instant created = r.getCreatedAt() == null ? Instant.now() : r.getCreatedAt();
        return Duration.between(created, Instant.now()).toHours() <= 24;
    }

    private Instant parseDateTime(String dateStr, String timeStr) {
        try {
            String trimmed = dateStr.trim();
            if (trimmed.contains("T")) {
                try {
                    return OffsetDateTime.parse(trimmed).toInstant();
                } catch (Exception ignored) {
                    return LocalDateTime.parse(trimmed).atZone(ZoneId.systemDefault()).toInstant();
                }
            }
            LocalDate date = LocalDate.parse(trimmed);
            LocalTime time = (timeStr == null || timeStr.isBlank())
                    ? LocalTime.MIDNIGHT
                    : LocalTime.parse(timeStr.trim());
            return LocalDateTime.of(date, time).atZone(ZoneId.systemDefault()).toInstant();
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid date or time format. Expected yyyy-MM-dd and HH:mm");
        }
    }

    private String trimOrNull(String v) {
        return (v == null || v.isBlank()) ? null : v.trim();
    }
}
