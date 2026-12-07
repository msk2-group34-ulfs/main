package com.ousl.lfs.ousl_lfs_backend.lost.model;

import java.util.Locale;

public enum ItemCategory {
    ELECTRONICS("Electronics & Gadgets"),
    DOCUMENTS("Student / Staff ID Cards"),
    BOOKS("Books & Stationery"),
    WALLETS("Wallets, Purses & Cash"),
    KEYS("Keys & Access Cards"),
    BAGS("Bags & Backpacks"),
    CLOTHING("Clothing & Umbrellas"),
    JEWELRY("Jewelry & Watches"),
    LAB_EQUIPMENT("Lab & Engineering Equipment"),
    ACCESSORIES("Accessories"),
    OTHER("Other");

    private final String label;

    ItemCategory(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    public static ItemCategory from(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Category is required");
        }
        String trimmed = raw.trim();
        for (ItemCategory c : values()) {
            if (c.name().equalsIgnoreCase(trimmed) || c.label.equalsIgnoreCase(trimmed)) {
                return c;
            }
        }
        String upper = trimmed.toUpperCase(Locale.ROOT);
        if (upper.contains("ELECTRONIC")) return ELECTRONICS;
        if (upper.contains("ID CARD") || upper.contains("DOCUMENT")) return DOCUMENTS;
        if (upper.contains("BOOK") || upper.contains("STATIONERY")) return BOOKS;
        if (upper.contains("WALLET") || upper.contains("PURSE") || upper.contains("CASH")) return WALLETS;
        if (upper.contains("KEY") || upper.contains("ACCESS CARD")) return KEYS;
        if (upper.contains("BAG") || upper.contains("BACKPACK")) return BAGS;
        if (upper.contains("CLOTH") || upper.contains("UMBRELLA")) return CLOTHING;
        if (upper.contains("JEWEL") || upper.contains("WATCH")) return JEWELRY;
        if (upper.contains("LAB") || upper.contains("ENGINEERING")) return LAB_EQUIPMENT;
        if (upper.contains("ACCESSOR")) return ACCESSORIES;
        return OTHER;
    }
}
