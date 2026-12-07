package com.ousl.lfs.ousl_lfs_backend.match.service;

import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemPhoto;
import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemReport;
import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemStatus;
import com.ousl.lfs.ousl_lfs_backend.found.repo.FoundItemReportRepository;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostItemPhoto;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostItemReport;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostReportStatus;
import com.ousl.lfs.ousl_lfs_backend.lost.repo.LostItemReportRepository;
import com.ousl.lfs.ousl_lfs_backend.match.dto.MatchItemSummary;
import com.ousl.lfs.ousl_lfs_backend.match.dto.MatchResultResponse;
import com.ousl.lfs.ousl_lfs_backend.match.model.MatchResult;
import com.ousl.lfs.ousl_lfs_backend.match.repo.MatchResultRepository;
import com.ousl.lfs.ousl_lfs_backend.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class MatchService {

    private static final int MATCH_THRESHOLD = 45;
    private static final Set<String> VALID_RATINGS = Set.of("HIGH", "MEDIUM", "LOW");
    private static final List<FoundItemStatus> ACTIVE_FOUND_STATUSES =
            List.of(FoundItemStatus.AVAILABLE, FoundItemStatus.CLAIM_PENDING);
    private static final List<LostReportStatus> ACTIVE_LOST_STATUSES =
            List.of(LostReportStatus.ACTIVE, LostReportStatus.POTENTIAL_MATCH);

    private final FoundItemReportRepository foundRepo;
    private final LostItemReportRepository lostRepo;
    private final MatchResultRepository matchRepo;
    private final MatchEngine engine;
    private final NotificationService notificationService;

    @Transactional
    public int matchForLostItem(LostItemReport lost) {
        return generateMatchesForLost(lost);
    }

    @Transactional
    public int matchForFoundItem(FoundItemReport found) {
        return generateMatchesForFound(found);
    }

    @Transactional
    public List<MatchResultResponse> getMyMatches(String userEmail) {
        List<LostItemReport> myLost = lostRepo.findByUser_EmailOrderByCreatedAtDesc(userEmail, Pageable.unpaged())
                .getContent();
        for (LostItemReport l : myLost) {
            generateMatchesForLost(l);
        }
        return matchRepo.findByLostReport_User_EmailAndDismissedFalseOrderByMatchScoreDesc(userEmail)
                .stream()
                .map(this::toFoundMatchDto)
                .toList();
    }

    @Transactional
    public List<MatchResultResponse> getMatchesForLost(Long lostId, String userEmail, boolean isAdmin) {
        LostItemReport lost = lostRepo.findWithUserById(lostId)
                .orElseThrow(() -> new IllegalArgumentException("Lost item not found"));

        if (!isAdmin && !lost.getUser().getEmail().equalsIgnoreCase(userEmail)) {
            throw new SecurityException("You are not allowed to view matches for this report");
        }

        generateMatchesForLost(lost);

        return matchRepo.findByLostReport_IdAndDismissedFalseOrderByMatchScoreDesc(lostId)
                .stream()
                .map(this::toFoundMatchDto)
                .toList();
    }

    @Transactional
    public List<MatchResultResponse> getMatchesForFound(Long foundId, String userEmail, boolean isAdmin) {
        FoundItemReport found = foundRepo.findWithDetailsById(foundId)
                .orElseThrow(() -> new IllegalArgumentException("Found item not found"));

        if (!isAdmin && !found.getUser().getEmail().equalsIgnoreCase(userEmail)) {
            throw new SecurityException("You are not allowed to view matches for this found item");
        }

        generateMatchesForFound(found);

        return matchRepo.findByFoundReport_IdAndDismissedFalseOrderByMatchScoreDesc(foundId)
                .stream()
                .map(this::toLostMatchDto)
                .toList();
    }

    @Transactional
    public void dismissMatch(Long matchId, String userEmail) {
        MatchResult m = matchRepo.findWithLostOwnerById(matchId)
                .orElseThrow(() -> new IllegalArgumentException("Match not found"));
        if (!m.getLostReport().getUser().getEmail().equalsIgnoreCase(userEmail)) {
            throw new SecurityException("Only the lost-item owner can dismiss this match");
        }
        m.setDismissed(true);
        matchRepo.save(m);
    }

    @Transactional
    public void rateMatch(Long matchId, String userEmail, String rating) {
        if (rating == null || !VALID_RATINGS.contains(rating.trim().toUpperCase())) {
            throw new IllegalArgumentException("Rating must be HIGH, MEDIUM, or LOW");
        }
        MatchResult m = matchRepo.findWithLostOwnerById(matchId)
                .orElseThrow(() -> new IllegalArgumentException("Match not found"));
        if (!m.getLostReport().getUser().getEmail().equalsIgnoreCase(userEmail)) {
            throw new SecurityException("Only the lost-item owner can rate this match");
        }
        m.setUserRating(rating.trim().toUpperCase());
        matchRepo.save(m);
    }

    private int generateMatchesForLost(LostItemReport lost) {
        if (lost.getStatus() == LostReportStatus.ARCHIVED || lost.getStatus() == LostReportStatus.CLAIMED) {
            return 0;
        }
        List<FoundItemReport> foundItems = foundRepo.findByCategoryAndStatusIn(lost.getCategory(), ACTIVE_FOUND_STATUSES);
        int created = 0;

        for (FoundItemReport found : foundItems) {
            if (matchRepo.existsByLostReport_IdAndFoundReport_Id(lost.getId(), found.getId())) continue;

            int score = engine.calculateScore(lost, found);
            if (score >= MATCH_THRESHOLD) {
                MatchResult m = new MatchResult();
                m.setLostReport(lost);
                m.setFoundReport(found);
                m.setMatchScore(score);
                m.setNotified(true);
                matchRepo.save(m);

                if (lost.getStatus() == LostReportStatus.ACTIVE) {
                    lost.setStatus(LostReportStatus.POTENTIAL_MATCH);
                    lostRepo.save(lost);
                }

                notificationService.notify(
                        lost.getUser(),
                        "MATCH",
                        "Potential Match Found (" + score + "%)",
                        "A found item (" + found.getTrackingNumber() + ") near " + found.getFoundLocation()
                                + " may match your lost report " + lost.getTrackingNumber() + ".",
                        "/items/found-" + found.getId(),
                        true
                );
                created++;
            }
        }
        return created;
    }

    private int generateMatchesForFound(FoundItemReport found) {
        if (found.getStatus() == FoundItemStatus.CLAIMED || found.getStatus() == FoundItemStatus.DISPOSED) {
            return 0;
        }
        List<LostItemReport> lostItems = lostRepo.findByCategoryAndStatusIn(found.getCategory(), ACTIVE_LOST_STATUSES);
        int created = 0;

        for (LostItemReport lost : lostItems) {
            if (matchRepo.existsByLostReport_IdAndFoundReport_Id(lost.getId(), found.getId())) continue;

            int score = engine.calculateScore(lost, found);
            if (score >= MATCH_THRESHOLD) {
                MatchResult m = new MatchResult();
                m.setLostReport(lost);
                m.setFoundReport(found);
                m.setMatchScore(score);
                m.setNotified(true);
                matchRepo.save(m);

                if (lost.getStatus() == LostReportStatus.ACTIVE) {
                    lost.setStatus(LostReportStatus.POTENTIAL_MATCH);
                    lostRepo.save(lost);
                }

                notificationService.notify(
                        lost.getUser(),
                        "MATCH",
                        "Potential Match Found (" + score + "%)",
                        "A newly reported found item (" + found.getTrackingNumber() + ") near "
                                + found.getFoundLocation() + " may match your lost report " + lost.getTrackingNumber() + ".",
                        "/items/found-" + found.getId(),
                        true
                );
                created++;
            }
        }
        return created;
    }

    private MatchResultResponse toFoundMatchDto(MatchResult m) {
        FoundItemReport f = m.getFoundReport();
        LostItemReport l = m.getLostReport();
        List<String> urls = f.getPhotos() == null ? List.of()
                : f.getPhotos().stream().map(FoundItemPhoto::getPath).toList();
        MatchItemSummary item = new MatchItemSummary(
                f.getId(),
                f.getTrackingNumber(),
                f.getCategory().name(),
                f.getCategory().label(),
                f.getDescription(),
                f.getFoundLocation(),
                f.getFoundAt(),
                urls,
                "FOUND",
                f.getStatus().name()
        );
        return new MatchResultResponse(
                m.getId(),
                l.getId(),
                l.getTrackingNumber(),
                m.getMatchScore(),
                engine.likelihoodFromScore(m.getMatchScore()),
                m.getUserRating(),
                m.isDismissed(),
                m.getCreatedAt(),
                item
        );
    }

    private MatchResultResponse toLostMatchDto(MatchResult m) {
        LostItemReport l = m.getLostReport();
        List<String> urls = l.getPhotos() == null ? List.of()
                : l.getPhotos().stream().map(LostItemPhoto::getFilePath).toList();
        MatchItemSummary item = new MatchItemSummary(
                l.getId(),
                l.getTrackingNumber(),
                l.getCategory().name(),
                l.getCategory().label(),
                l.getDescription(),
                l.getLostLocation(),
                l.getLostDate(),
                urls,
                "LOST",
                l.getStatus().name()
        );
        return new MatchResultResponse(
                m.getId(),
                l.getId(),
                l.getTrackingNumber(),
                m.getMatchScore(),
                engine.likelihoodFromScore(m.getMatchScore()),
                m.getUserRating(),
                m.isDismissed(),
                m.getCreatedAt(),
                item
        );
    }
}
