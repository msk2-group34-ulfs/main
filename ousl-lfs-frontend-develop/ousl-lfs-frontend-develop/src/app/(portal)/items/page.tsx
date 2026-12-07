"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  MapPin,
  Clock,
  Bookmark,
  RotateCcw,
  LayoutGrid,
  List,
  PackageSearch,
  CheckCircle2,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  ImageOff,
  X,
} from "lucide-react";
import {
  ITEM_CATEGORIES,
  ITEM_STATUS_LABELS,
  OUSL_LOCATIONS,
} from "@/constants/items";
import { apiClient } from "@/services/apiClient";
import { itemService } from "@/services/itemService";
import type { ItemRecord } from "@/types/item";

function formatReportedDate(isoString: string) {
  const date = new Date(isoString);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function BrowseItemsContent() {
  const searchParams = useSearchParams();
  const initialUrlQuery = searchParams.get("q") || "";

  const [items, setItems] = useState<ItemRecord[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [query, setQuery] = useState(initialUrlQuery);
  const [typeFilter, setTypeFilter] = useState<"ALL" | "FOUND" | "LOST">("ALL");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [location, setLocation] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<"relevance" | "date" | "location">("date");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const searchKey = JSON.stringify({
    query,
    selectedCategories,
    location,
    dateFrom,
    dateTo,
    sortBy,
  });
  const loading = loadedKey !== searchKey;

  // Restore saved filter preferences on mount (unless overridden by ?q= from HomePage)
  useEffect(() => {
    let active = true;
    const restoreSavedFilters = async () => {
      await Promise.resolve();
      if (!active) return;
      const raw = window.localStorage.getItem("ousl_saved_search");
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (!initialUrlQuery && parsed.query) setQuery(parsed.query);
          if (parsed.typeFilter) setTypeFilter(parsed.typeFilter);
          if (parsed.selectedCategories) {
            setSelectedCategories(parsed.selectedCategories);
            if (parsed.selectedCategories.length > 0) setShowAdvanced(true);
          }
          if (parsed.location) setLocation(parsed.location);
          if (parsed.sortBy) setSortBy(parsed.sortBy);
        } catch {
          // Ignore malformed local preference
        }
      }
    };
    void restoreSavedFilters();
    return () => {
      active = false;
    };
  }, [initialUrlQuery]);

  // Fetch filtered results from backend (FR10)
  useEffect(() => {
    let active = true;
    itemService
      .searchItems({
        query: query || undefined,
        categories: selectedCategories.length ? selectedCategories : undefined,
        location: location || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        sortBy,
      })
      .then((res) => {
        if (active) setItems(res.data || []);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoadedKey(searchKey);
      });
    return () => {
      active = false;
    };
  }, [query, selectedCategories, location, dateFrom, dateTo, sortBy, searchKey]);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  // Save current search profile locally + to backend when authenticated (FR10, FR12)
  const handleSavePreferences = async () => {
    window.localStorage.setItem(
      "ousl_saved_search",
      JSON.stringify({ query, typeFilter, selectedCategories, location, sortBy })
    );
    if (window.localStorage.getItem("auth_token")) {
      try {
        await apiClient.post("/saved-searches/found-items", {
          name: query.trim()
            ? `Alert: ${query.trim().slice(0, 40)}`
            : `Campus Filter (${new Date().toLocaleDateString()})`,
          category: selectedCategories.length
            ? selectedCategories.join(",")
            : null,
          keyword: query.trim() || null,
          location: location || null,
          dateFrom: dateFrom || null,
          dateTo: dateTo || null,
        });
      } catch {
        // Local storage preference is still saved
      }
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleResetFilters = () => {
    setQuery("");
    setTypeFilter("ALL");
    setSelectedCategories([]);
    setLocation("");
    setDateFrom("");
    setDateTo("");
    setSortBy("date");
    window.localStorage.removeItem("ousl_saved_search");
  };

  const activeFilterCount =
    (query ? 1 : 0) +
    (typeFilter !== "ALL" ? 1 : 0) +
    selectedCategories.length +
    (location ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0);

  const visibleItems = items
    .filter((item) => {
      if (typeFilter !== "ALL" && item.type !== typeFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "location") return a.location.localeCompare(b.location);
      return (
        new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime()
      );
    });

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0b3b6e]">
            OUSL Central Registry
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Browse Lost &amp; Found Registry
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Verify reported items across Nawala Main Campus and Regional Study Centers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSavePreferences}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {savedNotice ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700">Search Saved</span>
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5 text-[#0b3b6e]" />
                <span>Save Filter</span>
              </>
            )}
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
              Reset ({activeFilterCount})
            </button>
          )}
        </div>
      </div>

      {/* Primary Search & Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            {(
              [
                { id: "ALL", label: "All Records" },
                { id: "FOUND", label: "Found Items" },
                { id: "LOST", label: "Lost Reports" },
              ] as const
            ).map((tab) => {
              const active = typeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#0b3b6e] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-500">
              Showing{" "}
              <strong className="text-slate-900">{visibleItems.length}</strong>{" "}
              {visibleItems.length === 1 ? "item" : "items"}
            </span>

            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                title="Grid View"
                className={`rounded-md p-1.5 transition ${
                  viewMode === "grid"
                    ? "bg-slate-100 text-[#0b3b6e]"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                title="List View"
                className={`rounded-md p-1.5 transition ${
                  viewMode === "list"
                    ? "bg-slate-100 text-[#0b3b6e]"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by item name, description, or tracking ID..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search query"
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-4">
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
            >
              <option value="">All Campus &amp; Center Locations</option>
              {OUSL_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "relevance" | "date" | "location")
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
            >
              <option value="date">Newest First</option>
              <option value="relevance">Most Relevant</option>
              <option value="location">By Location</option>
            </select>

            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                showAdvanced || selectedCategories.length > 0 || dateFrom || dateTo
                  ? "border-[#0b3b6e] bg-[#0b3b6e]/5 text-[#0b3b6e]"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Filters</span>
              {showAdvanced ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {showAdvanced && (
          <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  Filter by Category
                </span>
                {selectedCategories.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategories([])}
                    className="text-xs font-medium text-[#0b3b6e] hover:underline"
                  >
                    Clear categories ({selectedCategories.length})
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ITEM_CATEGORIES.map((cat) => {
                  const active = selectedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                        active
                          ? "border-[#0b3b6e] bg-[#0b3b6e] text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-slate-700">
                Incident Date Range:
              </span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#0b3b6e] focus:outline-none"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#0b3b6e] focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <PackageSearch className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            No matching items found
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Try broadening your search terms, selecting a different campus location, or clearing active filters.
          </p>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0b3b6e] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#082b52]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All Filters
            </button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => {
            const statusBadge = ITEM_STATUS_LABELS[item.status] || {
              label: item.status,
              badgeClass: "bg-slate-100 text-slate-700",
            };
            const isFound = item.type === "FOUND";

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-sm"
              >
                <div>
                  <div className="relative h-36 w-full border-b border-slate-100 bg-slate-50">
                    {item.photoUrls && item.photoUrls.length > 0 ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.photoUrls[0]}
                        alt={item.category}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-1 text-slate-400">
                        <ImageOff className="h-5 w-5 text-slate-300" />
                        <span className="text-[11px] font-medium">
                          No photo attached
                        </span>
                      </div>
                    )}

                    <div className="absolute inset-x-3 top-3 flex items-center justify-between">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${
                          isFound
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                        }`}
                      >
                        {isFound ? "Found" : "Lost"}
                      </span>

                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${statusBadge.badgeClass}`}
                      >
                        {statusBadge.label}
                      </span>
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#0b3b6e]">
                        {item.category}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {item.trackingNumber}
                      </span>
                    </div>

                    <h2 className="mt-1.5 line-clamp-2 text-sm font-semibold leading-snug text-slate-900">
                      {item.description}
                    </h2>

                    <dl className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                      <div className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <dd className="line-clamp-1">{item.location}</dd>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <dd>Reported on {formatReportedDate(item.occurredAt)}</dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3">
                  <Link
                    href={`/items/${item.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <span>Details</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                  {isFound &&
                    (item.status === "ACTIVE" ||
                      item.status === "CLAIM_PENDING") && (
                      <Link
                        href={`/claims/new?itemId=${item.id}`}
                        className="flex-1 rounded-lg bg-[#0b3b6e] px-3 py-2 text-center text-xs font-semibold text-white transition hover:bg-[#082b52]"
                      >
                        Claim Item
                      </Link>
                    )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {visibleItems.map((item) => {
            const isFound = item.type === "FOUND";
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 p-4 transition hover:bg-slate-50/80 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                        isFound
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {isFound ? "Found" : "Lost"}
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      {item.trackingNumber}
                    </span>
                    <span className="text-xs font-medium text-[#0b3b6e]">
                      • {item.category}
                    </span>
                  </div>

                  <p className="truncate text-sm font-semibold text-slate-900">
                    {item.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {item.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {formatReportedDate(item.occurredAt)}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/items/${item.id}`}
                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    View Details
                  </Link>
                  {isFound &&
                    (item.status === "ACTIVE" ||
                      item.status === "CLAIM_PENDING") && (
                      <Link
                        href={`/claims/new?itemId=${item.id}`}
                        className="rounded-lg bg-[#0b3b6e] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#082b52]"
                      >
                        Claim Item
                      </Link>
                    )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function BrowseItemsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500">
          Loading registry...
        </div>
      }
    >
      <BrowseItemsContent />
    </Suspense>
  );
}
