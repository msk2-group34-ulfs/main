"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FilePlus2,
  PackageCheck,
  Sparkles,
  Clock,
  Edit3,
  Trash2,
  MapPin,
  AlertCircle,
} from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { ITEM_STATUS_LABELS } from "@/constants/items";
import { itemService } from "@/services/itemService";
import type { ApiError } from "@/types/api";
import type { ItemRecord } from "@/types/item";

export default function DashboardPage() {
  const [items, setItems] = useState<ItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [typeTab, setTypeTab] = useState<"ALL" | "LOST" | "FOUND">("ALL");

  useEffect(() => {
    let active = true;
    Promise.all([
      itemService.getMyLostItems(),
      itemService.getMyFoundItems().catch(() => ({ data: [] as ItemRecord[] })),
    ])
      .then(([lostRes, foundRes]) => {
        if (!active) return;
        const merged = [...(lostRes.data || []), ...(foundRes.data || [])].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setItems(merged);
      })
      .catch((err) => {
        if (active) setError((err as ApiError).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredItems = items.filter((item) => {
    if (typeTab !== "ALL" && item.type !== typeTab) return false;
    if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
    return true;
  });

  const handleCancelReport = async (id: string) => {
    if (!window.confirm("Archive this lost item report?")) return;
    setError(null);
    try {
      await itemService.cancelLostItem(id);
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: "ARCHIVED" } : item
        )
      );
    } catch (err) {
      setError((err as ApiError).message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            My Lost &amp; Found Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track your reported lost and found items, review potential matches, and manage active reports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href={ROUTES.reportLost}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b3b6e] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#082b52]"
          >
            <FilePlus2 className="h-4 w-4" />
            Report Lost Item
          </Link>
          <Link
            href={ROUTES.reportFound}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <PackageCheck className="h-4 w-4 text-[#0b3b6e]" />
            Report Found Item
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Type + Status Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          {(["ALL", "LOST", "FOUND"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeTab(t)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                typeTab === t
                  ? "bg-[#0b3b6e] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t === "ALL"
                ? "All My Items"
                : t === "LOST"
                ? "My Lost Reports"
                : "My Found Reports"}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {["ALL", "ACTIVE", "POTENTIAL_MATCH", "CLAIM_PENDING", "CLAIMED", "ARCHIVED"].map(
            (status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === status
                    ? "bg-[#0b3b6e] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {status === "ALL"
                  ? "All Statuses"
                  : ITEM_STATUS_LABELS[status]?.label || status}
              </button>
            )
          )}
        </div>
      </div>

      {/* Reports List */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading your reports...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No reports match this view
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Report a lost item or log a found item to begin tracking.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredItems.map((item) => {
            const badge = ITEM_STATUS_LABELS[item.status] || {
              label: item.status,
              badgeClass: "bg-slate-100 text-slate-700",
            };

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                        item.type === "FOUND"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {item.type}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {item.trackingNumber}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.badgeClass}`}
                    >
                      {badge.label}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                      {item.category}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-slate-900">
                    {item.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {item.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      Reported: {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {item.type === "LOST" &&
                    (item.status === "POTENTIAL_MATCH" ||
                      (item.matchCount ?? 0) > 0) && (
                      <Link
                        href={ROUTES.matches}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-600"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        View Matches
                      </Link>
                    )}

                  {item.type === "LOST" && item.editable !== false && (
                    <Link
                      href={`/items/lost/${item.id}/edit`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Details
                    </Link>
                  )}

                  {item.type === "FOUND" && (
                    <Link
                      href={`/items/found/${item.id}/custody`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Manage Custody
                    </Link>
                  )}

                  {item.type === "LOST" &&
                    item.status !== "ARCHIVED" &&
                    item.status !== "CLAIMED" && (
                      <button
                        type="button"
                        onClick={() => handleCancelReport(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Cancel
                      </button>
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
