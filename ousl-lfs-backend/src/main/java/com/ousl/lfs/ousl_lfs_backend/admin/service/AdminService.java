package com.ousl.lfs.ousl_lfs_backend.admin.service;

import com.ousl.lfs.ousl_lfs_backend.claim.dto.ClaimResponse;
import com.ousl.lfs.ousl_lfs_backend.claim.model.Claim;
import com.ousl.lfs.ousl_lfs_backend.claim.model.ClaimStatus;
import com.ousl.lfs.ousl_lfs_backend.claim.repo.ClaimRepository;
import com.ousl.lfs.ousl_lfs_backend.claim.service.ClaimService;
import com.ousl.lfs.ousl_lfs_backend.common.dto.PageResponse;
import com.ousl.lfs.ousl_lfs_backend.found.dto.FoundItemDetailResponse;
import com.ousl.lfs.ousl_lfs_backend.found.dto.FoundItemSummaryResponse;
import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemPhoto;
import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemReport;
import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemStatus;
import com.ousl.lfs.ousl_lfs_backend.found.repo.FoundItemReportRepository;
import com.ousl.lfs.ousl_lfs_backend.found.repo.FoundItemSpecs;
import com.ousl.lfs.ousl_lfs_backend.found.service.FoundItemService;
import com.ousl.lfs.ousl_lfs_backend.lost.dto.LostItemListItemResponse;
import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostItemPhoto;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostItemReport;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostReportStatus;
import com.ousl.lfs.ousl_lfs_backend.lost.repo.LostItemReportRepository;
import com.ousl.lfs.ousl_lfs_backend.lost.repo.LostItemSpecs;
import com.ousl.lfs.ousl_lfs_backend.lost.service.LostItemService;
import com.ousl.lfs.ousl_lfs_backend.notification.service.NotificationService;
import com.ousl.lfs.ousl_lfs_backend.user.model.User;
import com.ousl.lfs.ousl_lfs_backend.user.repo.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AdminService {

    private static final Set<String> VALID_ROLES = Set.of("STUDENT", "STAFF", "ADMIN", "SYSTEM_ADMIN");
    private static final List<ClaimStatus> ACTIVE_CLAIM_STATUSES =
            List.of(ClaimStatus.PENDING, ClaimStatus.MORE_INFO_REQUESTED, ClaimStatus.APPROVED);

    private final UserRepository userRepo;
    private final LostItemReportRepository lostRepo;
    private final FoundItemReportRepository foundRepo;
    private final ClaimRepository claimRepo;
    private final ClaimService claimService;
    private final FoundItemService foundItemService;
    private final LostItemService lostItemService;
    private final NotificationService notificationService;

    public record AdminStatsResponse(
            long totalUsers,
            long lostTotal,
            long lostActive,
            long foundTotal,
            long foundAvailable,
            long claimsPending,
            long claimsApproved,
            long claimsCollected,
            long claimsRejected,
            double recoveryRate,
            double avgResolutionHours,
            Map<String, Long> foundByCategory,
            Map<String, Long> lostByCategory
    ) {}

    public record AdminUserResponse(
            Long id,
            String fullName,
            String email,
            String role,
            boolean enabled,
            boolean locked,
            Instant createdAt
    ) {}

    public record AdminInventoryItemResponse(
            String id,
            String trackingNumber,
            String type,
            String category,
            String description,
            String location,
            Instant occurredAt,
            String status,
            List<String> photoUrls,
            Instant createdAt,
            Instant updatedAt
    ) {}

    @Transactional(readOnly = true)
    public AdminStatsResponse getStats() {
        long totalUsers = userRepo.count();
        long lostTotal = lostRepo.count();
        long lostActive = lostRepo.countByStatus(LostReportStatus.ACTIVE)
                + lostRepo.countByStatus(LostReportStatus.POTENTIAL_MATCH);
        long foundTotal = foundRepo.count();
        long foundAvailable = foundRepo.countByStatus(FoundItemStatus.AVAILABLE);
        long foundClaimed = foundRepo.countByStatus(FoundItemStatus.CLAIMED);

        long claimsPending = claimRepo.countByStatus(ClaimStatus.PENDING)
                + claimRepo.countByStatus(ClaimStatus.MORE_INFO_REQUESTED);
        long claimsApproved = claimRepo.countByStatus(ClaimStatus.APPROVED);
        long claimsCollected = claimRepo.countByStatus(ClaimStatus.COLLECTED);
        long claimsRejected = claimRepo.countByStatus(ClaimStatus.REJECTED);

        double recoveryRate = foundTotal == 0 ? 0.0
                : Math.round((foundClaimed * 1000.0) / foundTotal) / 10.0;

        List<Claim> reviewed = claimRepo.findByReviewedAtIsNotNull();
        double avgHours = 0.0;
        if (!reviewed.isEmpty()) {
            double totalHours = reviewed.stream()
                    .filter(c -> c.getCreatedAt() != null && c.getReviewedAt() != null)
                    .mapToDouble(c -> Duration.between(c.getCreatedAt(), c.getReviewedAt()).toMinutes() / 60.0)
                    .sum();
            avgHours = Math.round((totalHours / reviewed.size()) * 10.0) / 10.0;
        }

        Map<String, Long> foundByCategory = new LinkedHashMap<>();
        Map<String, Long> lostByCategory = new LinkedHashMap<>();
        for (ItemCategory cat : ItemCategory.values()) {
            foundByCategory.put(cat.name(), foundRepo.countByCategory(cat));
            lostByCategory.put(cat.name(), lostRepo.countByCategory(cat));
        }

        return new AdminStatsResponse(
                totalUsers,
                lostTotal,
                lostActive,
                foundTotal,
                foundAvailable,
                claimsPending,
                claimsApproved,
                claimsCollected,
                claimsRejected,
                recoveryRate,
                avgHours,
                foundByCategory,
                lostByCategory
        );
    }

    @Transactional(readOnly = true)
    public List<AdminInventoryItemResponse> getUnifiedInventory(
            String statusFilter,
            String locationFilter,
            String categoryRaw,
            String q
    ) {
        ItemCategory category = (categoryRaw == null || categoryRaw.isBlank()) ? null : ItemCategory.from(categoryRaw);
        List<AdminInventoryItemResponse> all = new ArrayList<>();

        Specification<FoundItemReport> foundSpec = Specification.allOf(
                category == null ? (r, query, cb) -> cb.conjunction() : FoundItemSpecs.categoriesIn(List.of(category)),
                FoundItemSpecs.locationLike(locationFilter),
                FoundItemSpecs.keywordLike(q)
        );
        for (FoundItemReport f : foundRepo.findAll(foundSpec, PageRequest.of(0, 100, Sort.by(Sort.Direction.DESC, "createdAt"))).getContent()) {
            String uiStatus = f.getStatus() == FoundItemStatus.AVAILABLE ? "ACTIVE" : f.getStatus().name();
            if (statusFilter != null && !statusFilter.isBlank() && !statusFilter.equalsIgnoreCase(uiStatus)
                    && !statusFilter.equalsIgnoreCase(f.getStatus().name())) {
                continue;
            }
            List<String> urls = f.getPhotos() == null ? List.of()
                    : f.getPhotos().stream().map(FoundItemPhoto::getPath).toList();
            all.add(new AdminInventoryItemResponse(
                    "found-" + f.getId(),
                    f.getTrackingNumber(),
                    "FOUND",
                    f.getCategory().label(),
                    f.getDescription(),
                    f.getFoundLocation(),
                    f.getFoundAt(),
                    uiStatus,
                    urls,
                    f.getCreatedAt(),
                    f.getCreatedAt()
            ));
        }

        Specification<LostItemReport> lostSpec = Specification.allOf(
                LostItemSpecs.categoryIs(category),
                LostItemSpecs.locationLike(locationFilter),
                LostItemSpecs.keywordLike(q)
        );
        for (LostItemReport l : lostRepo.findAll(lostSpec, PageRequest.of(0, 100, Sort.by(Sort.Direction.DESC, "createdAt"))).getContent()) {
            String uiStatus = l.getStatus().name();
            if (statusFilter != null && !statusFilter.isBlank() && !statusFilter.equalsIgnoreCase(uiStatus)) {
                continue;
            }
            List<String> urls = l.getPhotos() == null ? List.of()
                    : l.getPhotos().stream().map(LostItemPhoto::getFilePath).toList();
            all.add(new AdminInventoryItemResponse(
                    "lost-" + l.getId(),
                    l.getTrackingNumber(),
                    "LOST",
                    l.getCategory().label(),
                    l.getDescription(),
                    l.getLostLocation(),
                    l.getLostDate(),
                    uiStatus,
                    urls,
                    l.getCreatedAt(),
                    l.getCreatedAt()
            ));
        }

        all.sort(Comparator.comparing(
                (AdminInventoryItemResponse i) -> i.createdAt() == null ? Instant.EPOCH : i.createdAt()
        ).reversed());
        return all;
    }

    @Transactional
    public AdminInventoryItemResponse updateUnifiedInventoryStatus(
            String compositeId,
            String statusRaw,
            String adminNote,
            String adminEmail
    ) {
        if (compositeId == null || statusRaw == null || statusRaw.isBlank()) {
            throw new IllegalArgumentException("Item id and status are required");
        }
        String st = statusRaw.trim().toUpperCase();
        if (compositeId.startsWith("lost-")) {
            Long id = Long.parseLong(compositeId.substring(5));
            LostReportStatus next = switch (st) {
                case "ACTIVE" -> LostReportStatus.ACTIVE;
                case "POTENTIAL_MATCH" -> LostReportStatus.POTENTIAL_MATCH;
                case "CLAIMED" -> LostReportStatus.CLAIMED;
                case "ARCHIVED", "DISPOSED" -> LostReportStatus.ARCHIVED;
                default -> LostReportStatus.ACTIVE;
            };
            LostItemReport l = lostRepo.findWithUserById(id)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lost report not found"));
            l.setStatus(next);
            lostRepo.save(l);
            List<String> urls = l.getPhotos() == null ? List.of()
                    : l.getPhotos().stream().map(LostItemPhoto::getFilePath).toList();
            return new AdminInventoryItemResponse(
                    "lost-" + l.getId(),
                    l.getTrackingNumber(),
                    "LOST",
                    l.getCategory().label(),
                    l.getDescription(),
                    l.getLostLocation(),
                    l.getLostDate(),
                    l.getStatus().name(),
                    urls,
                    l.getCreatedAt(),
                    Instant.now()
            );
        }

        String numPart = compositeId.startsWith("found-") ? compositeId.substring(6) : compositeId;
        Long id = Long.parseLong(numPart);
        FoundItemStatus next = switch (st) {
            case "ACTIVE", "AVAILABLE", "POTENTIAL_MATCH" -> FoundItemStatus.AVAILABLE;
            case "CLAIM_PENDING" -> FoundItemStatus.CLAIM_PENDING;
            case "CLAIMED" -> FoundItemStatus.CLAIMED;
            case "DISPOSED", "ARCHIVED" -> FoundItemStatus.DISPOSED;
            default -> FoundItemStatus.AVAILABLE;
        };
        FoundItemDetailResponse updated = updateFoundItem(id, next, adminNote, adminEmail);
        String uiStatus = updated.status() == FoundItemStatus.AVAILABLE ? "ACTIVE" : updated.status().name();
        return new AdminInventoryItemResponse(
                "found-" + updated.id(),
                updated.trackingNumber(),
                "FOUND",
                updated.categoryLabel(),
                updated.description(),
                updated.foundLocation(),
                updated.foundAt(),
                uiStatus,
                updated.photoUrls(),
                updated.createdAt(),
                Instant.now()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<ClaimResponse> listClaims(ClaimStatus status, int page, int size) {
        Pageable pageable = PageRequest.of(page, Math.min(Math.max(size, 1), 50));
        Page<Claim> p = (status == null)
                ? claimRepo.findAllByOrderByCreatedAtDesc(pageable)
                : claimRepo.findByStatusOrderByCreatedAtDesc(status, pageable);
        return PageResponse.from(p.map(claimService::toDto));
    }

    @Transactional
    public ClaimResponse decideClaim(Long id, String decisionRaw, String note, String pickupLocation) {
        if (decisionRaw == null || decisionRaw.isBlank()) {
            throw new IllegalArgumentException("Decision is required");
        }
        String decision = decisionRaw.trim().toUpperCase();

        Claim c = claimRepo.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Claim not found"));

        if (note != null) c.setAdminNote(note.isBlank() ? null : note.trim());

        FoundItemReport found = c.getFoundItem();

        switch (decision) {
            case "APPROVE", "APPROVED" -> {
                String resolvedPickup = (pickupLocation != null && !pickupLocation.isBlank())
                        ? pickupLocation.trim()
                        : (found.getHoldingLocationDetails() != null && !found.getHoldingLocationDetails().isBlank()
                        ? found.getHoldingLocationDetails()
                        : "Nawala Main Campus — Security Office");
                c.setStatus(ClaimStatus.APPROVED);
                c.setPickupLocation(resolvedPickup);
                c.setReviewedAt(Instant.now());
                found.setStatus(FoundItemStatus.CLAIM_PENDING);
                foundRepo.save(found);

                notificationService.notify(
                        c.getClaimant(),
                        "CLAIM",
                        "Claim Approved!",
                        "Your claim for " + found.getTrackingNumber() + " has been approved! Pickup location: "
                                + c.getPickupLocation() + ". Please schedule a pickup time in My Claims.",
                        "/claims",
                        true
                );
            }
            case "REJECT", "REJECTED", "DENIED" -> {
                c.setStatus(ClaimStatus.REJECTED);
                c.setReviewedAt(Instant.now());
                c = claimRepo.save(c);

                if (found.getStatus() == FoundItemStatus.CLAIM_PENDING) {
                    long remaining = claimRepo.countByFoundItem_IdAndStatusIn(found.getId(), ACTIVE_CLAIM_STATUSES);
                    if (remaining == 0) {
                        found.setStatus(FoundItemStatus.AVAILABLE);
                        foundRepo.save(found);
                    }
                }

                notificationService.notify(
                        c.getClaimant(),
                        "CLAIM",
                        "Claim Not Approved",
                        "Your claim for " + found.getTrackingNumber() + " was not approved."
                                + (c.getAdminNote() != null ? " Note: " + c.getAdminNote() : ""),
                        "/claims",
                        true
                );
                return claimService.toDto(c);
            }
            case "REQUEST_INFO", "INFO_REQUESTED", "MORE_INFO_REQUESTED" -> {
                c.setStatus(ClaimStatus.MORE_INFO_REQUESTED);
                notificationService.notify(
                        c.getClaimant(),
                        "CLAIM",
                        "Additional Verification Needed",
                        "An administrator requested more information for your claim on " + found.getTrackingNumber()
                                + (c.getAdminNote() != null ? ": " + c.getAdminNote() : "."),
                        "/claims",
                        true
                );
            }
            default -> throw new IllegalArgumentException("Decision must be APPROVE, REJECT, or REQUEST_INFO");
        }

        c = claimRepo.save(c);
        return claimService.toDto(c);
    }

    @Transactional
    public ClaimResponse markCollected(Long id) {
        Claim c = claimRepo.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Claim not found"));

        if (c.getStatus() != ClaimStatus.APPROVED) {
            throw new IllegalStateException("Only approved claims can be marked as collected");
        }

        c.setStatus(ClaimStatus.COLLECTED);
        c = claimRepo.save(c);

        FoundItemReport found = c.getFoundItem();
        found.setStatus(FoundItemStatus.CLAIMED);
        foundRepo.save(found);

        if (c.getLostReport() != null) {
            LostItemReport lost = c.getLostReport();
            lost.setStatus(LostReportStatus.CLAIMED);
            lostRepo.save(lost);
        }

        notificationService.notify(
                c.getClaimant(),
                "CLAIM",
                "Item Collected",
                "Item " + found.getTrackingNumber() + " has been marked as collected. Thank you for using ULFS!",
                "/claims",
                true
        );

        return claimService.toDto(c);
    }

    @Transactional(readOnly = true)
    public PageResponse<FoundItemSummaryResponse> listFoundItems(
            FoundItemStatus status, ItemCategory category, String q, int page, int size
    ) {
        Pageable pageable = PageRequest.of(page, Math.min(Math.max(size, 1), 50), Sort.by(Sort.Direction.DESC, "createdAt"));
        Specification<FoundItemReport> spec = Specification.allOf(
                FoundItemSpecs.statusIs(status),
                category == null ? (r, query, cb) -> cb.conjunction() : FoundItemSpecs.categoriesIn(List.of(category)),
                FoundItemSpecs.keywordLike(q)
        );
        return PageResponse.from(foundRepo.findAll(spec, pageable).map(foundItemService::toSummary));
    }

    @Transactional
    public FoundItemDetailResponse updateFoundItem(Long id, FoundItemStatus status, String adminNote, String adminEmail) {
        FoundItemReport r = foundRepo.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Found item not found"));
        if (status != null) r.setStatus(status);
        if (adminNote != null) r.setAdminNote(adminNote.isBlank() ? null : adminNote.trim());
        r = foundRepo.save(r);
        return foundItemService.toDetail(r, adminEmail, true);
    }

    @Transactional(readOnly = true)
    public PageResponse<LostItemListItemResponse> listLostItems(
            LostReportStatus status, ItemCategory category, String q, int page, int size
    ) {
        Pageable pageable = PageRequest.of(page, Math.min(Math.max(size, 1), 50), Sort.by(Sort.Direction.DESC, "createdAt"));
        Specification<LostItemReport> spec = Specification.allOf(
                LostItemSpecs.statusIs(status),
                LostItemSpecs.categoryIs(category),
                LostItemSpecs.keywordLike(q)
        );
        return PageResponse.from(lostRepo.findAll(spec, pageable).map(lostItemService::toListItem));
    }

    @Transactional
    public void updateLostItemStatus(Long id, LostReportStatus status) {
        if (status == null) throw new IllegalArgumentException("Status is required");
        LostItemReport r = lostRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lost report not found"));
        r.setStatus(status);
        lostRepo.save(r);
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminUserResponse> listUsers(String q, int page, int size) {
        Pageable pageable = PageRequest.of(page, Math.min(Math.max(size, 1), 50), Sort.by(Sort.Direction.DESC, "createdAt"));
        Instant now = Instant.now();
        return PageResponse.from(userRepo.searchUsers(q, pageable).map(u -> new AdminUserResponse(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                u.getRole(),
                u.isEnabled(),
                u.getLockedUntil() != null && u.getLockedUntil().isAfter(now),
                u.getCreatedAt()
        )));
    }

    @Transactional
    public void updateUserRole(Long id, String roleRaw) {
        if (roleRaw == null || !VALID_ROLES.contains(roleRaw.trim().toUpperCase())) {
            throw new IllegalArgumentException("Role must be STUDENT, STAFF, ADMIN, or SYSTEM_ADMIN");
        }
        User u = userRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        u.setRole(roleRaw.trim().toUpperCase());
        userRepo.save(u);
    }

    @Transactional
    public int sendAnnouncement(String audienceRaw, String title, String message, boolean sendEmail) {
        if (title == null || title.isBlank() || message == null || message.isBlank()) {
            throw new IllegalArgumentException("Title and message are required");
        }
        String audience = (audienceRaw == null || audienceRaw.isBlank()) ? "ALL" : audienceRaw.trim().toUpperCase();
        Collection<User> recipients = switch (audience) {
            case "ALL", "ALL_USERS" -> userRepo.findAll();
            case "STUDENT", "STUDENTS" -> userRepo.findByRoleIgnoreCase("STUDENT");
            case "STAFF" -> userRepo.findByRoleIgnoreCase("STAFF");
            case "ADMIN", "SYSTEM_ADMIN" -> userRepo.findByRoleIgnoreCase("ADMIN");
            case "UNCLAIMED_HOLDERS" -> collectUnclaimedHolders();
            default -> throw new IllegalArgumentException("Invalid audience: " + audienceRaw);
        };

        int count = 0;
        for (User u : recipients) {
            if (u == null || !u.isEnabled()) continue;
            notificationService.notify(u, "ANNOUNCEMENT", title.trim(), message.trim(), "/settings/notifications", sendEmail);
            count++;
        }
        return count;
    }

    private Collection<User> collectUnclaimedHolders() {
        Map<Long, User> map = new LinkedHashMap<>();
        for (FoundItemReport f : foundRepo.findByStatusInOrderByCreatedAtDesc(
                List.of(FoundItemStatus.AVAILABLE, FoundItemStatus.CLAIM_PENDING), PageRequest.of(0, 500)).getContent()) {
            if (f.getUser() != null) map.put(f.getUser().getId(), f.getUser());
        }
        for (Claim c : claimRepo.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 500)).getContent()) {
            if (ACTIVE_CLAIM_STATUSES.contains(c.getStatus()) && c.getClaimant() != null) {
                map.put(c.getClaimant().getId(), c.getClaimant());
            }
        }
        for (LostItemReport l : lostRepo.findAll(
                LostItemSpecs.statusIn(List.of(LostReportStatus.ACTIVE, LostReportStatus.POTENTIAL_MATCH)),
                PageRequest.of(0, 500)).getContent()) {
            if (l.getUser() != null) map.put(l.getUser().getId(), l.getUser());
        }
        return map.values();
    }

    @Transactional(readOnly = true)
    public String generateInventoryCsv(LocalDate from, LocalDate to) {
        Instant start = (from == null ? LocalDate.now().minusDays(90) : from).atStartOfDay().toInstant(ZoneOffset.UTC);
        Instant end = (to == null ? LocalDate.now() : to).plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);

        AdminStatsResponse stats = getStats();
        List<FoundItemReport> items = foundRepo.findByCreatedAtBetweenOrderByCreatedAtDesc(start, end);
        StringBuilder sb = new StringBuilder();
        sb.append("Summary Metric,Value\n");
        sb.append("Total Lost Reports,").append(stats.lostTotal()).append('\n');
        sb.append("Total Found Logged,").append(stats.foundTotal()).append('\n');
        sb.append("Collected Claims,").append(stats.claimsCollected()).append('\n');
        sb.append("Recovery Rate,").append(stats.recoveryRate()).append("%\n");
        sb.append("Avg Resolution Time (hrs),").append(stats.avgResolutionHours()).append("\n\n");

        sb.append("ID,TrackingNumber,Category,Status,FoundLocation,HoldingLocation,Possession,FoundAt,ReportedAt,Finder,Description\n");
        for (FoundItemReport f : items) {
            sb.append(f.getId()).append(',')
                    .append(csv(f.getTrackingNumber())).append(',')
                    .append(csv(f.getCategory() == null ? "" : f.getCategory().label())).append(',')
                    .append(csv(f.getStatus() == null ? "" : f.getStatus().name())).append(',')
                    .append(csv(f.getFoundLocation())).append(',')
                    .append(csv(f.getHoldingLocationDetails())).append(',')
                    .append(csv(f.getPossessionStatus() == null ? "" : f.getPossessionStatus().name())).append(',')
                    .append(csv(f.getFoundAt() == null ? "" : f.getFoundAt().toString())).append(',')
                    .append(csv(f.getCreatedAt() == null ? "" : f.getCreatedAt().toString())).append(',')
                    .append(csv(f.getUser() == null ? "" : f.getUser().getEmail())).append(',')
                    .append(csv(f.getDescription())).append('\n');
        }
        return sb.toString();
    }

    @Transactional(readOnly = true)
    public byte[] generateInventoryPdf(String period, LocalDate from, LocalDate to) {
        LocalDate safeFrom = from == null ? LocalDate.now().minusDays(30) : from;
        LocalDate safeTo = to == null ? LocalDate.now() : to;
        Instant start = safeFrom.atStartOfDay().toInstant(ZoneOffset.UTC);
        Instant end = safeTo.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);

        AdminStatsResponse stats = getStats();
        List<FoundItemReport> items = foundRepo.findByCreatedAtBetweenOrderByCreatedAtDesc(start, end);

        List<String> lines = new ArrayList<>();
        lines.add("=== KEY PERFORMANCE METRICS ===");
        lines.add("Total Registered Users      : " + stats.totalUsers());
        lines.add("Total Lost Reports          : " + stats.lostTotal() + " (Active: " + stats.lostActive() + ")");
        lines.add("Total Found Items Logged    : " + stats.foundTotal() + " (Available: " + stats.foundAvailable() + ")");
        lines.add("Pending / Approved Claims   : " + stats.claimsPending() + " / " + stats.claimsApproved());
        lines.add("Collected Items             : " + stats.claimsCollected());
        lines.add("Recovery Rate               : " + stats.recoveryRate() + "%");
        lines.add("Average Claim Review Time   : " + stats.avgResolutionHours() + " hours");
        lines.add("");
        lines.add("=== FOUND INVENTORY RECORDS (" + items.size() + " items) ===");
        if (items.isEmpty()) {
            lines.add("No found items logged between " + safeFrom + " and " + safeTo + ".");
        } else {
            for (FoundItemReport f : items) {
                lines.add(String.format("%s | %-12s | %-24s | %s",
                        f.getTrackingNumber(),
                        f.getStatus(),
                        f.getCategory().label(),
                        f.getFoundLocation()));
            }
        }

        String label = (period == null || period.isBlank() ? "ACTIVITY" : period.toUpperCase()) + " REPORT";
        return PdfReportGenerator.generateReportPdf(
                "OUSL Lost & Found System - " + label,
                "Period: " + safeFrom + " to " + safeTo,
                lines
        );
    }

    private String csv(String v) {
        if (v == null) return "\"\"";
        return "\"" + v.replace("\"", "\"\"").replace("\r", " ").replace("\n", " ") + "\"";
    }
}
