package com.ousl.lfs.ousl_lfs_backend.lost.repo;

import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostItemReport;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostReportStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface LostItemReportRepository
        extends JpaRepository<LostItemReport, Long>, JpaSpecificationExecutor<LostItemReport> {

    boolean existsByTrackingNumber(String trackingNumber);

    @EntityGraph(attributePaths = {"user", "photos"})
    Optional<LostItemReport> findWithUserById(Long id);

    @EntityGraph(attributePaths = {"photos"})
    Page<LostItemReport> findByUser_EmailOrderByCreatedAtDesc(String email, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"photos"})
    Page<LostItemReport> findAll(Specification<LostItemReport> spec, Pageable pageable);

    @EntityGraph(attributePaths = {"user"})
    List<LostItemReport> findByCategoryAndStatusIn(ItemCategory category, Collection<LostReportStatus> statuses);

    List<LostItemReport> findByCategory(ItemCategory category);

    long countByStatus(LostReportStatus status);

    long countByCategory(ItemCategory category);
}
