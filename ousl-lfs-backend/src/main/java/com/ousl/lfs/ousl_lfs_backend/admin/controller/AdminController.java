package com.ousl.lfs.ousl_lfs_backend.admin.controller;

import com.ousl.lfs.ousl_lfs_backend.admin.service.AdminService;
import com.ousl.lfs.ousl_lfs_backend.claim.dto.ClaimResponse;
import com.ousl.lfs.ousl_lfs_backend.claim.model.ClaimStatus;
import com.ousl.lfs.ousl_lfs_backend.common.dto.PageResponse;
import com.ousl.lfs.ousl_lfs_backend.found.dto.FoundItemDetailResponse;
import com.ousl.lfs.ousl_lfs_backend.found.dto.FoundItemSummaryResponse;
import com.ousl.lfs.ousl_lfs_backend.found.model.FoundItemStatus;
import com.ousl.lfs.ousl_lfs_backend.lost.dto.LostItemListItemResponse;
import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;
import com.ousl.lfs.ousl_lfs_backend.lost.model.LostReportStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    public record ClaimDecisionRequest(String decision, String note, String adminNote, String pickupLocation) {}
    public record UpdateFoundRequest(FoundItemStatus status, String adminNote) {}
    public record UpdateInventoryStatusRequest(String status, String adminNote) {}
    public record UpdateLostStatusRequest(LostReportStatus status) {}
    public record UpdateRoleRequest(String role) {}
    public record AnnouncementRequest(
            String audience,
            String targetGroup,
            String title,
            String subject,
            String message,
            Boolean sendEmail,
            List<String> channels
    ) {}

    @GetMapping("/stats")
    public ResponseEntity<AdminService.AdminStatsResponse> stats() {
        return ResponseEntity.ok(adminService.getStats());
    }

    @GetMapping("/inventory")
    public ResponseEntity<List<AdminService.AdminInventoryItemResponse>> unifiedInventory(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q
    ) {
        return ResponseEntity.ok(adminService.getUnifiedInventory(status, location, category, q));
    }

    @PatchMapping("/inventory/{id}/status")
    public ResponseEntity<AdminService.AdminInventoryItemResponse> updateUnifiedInventoryStatus(
            @PathVariable String id,
            @RequestBody UpdateInventoryStatusRequest req,
            Authentication auth
    ) {
        return ResponseEntity.ok(adminService.updateUnifiedInventoryStatus(
                id,
                req == null ? null : req.status(),
                req == null ? null : req.adminNote(),
                auth.getName()
        ));
    }

    @GetMapping("/claims")
    public ResponseEntity<PageResponse<ClaimResponse>> claims(
            @RequestParam(required = false) ClaimStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminService.listClaims(status, page, size));
    }

    @PatchMapping({"/claims/{id}/decision", "/claims/{id}/review"})
    public ResponseEntity<ClaimResponse> decideClaim(
            @PathVariable Long id,
            @RequestBody ClaimDecisionRequest req
    ) {
        String note = req.note() != null ? req.note() : req.adminNote();
        return ResponseEntity.ok(adminService.decideClaim(id, req.decision(), note, req.pickupLocation()));
    }

    @PatchMapping("/claims/{id}/collected")
    public ResponseEntity<ClaimResponse> markCollected(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.markCollected(id));
    }

    @GetMapping("/found-items")
    public ResponseEntity<PageResponse<FoundItemSummaryResponse>> foundItems(
            @RequestParam(required = false) FoundItemStatus status,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        ItemCategory cat = (category == null || category.isBlank()) ? null : ItemCategory.from(category);
        return ResponseEntity.ok(adminService.listFoundItems(status, cat, q, page, size));
    }

    @PatchMapping("/found-items/{id}")
    public ResponseEntity<FoundItemDetailResponse> updateFoundItem(
            @PathVariable Long id,
            @RequestBody UpdateFoundRequest req,
            Authentication auth
    ) {
        return ResponseEntity.ok(adminService.updateFoundItem(id, req.status(), req.adminNote(), auth.getName()));
    }

    @GetMapping("/lost-items")
    public ResponseEntity<PageResponse<LostItemListItemResponse>> lostItems(
            @RequestParam(required = false) LostReportStatus status,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        ItemCategory cat = (category == null || category.isBlank()) ? null : ItemCategory.from(category);
        return ResponseEntity.ok(adminService.listLostItems(status, cat, q, page, size));
    }

    @PatchMapping("/lost-items/{id}/status")
    public ResponseEntity<Map<String, String>> updateLostStatus(
            @PathVariable Long id,
            @RequestBody UpdateLostStatusRequest req
    ) {
        adminService.updateLostItemStatus(id, req == null ? null : req.status());
        return ResponseEntity.ok(Map.of("message", "Lost item status updated."));
    }

    @GetMapping("/users")
    public ResponseEntity<PageResponse<AdminService.AdminUserResponse>> users(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminService.listUsers(q, page, size));
    }

    @PatchMapping("/users/{id}/role")
    public ResponseEntity<Map<String, String>> updateRole(
            @PathVariable Long id,
            @RequestBody UpdateRoleRequest req
    ) {
        adminService.updateUserRole(id, req == null ? null : req.role());
        return ResponseEntity.ok(Map.of("message", "User role updated."));
    }

    @PostMapping({"/announcements", "/communications"})
    public ResponseEntity<Map<String, Object>> sendAnnouncement(@RequestBody AnnouncementRequest req) {
        String audience = req.audience() != null ? req.audience() : req.targetGroup();
        String title = req.title() != null ? req.title() : req.subject();
        boolean sendEmail = Boolean.TRUE.equals(req.sendEmail())
                || (req.channels() != null && req.channels().stream().anyMatch("EMAIL"::equalsIgnoreCase));
        int recipients = adminService.sendAnnouncement(audience, title, req.message(), sendEmail);
        return ResponseEntity.ok(Map.of(
                "message", "Announcement sent successfully.",
                "recipients", recipients,
                "queuedCount", recipients
        ));
    }

    @GetMapping("/reports/inventory")
    public ResponseEntity<byte[]> exportInventoryCsv(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        String csv = adminService.generateInventoryCsv(from, to);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"ulfs-inventory-report.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }

    @GetMapping("/reports/export")
    public ResponseEntity<byte[]> exportReport(
            @RequestParam(defaultValue = "MONTHLY") String period,
            @RequestParam(defaultValue = "CSV") String format,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo
    ) {
        if ("PDF".equalsIgnoreCase(format)) {
            byte[] pdf = adminService.generateInventoryPdf(period, dateFrom, dateTo);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"ousl-lfs-" + period.toLowerCase() + "-report.pdf\"")
                    .contentType(MediaType.APPLICATION_PDF)
                    .body(pdf);
        }
        String csv = adminService.generateInventoryCsv(dateFrom, dateTo);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"ousl-lfs-" + period.toLowerCase() + "-report.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }
}
