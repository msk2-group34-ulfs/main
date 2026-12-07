"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, AlertCircle } from "lucide-react";
import {
  ITEM_CATEGORIES,
  ITEM_STATUS_LABELS,
  OUSL_LOCATIONS,
} from "@/constants/items";
import { adminService } from "@/services/adminService";
import type { ApiError } from "@/types/api";
import type { ItemRecord, ItemStatus } from "@/types/item";

export default function AdminInventoryPage() {
  const [inventory, setInventory] = useState<ItemRecord[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [locationFilter, setLocationFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filterKey = `${statusFilter}|${locationFilter}|${categoryFilter}`;
  const loading = loadedKey !== filterKey;

  useEffect(() => {
    let active = true;
    adminService
      .getAllInventory({
        status: (statusFilter as ItemStatus) || undefined,
        location: locationFilter || undefined,
        category: categoryFilter || undefined,
      })
      .then((res) => {
        if (active) {
          setInventory(res.data || []);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError((err as ApiError).message);
      })
      .finally(() => {
        if (active) setLoadedKey(filterKey);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, locationFilter, categoryFilter, filterKey]);

  const handleStatusChange = async (id: string, nextStatus: ItemStatus) => {
    if (nextStatus === "DISPOSED") {
      const confirmed = window.confirm(
        "Confirm disposal? Ensure the mandatory retention policy period has elapsed."
      );
      if (!confirmed) return;
    }

    setError(null);
    try {
      const res = await adminService.updateItemStatus(id, nextStatus);
      setInventory((prev) =>
        prev.map((item) => (item.id === id ? res.data : item))
      );
      setNotice(`Item ${res.data.trackingNumber} updated to ${res.data.status}.`);
      setTimeout(() => setNotice(null), 2500);
    } catch (err) {
      setError((err as ApiError).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Unified Inventory Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage all active lost and found items, update custody statuses, and enforce retention-policy disposal.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {notice}
        </div>
      )}

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="">All Statuses</option>
          {Object.keys(ITEM_STATUS_LABELS).map((st) => (
            <option key={st} value={st}>
              {ITEM_STATUS_LABELS[st].label}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="">All Categories</option>
          {ITEM_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="">All Locations</option>
          {OUSL_LOCATIONS.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      {/* Inventory Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3.5">Tracking ID</th>
              <th className="px-4 py-3.5">Type</th>
              <th className="px-4 py-3.5">Item &amp; Location</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Lifecycle Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-500">
                  Loading inventory...
                </td>
              </tr>
            ) : inventory.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-500">
                  No inventory records match the selected filters.
                </td>
              </tr>
            ) : (
              inventory.map((item) => {
                const badge = ITEM_STATUS_LABELS[item.status] || {
                  label: item.status,
                  badgeClass: "bg-slate-100 text-slate-700",
                };

                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono font-semibold text-slate-700">
                      {item.trackingNumber}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#0b3b6e]">
                      {item.type}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {item.category} — {item.description}
                      </p>
                      <p className="mt-0.5 text-slate-500">{item.location}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${badge.badgeClass}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          handleStatusChange(
                            item.id,
                            e.target.value as ItemStatus
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="POTENTIAL_MATCH">Potential Match</option>
                        <option value="CLAIM_PENDING">Claim Pending</option>
                        <option value="CLAIMED">Claimed</option>
                        <option value="ARCHIVED">Archived</option>
                        <option value="DISPOSED">Mark for Disposal</option>
                      </select>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
        Items can only be marked for disposal after OUSL retention policy thresholds are met.
      </p>
    </div>
  );
}
