package com.ousl.lfs.ousl_lfs_backend.match.controller;

import com.ousl.lfs.ousl_lfs_backend.match.dto.MatchResultResponse;
import com.ousl.lfs.ousl_lfs_backend.match.service.MatchService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/matches")
@RequiredArgsConstructor
public class MatchController {

    private final MatchService matchService;

    public record RateMatchRequest(String rating, String confidence, Boolean dismissed) {}

    @GetMapping
    public ResponseEntity<List<MatchResultResponse>> myMatches(Authentication auth) {
        return ResponseEntity.ok(matchService.getMyMatches(auth.getName()));
    }

    @GetMapping("/lost/{lostId}")
    public ResponseEntity<List<MatchResultResponse>> matchFoundForLost(
            @PathVariable Long lostId,
            Authentication auth
    ) {
        return ResponseEntity.ok(matchService.getMatchesForLost(lostId, auth.getName(), isAdmin(auth)));
    }

    @GetMapping("/found/{foundId}")
    public ResponseEntity<List<MatchResultResponse>> matchLostForFound(
            @PathVariable Long foundId,
            Authentication auth
    ) {
        return ResponseEntity.ok(matchService.getMatchesForFound(foundId, auth.getName(), isAdmin(auth)));
    }

    @PatchMapping("/{matchId}/dismiss")
    public ResponseEntity<Map<String, String>> dismiss(
            @PathVariable Long matchId,
            Authentication auth
    ) {
        matchService.dismissMatch(matchId, auth.getName());
        return ResponseEntity.ok(Map.of("message", "Match dismissed."));
    }

    @PatchMapping("/{matchId}/rate")
    public ResponseEntity<Map<String, String>> rate(
            @PathVariable Long matchId,
            @RequestBody RateMatchRequest req,
            Authentication auth
    ) {
        String level = req == null ? null : (req.rating() != null ? req.rating() : req.confidence());
        matchService.rateMatch(matchId, auth.getName(), level);
        return ResponseEntity.ok(Map.of("message", "Match rating saved."));
    }

    @PatchMapping("/{matchId}/feedback")
    public ResponseEntity<Map<String, String>> feedback(
            @PathVariable Long matchId,
            @RequestBody RateMatchRequest req,
            Authentication auth
    ) {
        if (req != null && Boolean.TRUE.equals(req.dismissed())) {
            matchService.dismissMatch(matchId, auth.getName());
            return ResponseEntity.ok(Map.of("message", "Match dismissed."));
        }
        String level = req == null ? null : (req.confidence() != null ? req.confidence() : req.rating());
        if (level != null && !level.isBlank()) {
            matchService.rateMatch(matchId, auth.getName(), level);
        }
        return ResponseEntity.ok(Map.of("message", "Match feedback saved."));
    }

    private boolean isAdmin(Authentication auth) {
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()) || "ROLE_SYSTEM_ADMIN".equals(a.getAuthority()));
    }
}
