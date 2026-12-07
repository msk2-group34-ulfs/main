package com.ousl.lfs.ousl_lfs_backend.lost.repo;

import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostItemReport;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostReportStatus;
import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Collection;

public class LostItemSpecs {

    public static Specification<LostItemReport> statusIs(LostReportStatus status) {
        if (status == null) {
            return (root, query, cb) -> cb.conjunction();
        }
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }

    public static Specification<LostItemReport> statusIn(Collection<LostReportStatus> statuses) {
        if (statuses == null || statuses.isEmpty()) {
            return (root, query, cb) -> cb.conjunction();
        }
        return (root, query, cb) -> root.get("status").in(statuses);
    }

    public static Specification<LostItemReport> keywordLike(String q) {
        if (q == null || q.isBlank()) {
            return (root, query, cb) -> cb.conjunction();
        }
        String qq = "%" + q.trim().toLowerCase() + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.get("trackingNumber")), qq),
                cb.like(cb.lower(root.get("description")), qq),
                cb.like(cb.lower(root.get("lostLocation")), qq)
        );
    }

    public static Specification<LostItemReport> locationLike(String location) {
        if (location == null || location.isBlank()) {
            return (root, query, cb) -> cb.conjunction();
        }
        String loc = "%" + location.trim().toLowerCase() + "%";
        return (root, query, cb) -> cb.like(cb.lower(root.get("lostLocation")), loc);
    }

    public static Specification<LostItemReport> categoryIs(ItemCategory category) {
        if (category == null) {
            return (root, query, cb) -> cb.conjunction();
        }
        return (root, query, cb) -> cb.equal(root.get("category"), category);
    }

    public static Specification<LostItemReport> categoriesIn(Collection<ItemCategory> categories) {
        if (categories == null || categories.isEmpty()) {
            return (root, query, cb) -> cb.conjunction();
        }
        return (root, query, cb) -> root.get("category").in(categories);
    }

    public static Specification<LostItemReport> lostAtFrom(LocalDate from) {
        if (from == null) {
            return (root, query, cb) -> cb.conjunction();
        }
        Instant start = from.atStartOfDay().toInstant(ZoneOffset.UTC);
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("lostDate"), start);
    }

    public static Specification<LostItemReport> lostAtTo(LocalDate to) {
        if (to == null) {
            return (root, query, cb) -> cb.conjunction();
        }
        Instant end = to.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC).minusNanos(1);
        return (root, query, cb) -> cb.lessThanOrEqualTo(root.get("lostDate"), end);
    }
}
