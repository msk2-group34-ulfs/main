package com.ousl.lfs.ousl_lfs_backend.found.service;

import com.ousl.lfs.ousl_lfs_backend.claim.model.Claim;
import com.ousl.lfs.ousl_lfs_backend.claim.model.ClaimStatus;
import com.ousl.lfs.ousl_lfs_backend.claim.repo.ClaimRepository;
import com.ousl.lfs.ousl_lfs_backend.common.dto.PageResponse;
import com.ousl.lfs.ousl_lfs_backend.found.dto.*;
import com.ousl.lfs.ousl_lfs_backend.found.model.*;
import com.ousl.lfs.ousl_lfs_backend.found.repo.FoundItemReportRepository;
import com.ousl.lfs.ousl_lfs_backend.found.repo.FoundItemSpecs;
import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;
import com.ousl.lfs.ousl_lfs_backend.match.service.MatchService;
import com.ousl.lfs.ousl_lfs_backend.search.service.SavedSearchService;
import com.ousl.lfs.ousl_lfs_backend.user.model.User;
import com.ousl.lfs.ousl_lfs_backend.user.repo.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FoundItemService {

    private static final List<FoundItemStatus> PUBLIC_STATUSES =
            List.of(FoundItemStatus.AVAILABLE, FoundItemStatus.CLAIM_PENDING);
    private static final List<ClaimStatus> ACTIVE_CLAIM_STATUSES =
            List.of(ClaimStatus.PENDING, ClaimStatus.MORE_INFO_REQUESTED, ClaimStatus.APPROVED);

    private final FoundItemReportRepository repo;
    private final UserRepository userRepo;
    private final ClaimRepository claimRepo;
    private final FoundItemStorageService storageService;
    private final MatchService matchService;
    private final SavedSearchService savedSearchService;

    @Transactional
    public FoundItemCreateResponse createFoundItem(
            String userEmail,
            String categoryRaw,
            String description,
            String foundLocation,
            String foundDateStr,
            String foundTimeStr,
            String possessionStatusRaw,
            String holdingLocationDetails,
            String availabilityTimes,
            String preferredContactMethodRaw,
            String serialNumberOrMarkings,
            List<MultipartFile> photos
    ) {
        ItemCategory category = ItemCategory.from(categoryRaw);

        if (description == null || description.trim().length() < 20) {
            throw new IllegalArgumentException("Description must be at least 20 characters");
        }
        if (foundLocation == null || foundLocation.isBlank()) {
            throw new IllegalArgumentException("Found location is required");
        }
        if (foundDateStr == null || foundDateStr.isBlank()) {
            throw new IllegalArgumentException("Date found is required");
        }
        if (holdingLocationDetails == null || holdingLocationDetails.isBlank()) {
            throw new IllegalArgumentException("Holding location details are required");
        }

        Instant foundAt = parseDateTime(foundDateStr, foundTimeStr);
        PossessionStatus possessionStatus = parseEnum(PossessionStatus.class, possessionStatusRaw, PossessionStatus.SELF);
        PreferredContactMethod contactMethod = parseEnum(PreferredContactMethod.class, preferredContactMethodRaw, PreferredContactMethod.EMAIL);

        User user = userRepo.findByEmail(userEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        FoundItemReport report = new FoundItemReport();
        report.setCategory(category);
        report.setDescription(description.trim());
        report.setFoundLocation(foundLocation.trim());
        report.setFoundAt(foundAt);
        report.setPossessionStatus(possessionStatus);
        report.setHoldingLocationDetails(holdingLocationDetails.trim());
        report.setAvailabilityTimes(availabilityTimes == null || availabilityTimes.isBlank() ? null : availabilityTimes.trim());
        report.setPreferredContactMethod(contactMethod);
        report.setSerialNumberOrMarkings(serialNumberOrMarkings == null || serialNumberOrMarkings.isBlank() ? null : serialNumberOrMarkings.trim());
        report.setStatus(FoundItemStatus.AVAILABLE);
        report.setUser(user);
        report.setTrackingNumber("TMP-" + UUID.randomUUID());

        report = repo.save(report);

        String tracking = "FND-" +
                DateTimeFormatter.ofPattern("yyyyMMdd").format(OffsetDateTime.now()) +
                "-" + String.format("%06d", report.getId());
        report.setTrackingNumber(tracking);

        List<String> photoUrls = storageService.saveFoundPhotos(tracking, photos);
        for (String url : photoUrls) {
            FoundItemPhoto p = new FoundItemPhoto();
            p.setPath(url);
            report.addPhoto(p);
        }

        report = repo.save(report);

        int matchCount = matchService.matchForFoundItem(report);
        savedSearchService.notifyMatchingFoundSearch(report);

        return new FoundItemCreateResponse(
                report.getId(),
                report.getTrackingNumber(),
                matchCount,
                "Found item reported successfully."
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<FoundItemSummaryResponse> searchPublic(
            String q,
            List<ItemCategory> categories,
            String location,
            LocalDate from,
            LocalDate to,
            int page,
            int size,
            String sortRaw
    ) {
        Sort sort = parseSort(sortRaw);
        Pageable pageable = PageRequest.of(page, Math.min(Math.max(size, 1), 50), sort);

        Specification<FoundItemReport> spec = Specification.allOf(
                FoundItemSpecs.statusIn(PUBLIC_STATUSES),
                FoundItemSpecs.categoriesIn(categories),
                FoundItemSpecs.keywordLike(q),
                FoundItemSpecs.locationLike(location),
                FoundItemSpecs.foundAtFrom(from),
                FoundItemSpecs.foundAtTo(to)
        );

        Page<FoundItemSummaryResponse> res = repo.findAll(spec, pageable).map(this::toSummary);
        return PageResponse.from(res);
    }

    @Transactional(readOnly = true)
    public List<FoundItemSummaryResponse> recent(int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), 24);
        Pageable pageable = PageRequest.of(0, safeLimit);
        return repo.findByStatusInOrderByCreatedAtDesc(PUBLIC_STATUSES, pageable)
                .getContent()
                .stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public FoundItemDetailResponse getDetail(Long id, String viewerEmail, boolean isAdmin) {
        FoundItemReport r = repo.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Found item not found"));
        return toDetail(r, viewerEmail, isAdmin);
    }

    @Transactional(readOnly = true)
    public PageResponse<FoundItemSummaryResponse> myReports(String email, int page, int size) {
        Pageable pageable = PageRequest.of(page, Math.min(Math.max(size, 1), 50));
        Page<FoundItemSummaryResponse> res = repo.findByUser_EmailOrderByCreatedAtDesc(email, pageable)
                .map(this::toSummary);
        return PageResponse.from(res);
    }

    @Transactional
    public FoundItemDetailResponse updateLocation(Long id, String userEmail, boolean isAdmin, FoundItemLocationUpdateRequest req) {
        FoundItemReport r = repo.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Found item not found"));

        if (!isAdmin && !r.getUser().getEmail().equalsIgnoreCase(userEmail)) {
            throw new SecurityException("Only the finder or an administrator can update this item's location");
        }

        if (req.possessionStatus() != null) r.setPossessionStatus(req.possessionStatus());
        if (req.holdingLocationDetails() != null && !req.holdingLocationDetails().isBlank()) {
            r.setHoldingLocationDetails(req.holdingLocationDetails().trim());
        }
        if (req.availabilityTimes() != null) {
            r.setAvailabilityTimes(req.availabilityTimes().isBlank() ? null : req.availabilityTimes().trim());
        }
        if (req.preferredContactMethod() != null) {
            r.setPreferredContactMethod(req.preferredContactMethod());
        }

        r = repo.save(r);
        return toDetail(r, userEmail, isAdmin);
    }

    public FoundItemSummaryResponse toSummary(FoundItemReport r) {
        List<String> urls = r.getPhotos() == null ? List.of()
                : r.getPhotos().stream().map(FoundItemPhoto::getPath).toList();
        long claims = claimRepo.countByFoundItem_IdAndStatusIn(r.getId(), ACTIVE_CLAIM_STATUSES);
        return new FoundItemSummaryResponse(
                r.getId(),
                r.getTrackingNumber(),
                r.getCategory(),
                r.getCategory().label(),
                r.getDescription(),
                r.getFoundLocation(),
                r.getFoundAt(),
                r.getStatus(),
                urls,
                r.getCreatedAt(),
                claims
        );
    }

    public FoundItemDetailResponse toDetail(FoundItemReport r, String viewerEmail, boolean isAdmin) {
        List<String> urls = r.getPhotos() == null ? List.of()
                : r.getPhotos().stream().map(FoundItemPhoto::getPath).toList();

        boolean isOwner = viewerEmail != null && r.getUser() != null
                && r.getUser().getEmail().equalsIgnoreCase(viewerEmail);

        Long myClaimId = null;
        if (viewerEmail != null) {
            Optional<Claim> existing = claimRepo.findFirstByFoundItem_IdAndClaimant_EmailAndStatusIn(
                    r.getId(), viewerEmail, ACTIVE_CLAIM_STATUSES);
            myClaimId = existing.map(Claim::getId).orElse(null);
        }

        boolean claimableStatus = r.getStatus() == FoundItemStatus.AVAILABLE
                || r.getStatus() == FoundItemStatus.CLAIM_PENDING;
        boolean canClaim = claimableStatus && !isOwner && myClaimId == null;

        return new FoundItemDetailResponse(
                r.getId(),
                r.getTrackingNumber(),
                r.getCategory(),
                r.getCategory().label(),
                r.getDescription(),
                r.getFoundLocation(),
                r.getFoundAt(),
                r.getStatus(),
                urls,
                r.getCreatedAt(),
                r.getPossessionStatus(),
                r.getHoldingLocationDetails(),
                r.getAvailabilityTimes(),
                r.getPreferredContactMethod(),
                r.getUser() == null ? "Community Member" : r.getUser().getFullName(),
                (isOwner || isAdmin) ? r.getSerialNumberOrMarkings() : null,
                isAdmin ? r.getAdminNote() : null,
                isOwner,
                canClaim,
                myClaimId
        );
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

    private <E extends Enum<E>> E parseEnum(Class<E> cls, String raw, E defaultVal) {
        if (raw == null || raw.isBlank()) return defaultVal;
        try {
            return Enum.valueOf(cls, raw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid value for " + cls.getSimpleName() + ": " + raw);
        }
    }

    private Sort parseSort(String sortRaw) {
        if (sortRaw == null || sortRaw.isBlank() || "relevance".equalsIgnoreCase(sortRaw.trim())) {
            return Sort.by(Sort.Direction.DESC, "createdAt");
        }
        String[] parts = sortRaw.split(",");
        String field = parts[0].trim();
        String dir = parts.length > 1 ? parts[1].trim() : "desc";
        if (!List.of("foundAt", "createdAt", "foundLocation", "category").contains(field)) {
            field = "foundAt";
        }
        return Sort.by("asc".equalsIgnoreCase(dir) ? Sort.Direction.ASC : Sort.Direction.DESC, field);
    }
}
