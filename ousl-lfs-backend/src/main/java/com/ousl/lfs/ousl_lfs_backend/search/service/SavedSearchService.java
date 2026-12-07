package com.ousl.lfs.ousl_lfs_backend.search.service;

import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemReport;
import com.ousl.lfs.ousl_lfs_backend.notification.service.NotificationService;
import com.ousl.lfs.ousl_lfs_backend.search.dto.SaveLostSearchRequest;
import com.ousl.lfs.ousl_lfs_backend.search.dto.SavedSearchResponse;
import com.ousl.lfs.ousl_lfs_backend.search.model.SavedSearch;
import com.ousl.lfs.ousl_lfs_backend.search.repo.SavedSearchRepository;
import com.ousl.lfs.ousl_lfs_backend.user.model.User;
import com.ousl.lfs.ousl_lfs_backend.user.repo.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SavedSearchService {

    private final SavedSearchRepository repo;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    private User currentUser(Authentication auth) {
        String email = auth.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalStateException("User not found"));
    }

    @Transactional
    public SavedSearchResponse saveSearch(Authentication auth, String type, SaveLostSearchRequest req) {
        User u = currentUser(auth);

        LocalDate fromDate = req.dateFrom();
        LocalDate toDate = req.dateTo();
        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            throw new IllegalArgumentException("dateFrom cannot be after dateTo");
        }

        Instant from = fromDate == null ? null : fromDate.atStartOfDay().toInstant(ZoneOffset.UTC);
        Instant to = toDate == null ? null : toDate.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC).minusSeconds(1);

        SavedSearch s = SavedSearch.builder()
                .user(u)
                .type(type)
                .name(req.name().trim())
                .category(trimOrNull(req.category()))
                .keyword(trimOrNull(req.keyword()))
                .location(trimOrNull(req.location()))
                .dateFrom(from)
                .dateTo(to)
                .build();

        return toDto(repo.save(s));
    }

    @Transactional(readOnly = true)
    public List<SavedSearchResponse> listSearches(Authentication auth, String type) {
        User u = currentUser(auth);
        return repo.findByUserIdAndTypeOrderByCreatedAtDesc(u.getId(), type)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public void delete(Authentication auth, Long id) {
        User u = currentUser(auth);
        SavedSearch s = repo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Saved search not found"));

        if (!s.getUser().getId().equals(u.getId())) {
            throw new SecurityException("Not allowed");
        }
        repo.delete(s);
    }

    @Transactional
    public void notifyMatchingFoundSearch(FoundItemReport found) {
        List<SavedSearch> searches = repo.findByType("FOUND_ITEMS");
        for (SavedSearch s : searches) {
            if (found.getUser() != null && s.getUser().getId().equals(found.getUser().getId())) {
                continue; // don't notify the finder about their own report
            }
            if (!matchesFoundItem(s, found)) continue;

            notificationService.notify(
                    s.getUser(),
                    "SAVED_SEARCH",
                    "New Found Item Matches \"" + s.getName() + "\"",
                    "A found item (" + found.getTrackingNumber() + ") in " + found.getCategory()
                            + " at " + found.getFoundLocation() + " matches your saved search.",
                    "/found-items/" + found.getId(),
                    true
            );
        }
    }

    private boolean matchesFoundItem(SavedSearch s, FoundItemReport f) {
        if (s.getCategory() != null && !s.getCategory().isBlank()) {
            String[] cats = s.getCategory().split(",");
            boolean catMatch = false;
            for (String c : cats) {
                if (c.trim().equalsIgnoreCase(f.getCategory().name())) {
                    catMatch = true;
                    break;
                }
            }
            if (!catMatch) return false;
        }
        if (s.getKeyword() != null && !s.getKeyword().isBlank()) {
            String kw = s.getKeyword().toLowerCase();
            String hay = (f.getDescription() + " " + f.getFoundLocation() + " " + f.getTrackingNumber()).toLowerCase();
            if (!hay.contains(kw)) return false;
        }
        if (s.getLocation() != null && !s.getLocation().isBlank()) {
            String loc = s.getLocation().toLowerCase();
            String hay = ((f.getFoundLocation() == null ? "" : f.getFoundLocation()) + " "
                    + (f.getHoldingLocationDetails() == null ? "" : f.getHoldingLocationDetails())).toLowerCase();
            if (!hay.contains(loc)) return false;
        }
        if (s.getDateFrom() != null && f.getFoundAt() != null && f.getFoundAt().isBefore(s.getDateFrom())) {
            return false;
        }
        if (s.getDateTo() != null && f.getFoundAt() != null && f.getFoundAt().isAfter(s.getDateTo())) {
            return false;
        }
        return true;
    }

    private String trimOrNull(String v) {
        return (v == null || v.isBlank()) ? null : v.trim();
    }

    private SavedSearchResponse toDto(SavedSearch s) {
        return new SavedSearchResponse(
                s.getId(),
                s.getType(),
                s.getName(),
                s.getCategory(),
                s.getKeyword(),
                s.getLocation(),
                s.getDateFrom() == null ? null : s.getDateFrom().atZone(ZoneOffset.UTC).toLocalDate(),
                s.getDateTo() == null ? null : s.getDateTo().atZone(ZoneOffset.UTC).toLocalDate(),
                s.getCreatedAt()
        );
    }
}
