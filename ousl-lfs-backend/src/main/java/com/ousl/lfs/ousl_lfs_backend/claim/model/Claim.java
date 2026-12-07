package com.ousl.lfs.ousl_lfs_backend.claim.model;

import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemReport;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostItemReport;
import com.ousl.lfs.ousl_lfs_backend.user.model.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "item_claims", indexes = {
        @Index(name = "idx_claim_found", columnList = "found_item_id"),
        @Index(name = "idx_claim_claimant", columnList = "claimant_id"),
        @Index(name = "idx_claim_status", columnList = "status")
})
@Getter
@Setter
public class Claim {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "found_item_id", nullable = false)
    private FoundItemReport foundItem;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lost_report_id")
    private LostItemReport lostReport;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "claimant_id", nullable = false)
    private User claimant;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ClaimStatus status = ClaimStatus.PENDING;

    @Column(nullable = false, length = 2000)
    private String ownershipDescription;

    @Column(length = 2000)
    private String proofDetails;

    @Column(length = 40)
    private String contactPhone;

    @Column(length = 200)
    private String alternativeContact;

    @Column(length = 2000)
    private String additionalInfo;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "claim_proof_urls", joinColumns = @JoinColumn(name = "claim_id"))
    @Column(name = "url", length = 500)
    private List<String> proofUrls = new ArrayList<>();

    @Column(length = 1000)
    private String adminNote;

    @Column(length = 255)
    private String pickupLocation;

    private LocalDateTime pickupTime;

    private LocalDateTime pickupSlotEnd;

    @Column(nullable = false)
    private boolean highValue = false;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    private Instant reviewedAt;
}
