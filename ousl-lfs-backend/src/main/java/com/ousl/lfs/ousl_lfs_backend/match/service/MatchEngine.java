package com.ousl.lfs.ousl_lfs_backend.match.service;

import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemReport;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostItemReport;
import com.ousl.lfs.ousl_lfs_backend.match.util.MatchScoring;
import org.springframework.stereotype.Component;

@Component
public class MatchEngine {

    public int calculateScore(LostItemReport lost, FoundItemReport found) {
        int score = 0;

        // Category match (strong baseline: 30)
        if (lost.getCategory() != null && lost.getCategory() == found.getCategory()) {
            score += 30;
        }

        // Description + distinguishing features overlap (up to 40)
        String lostText = (lost.getDescription() == null ? "" : lost.getDescription()) + " " +
                (lost.getDistinguishingFeatures() == null ? "" : lost.getDistinguishingFeatures());
        int textScore = MatchScoring.scoreTextStrong(lostText, found.getDescription());
        score += Math.min(40, (int) Math.round(textScore * 0.67));

        // Location similarity (up to 15)
        score += MatchScoring.scoreLocation(lost.getLostLocation(), found.getFoundLocation());

        // Date closeness (up to 15)
        score += MatchScoring.scoreDateClose(lost.getLostDate(), found.getFoundAt());

        // Serial / markings exact or partial bonus (up to 25)
        if (lost.getSerialNumberOrMarkings() != null && !lost.getSerialNumberOrMarkings().isBlank()
                && found.getSerialNumberOrMarkings() != null && !found.getSerialNumberOrMarkings().isBlank()) {
            String ls = lost.getSerialNumberOrMarkings().trim().toLowerCase();
            String fs = found.getSerialNumberOrMarkings().trim().toLowerCase();
            if (ls.equals(fs)) {
                score += 25;
            } else if (ls.contains(fs) || fs.contains(ls)) {
                score += 15;
            }
        }

        return Math.min(score, 100);
    }

    public String likelihoodFromScore(int score) {
        if (score >= 75) return "HIGH";
        if (score >= 55) return "MEDIUM";
        return "LOW";
    }
}
