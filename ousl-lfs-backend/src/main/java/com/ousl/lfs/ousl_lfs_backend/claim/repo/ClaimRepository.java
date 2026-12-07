package com.ousl.lfs.ousl_lfs_backend.claim.repo;

import com.ousl.lfs.ousl_lfs_backend.claim.model.Claim;
import com.ousl.lfs.ousl_lfs_backend.claim.model.ClaimStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ClaimRepository extends JpaRepository<Claim, Long> {

    @EntityGraph(attributePaths = {"foundItem", "foundItem.photos", "claimant", "lostReport"})
    List<Claim> findByClaimant_EmailOrderByCreatedAtDesc(String email);

    @EntityGraph(attributePaths = {"foundItem", "foundItem.photos", "claimant", "lostReport"})
    Optional<Claim> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"foundItem", "foundItem.photos", "claimant", "lostReport"})
    Page<Claim> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @EntityGraph(attributePaths = {"foundItem", "foundItem.photos", "claimant", "lostReport"})
    Page<Claim> findByStatusOrderByCreatedAtDesc(ClaimStatus status, Pageable pageable);

    long countByFoundItem_IdAndStatusIn(Long foundItemId, Collection<ClaimStatus> statuses);

    Optional<Claim> findFirstByFoundItem_IdAndClaimant_EmailAndStatusIn(
            Long foundItemId, String email, Collection<ClaimStatus> statuses
    );

    long countByStatus(ClaimStatus status);

    List<Claim> findByReviewedAtIsNotNull();
}
