package com.ousl.lfs.ousl_lfs_backend.lost.controller;

import com.ousl.lfs.ousl_lfs_backend.common.dto.PageResponse;
import com.ousl.lfs.ousl_lfs_backend.lost.dto.LostItemListItemResponse;
import com.ousl.lfs.ousl_lfs_backend.lost.model.ItemCategory;
import com.ousl.lfs.ousl_lfs_backend.lost.service.LostItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/lost-items")
@RequiredArgsConstructor
public class LostItemSearchController {

    private final LostItemService lostItemService;

    @GetMapping("/search")
    public ResponseEntity<PageResponse<LostItemListItemResponse>> search(
            @RequestParam(value = "category", required = false) List<String> rawCategories,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "lostAt,desc") String sort
    ) {
        List<ItemCategory> categories = rawCategories == null ? null
                : rawCategories.stream().filter(s -> s != null && !s.isBlank()).map(ItemCategory::from).toList();
        Sort s = parseSort(sort);
        PageRequest pageable = PageRequest.of(page, Math.min(Math.max(size, 1), 100), s);

        return ResponseEntity.ok(
                lostItemService.searchLostItems(categories, q, location, from, to, pageable)
        );
    }

    private Sort parseSort(String sort) {
        try {
            if ("relevance".equalsIgnoreCase(sort)) {
                return Sort.by(Sort.Direction.DESC, "createdAt");
            }
            String[] parts = sort.split(",");
            String field = parts[0].trim();
            if ("lostAt".equals(field) || "date".equals(field)) {
                field = "lostDate";
            } else if ("location".equals(field)) {
                field = "lostLocation";
            }
            if (!List.of("lostDate", "createdAt", "lostLocation", "category").contains(field)) {
                field = "lostDate";
            }
            String dir = (parts.length > 1) ? parts[1].trim() : "desc";
            return Sort.by("asc".equalsIgnoreCase(dir) ? Sort.Direction.ASC : Sort.Direction.DESC, field);
        } catch (Exception e) {
            return Sort.by(Sort.Direction.DESC, "lostDate");
        }
    }
}
