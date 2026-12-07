package com.ousl.lfs.ousl_lfs_backend.found.repo;

import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemReport;
import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemStatus;
import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;
import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Collection;

public class FoundItemSpecs {

    public static Specification<FoundItemReport> statusIn(Collection<FoundItemStatus> statuses) {
        if (statuses == null || statuses.isEmpty()) {
            return (root, query, cb) -> cb.conjunction();
        }
        return (root, query, cb) -> root.get("status").in(statuses);
    }

    public static Specification<FoundItemReport> statusIs(FoundItemStatus status) {
        if (status == null) {
            return (root, query, cb) -> cb.conjunction();
        }
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }

    public static Specification<FoundItemReport> categoriesIn(Collection<ItemCategory> categories) {
        if (categories == null || categories.isEmpty()) {
            return (root, query, cb) -> cb.conjunction();
        }
        return (root, query, cb) -> root.get("category").in(categories);
    }

    public static Specification<FoundItemReport> keywordLike(String q) {
        if (q == null || q.isBlank()) {
            return (root, query, cb) -> cb.conjunction();
        }
        String pattern = "%" + q.trim().toLowerCase() + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.get("trackingNumber")), pattern),
                cb.like(cb.lower(root.get("description")), pattern),
                cb.like(cb.lower(root.get("foundLocation")), pattern)
        );
    }

    public static Specification<FoundItemReport> locationLike(String location) {
        if (location == null || location.isBlank()) {
            return (root, query, cb) -> cb.conjunction();
        }
        String pattern = "%" + location.trim().toLowerCase() + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.get("foundLocation")), pattern),
                cb.like(cb.lower(root.get("holdingLocationDetails")), pattern)
        );
    }

    public static Specification<FoundItemReport> foundAtFrom(LocalDate from) {
        if (from == null) {
            return (root, query, cb) -> cb.conjunction();
        }
        Instant start = from.atStartOfDay().toInstant(ZoneOffset.UTC);
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("foundAt"), start);
    }

    public static Specification<FoundItemReport> foundAtTo(LocalDate to) {
        if (to == null) {
            return (root, query, cb) -> cb.conjunction();
        }
        Instant end = to.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC).minusNanos(1);
        return (root, query, cb) -> cb.lessThanOrEqualTo(root.get("foundAt"), end);
    }
}
