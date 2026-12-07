package com.ousl.lfs.ousl_lfs_backend.claim.service;

import com.ousl.lfs.ousl_lfs_backend.claim.dto.ClaimResponse;
import com.ousl.lfs.ousl_lfs_backend.claim.model.Claim;
import com.ousl.lfs.ousl_lfs_backend.claim.model.ClaimStatus;
import com.ousl.lfs.ousl_lfs_backend.claim.repo.ClaimRepository;
import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemReport;
import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemStatus;
import com.ousl.lfs.ousl_lfs_backend.found.repo.FoundItemReportRepository;
import com.ousl.lfs.ousl_lfs_backend.found.service.FoundItemService;
import com.ousl.lfs.ousl_lfs_backend.found.service.FoundItemStorageService;
import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostItemReport;
import com.ousl.lfs.ousl_lfs_backend.lost.repo.LostItemReportRepository;
import com.ousl.lfs.ousl_lfs_backend.notification.service.NotificationService;
import com.ousl.lfs.ousl_lfs_backend.user.model.User;
import com.ousl.lfs.ousl_lfs_backend.user.repo.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ClaimService {

    private static final List<ClaimStatus> ACTIVE_CLAIM_STATUSES =
            List.of(ClaimStatus.PENDING, ClaimStatus.MORE_INFO_REQUESTED, ClaimStatus.APPROVED);

    private final ClaimRepository claimRepo;
    private final FoundItemReportRepository foundRepo;
    private final LostItemReportRepository lostRepo;
    private final UserRepository userRepo;
    private final FoundItemStorageService storageService;
    private final FoundItemService foundItemService;
    private final NotificationService notificationService;

    @Transactional
    public ClaimResponse submitClaim(
            String claimantEmail,
            Long foundItemId,
            Long lostReportId,
            String ownershipDescription,
            String proofDetails,
            String contactPhone,
            String alternativeContact,
            List<MultipartFile> photos
    ) {
        if (ownershipDescription == null || ownershipDescription.trim().length() < 20) {
            throw new IllegalArgumentException("Ownership description must be at least 20 characters");
        }

        User claimant = userRepo.findByEmail(claimantEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        FoundItemReport found = foundRepo.findWithDetailsById(foundItemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Found item not found"));

        if (found.getStatus() == FoundItemStatus.CLAIMED || found.getStatus() == FoundItemStatus.DISPOSED) {
            throw new IllegalStateException("This item is no longer available for claiming");
        }

        if (found.getUser() != null && found.getUser().getEmail().equalsIgnoreCase(claimantEmail)) {
            throw new IllegalArgumentException("You cannot claim an item you reported as found");
        }

        if (claimRepo.findFirstByFoundItem_IdAndClaimant_EmailAndStatusIn(
                foundItemId, claimantEmail, ACTIVE_CLAIM_STATUSES).isPresent()) {
            throw new IllegalStateException("You already have an active claim for this item");
        }

        LostItemReport lost = null;
        if (lostReportId != null) {
            lost = lostRepo.findWithUserById(lostReportId)
                    .orElseThrow(() -> new IllegalArgumentException("Linked lost report not found"));
            if (!lost.getUser().getEmail().equalsIgnoreCase(claimantEmail)) {
                throw new SecurityException("You can only link your own lost item report");
            }
        }

        boolean highValue = found.getCategory() == ItemCategory.ELECTRONICS
                || (lost != null && lost.getEstimatedValue() != null && lost.getEstimatedValue() >= 5000.0);

        Claim claim = new Claim();
        claim.setFoundItem(found);
        claim.setLostReport(lost);
        claim.setClaimant(claimant);
        claim.setStatus(ClaimStatus.PENDING);
        claim.setOwnershipDescription(ownershipDescription.trim());
        claim.setProofDetails(trimOrNull(proofDetails));
        claim.setContactPhone(trimOrNull(contactPhone));
        claim.setAlternativeContact(trimOrNull(alternativeContact));
        claim.setHighValue(highValue);

        claim = claimRepo.save(claim);

        List<String> proofUrls = storageService.saveClaimProofs(claim.getId(), photos);
        if (!proofUrls.isEmpty()) {
            claim.setProofUrls(new ArrayList<>(proofUrls));
            claim = claimRepo.save(claim);
        }

        if (found.getStatus() == FoundItemStatus.AVAILABLE) {
            found.setStatus(FoundItemStatus.CLAIM_PENDING);
            foundRepo.save(found);
        }

        // Notify claimant
        notificationService.notify(
                claimant,
                "CLAIM",
                "Claim Submitted",
                "Your claim for found item " + found.getTrackingNumber() + " has been submitted for admin review.",
                "/my-items?tab=claims",
                true
        );

        // Notify finder
        if (found.getUser() != null) {
            notificationService.notify(
                    found.getUser(),
                    "CLAIM",
                    "Someone Claimed Your Found Item",
                    "A claim has been submitted for " + found.getTrackingNumber() + " and is under review.",
                    "/found-items/" + found.getId(),
                    true
            );
        }

        // Notify admins
        for (User admin : userRepo.findByRoleIgnoreCase("ADMIN")) {
            notificationService.notify(
                    admin,
                    "CLAIM",
                    "New Claim Pending Review" + (highValue ? " (High-Value)" : ""),
                    claimant.getFullName() + " submitted a claim for " + found.getTrackingNumber() + ".",
                    "/admin",
                    false
            );
        }

        return toDto(claim);
    }

    @Transactional(readOnly = true)
    public List<ClaimResponse> myClaims(String email) {
        return claimRepo.findByClaimant_EmailOrderByCreatedAtDesc(email)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public ClaimResponse getClaim(Long id, String email, boolean isAdmin) {
        Claim c = claimRepo.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Claim not found"));
        if (!isAdmin && !c.getClaimant().getEmail().equalsIgnoreCase(email)) {
            throw new SecurityException("Not allowed to view this claim");
        }
        return toDto(c);
    }

    @Transactional
    public ClaimResponse submitAdditionalInfo(Long id, String email, String additionalInfo, List<MultipartFile> photos) {
        if (additionalInfo == null || additionalInfo.trim().isEmpty()) {
            throw new IllegalArgumentException("Additional information is required");
        }

        Claim c = claimRepo.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Claim not found"));
        if (!c.getClaimant().getEmail().equalsIgnoreCase(email)) {
            throw new SecurityException("Only the claimant can update this claim");
        }
        if (c.getStatus() != ClaimStatus.MORE_INFO_REQUESTED) {
            throw new IllegalStateException("Additional info can only be submitted when requested by an admin");
        }

        c.setAdditionalInfo(additionalInfo.trim());
        List<String> newUrls = storageService.saveClaimProofs(c.getId(), photos);
        if (!newUrls.isEmpty()) {
            if (c.getProofUrls() == null) c.setProofUrls(new ArrayList<>());
            c.getProofUrls().addAll(newUrls);
        }
        c.setStatus(ClaimStatus.PENDING);
        c = claimRepo.save(c);

        for (User admin : userRepo.findByRoleIgnoreCase("ADMIN")) {
            notificationService.notify(
                    admin,
                    "CLAIM",
                    "Additional Claim Info Received",
                    c.getClaimant().getFullName() + " provided additional info for claim #" + c.getId() + ".",
                    "/admin",
                    false
            );
        }

        return toDto(c);
    }

    @Transactional
    public ClaimResponse schedulePickup(
            Long id,
            String email,
            LocalDateTime pickupTime,
            LocalDateTime pickupSlotEnd,
            String pickupLocation
    ) {
        if (pickupTime == null || pickupTime.isBefore(LocalDateTime.now().minusMinutes(5))) {
            throw new IllegalArgumentException("Pickup start time must be in the future");
        }
        if (pickupSlotEnd != null && pickupSlotEnd.isBefore(pickupTime)) {
            throw new IllegalArgumentException("Pickup end time must be after start time");
        }

        Claim c = claimRepo.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Claim not found"));
        if (!c.getClaimant().getEmail().equalsIgnoreCase(email)) {
            throw new SecurityException("Only the claimant can schedule pickup");
        }
        if (c.getStatus() != ClaimStatus.APPROVED) {
            throw new IllegalStateException("Pickup can only be scheduled for approved claims");
        }

        c.setPickupTime(pickupTime);
        c.setPickupSlotEnd(pickupSlotEnd);
        if (pickupLocation != null && !pickupLocation.isBlank()) {
            c.setPickupLocation(pickupLocation.trim());
        }
        c = claimRepo.save(c);

        notificationService.notify(
                c.getClaimant(),
                "CLAIM",
                "Pickup Scheduled",
                "Your pickup for " + c.getFoundItem().getTrackingNumber() + " is scheduled for " + pickupTime
                        + " at " + (c.getPickupLocation() == null ? "the Lost & Found Office" : c.getPickupLocation())
                        + ". Please bring your Student/Staff ID and proof of ownership.",
                "/claims",
                true
        );

        return toDto(c);
    }

    @Transactional
    public ClaimResponse cancelClaim(Long id, String email) {
        Claim c = claimRepo.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Claim not found"));
        if (!c.getClaimant().getEmail().equalsIgnoreCase(email)) {
            throw new SecurityException("Only the claimant can cancel this claim");
        }
        if (c.getStatus() != ClaimStatus.PENDING && c.getStatus() != ClaimStatus.MORE_INFO_REQUESTED) {
            throw new IllegalStateException("Only pending claims can be cancelled");
        }

        c.setStatus(ClaimStatus.CANCELLED);
        c = claimRepo.save(c);

        // Restore found item to AVAILABLE if no other active claims remain
        FoundItemReport found = c.getFoundItem();
        if (found.getStatus() == FoundItemStatus.CLAIM_PENDING) {
            long remaining = claimRepo.countByFoundItem_IdAndStatusIn(found.getId(), ACTIVE_CLAIM_STATUSES);
            if (remaining == 0) {
                found.setStatus(FoundItemStatus.AVAILABLE);
                foundRepo.save(found);
            }
        }

        return toDto(c);
    }

    public ClaimResponse toDto(Claim c) {
        return new ClaimResponse(
                c.getId(),
                c.getStatus(),
                foundItemService.toSummary(c.getFoundItem()),
                c.getLostReport() == null ? null : c.getLostReport().getId(),
                c.getLostReport() == null ? null : c.getLostReport().getTrackingNumber(),
                c.getClaimant().getFullName(),
                c.getClaimant().getEmail(),
                c.getOwnershipDescription(),
                c.getProofDetails(),
                c.getContactPhone(),
                c.getAlternativeContact(),
                c.getAdditionalInfo(),
                c.getProofUrls() == null ? List.of() : List.copyOf(c.getProofUrls()),
                c.getAdminNote(),
                c.getPickupLocation(),
                c.getPickupTime(),
                c.getPickupSlotEnd(),
                c.isHighValue(),
                c.getCreatedAt(),
                c.getUpdatedAt(),
                c.getReviewedAt()
        );
    }

    private String trimOrNull(String v) {
        return (v == null || v.isBlank()) ? null : v.trim();
    }
}
