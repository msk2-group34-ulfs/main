package com.ousl.lfs.ousl_lfs_backend.match.repo;

import com.ousl.lfs.ousl_lfs_backend.match.model.MatchResult;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MatchResultRepository extends JpaRepository<MatchResult, Long> {

    boolean existsByLostReport_IdAndFoundReport_Id(Long lostId, Long foundId);

    long countByLostReport_IdAndDismissedFalse(Long lostId);

    @EntityGraph(attributePaths = {"lostReport", "lostReport.user", "foundReport", "foundReport.photos"})
    List<MatchResult> findByLostReport_IdAndDismissedFalseOrderByMatchScoreDesc(Long lostId);

    @EntityGraph(attributePaths = {"lostReport", "lostReport.user", "foundReport", "foundReport.photos"})
    List<MatchResult> findByLostReport_User_EmailAndDismissedFalseOrderByMatchScoreDesc(String email);

    @EntityGraph(attributePaths = {"foundReport", "foundReport.user", "lostReport", "lostReport.photos"})
    List<MatchResult> findByFoundReport_IdAndDismissedFalseOrderByMatchScoreDesc(Long foundId);

    @EntityGraph(attributePaths = {"lostReport", "lostReport.user"})
    Optional<MatchResult> findWithLostOwnerById(Long id);
}
