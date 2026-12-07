package com.ousl.lfs.ousl_lfs_backend.found.repo;

import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemReport;
import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemStatus;
import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface FoundItemReportRepository
        extends JpaRepository<FoundItemReport, Long>, JpaSpecificationExecutor<FoundItemReport> {

    boolean existsByTrackingNumber(String trackingNumber);

    @EntityGraph(attributePaths = {"user", "photos"})
    Optional<FoundItemReport> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"photos"})
    Page<FoundItemReport> findByUser_EmailOrderByCreatedAtDesc(String email, Pageable pageable);

    @EntityGraph(attributePaths = {"photos"})
    Page<FoundItemReport> findByStatusInOrderByCreatedAtDesc(Collection<FoundItemStatus> statuses, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"photos"})
    Page<FoundItemReport> findAll(Specification<FoundItemReport> spec, Pageable pageable);

    List<FoundItemReport> findByCategoryAndStatusIn(ItemCategory category, Collection<FoundItemStatus> statuses);

    List<FoundItemReport> findByCategory(ItemCategory category);

    long countByStatus(FoundItemStatus status);

    long countByCategory(ItemCategory category);

    @EntityGraph(attributePaths = {"user"})
    List<FoundItemReport> findByCreatedAtBetweenOrderByCreatedAtDesc(Instant from, Instant to);
}
