"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, CheckCircle2, MapPin, AlertCircle } from "lucide-react";
import { OUSL_LOCATIONS } from "@/constants/items";
import { ROUTES } from "@/constants/routes";
import { claimService } from "@/services/claimService";
import type { ApiError } from "@/types/api";
import type { ClaimRecord } from "@/types/claim";

const STATUS_BADGES: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-800",
  INFO_REQUESTED: "bg-purple-50 text-purple-800",
  APPROVED: "bg-emerald-50 text-emerald-700",
  COLLECTED: "bg-blue-50 text-[#0b3b6e]",
  DENIED: "bg-red-50 text-red-700",
};

export default function MyClaimsPage() {
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [schedulingId, setSchedulingId] = useState<string | null>(null);
  const [pickupLocation, setPickupLocation] = useState<string>(
    OUSL_LOCATIONS[0]
  );
  const [slotStart, setSlotStart] = useState("");
  const [slotEnd, setSlotEnd] = useState("");
  const [extraInfo, setExtraInfo] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    claimService
      .getMyClaims()
      .then((res) => {
        if (active) setClaims(res.data || []);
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

  const handleSchedulePickup = async (e: React.FormEvent, claimId: string) => {
    e.preventDefault();
    setNotice(null);
    setError(null);

    try {
      const res = await claimService.schedulePickup({
        claimId,
        pickupLocation,
        slotStart,
        slotEnd,
      });
      setClaims((prev) =>
        prev.map((c) => (c.id === claimId ? res.data : c))
      );
      setSchedulingId(null);
      setNotice(
        `Pickup appointment scheduled for ${claimId}. Please bring your university ID card.`
      );
    } catch (err) {
      setError((err as ApiError).message);
    }
  };

  const handleSubmitExtraInfo = async (claimId: string) => {
    const text = (extraInfo[claimId] || "").trim();
    if (!text) return;
    setError(null);
    setNotice(null);
    try {
      const res = await claimService.submitAdditionalInfo(claimId, text);
      setClaims((prev) =>
        prev.map((c) => (c.id === claimId ? res.data : c))
      );
      setExtraInfo((p) => ({ ...p, [claimId]: "" }));
      setNotice(`Additional verification submitted for ${claimId}.`);
    } catch (err) {
      setError((err as ApiError).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          My Claims &amp; Pickup Schedule
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Track claim verification status and book campus handover slots for approved items.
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

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading your claims...
        </div>
      ) : claims.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No ownership claims submitted yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Browse the found items registry to locate and claim lost belongings.
          </p>
          <Link
            href={ROUTES.items}
            className="mt-4 inline-block rounded-lg bg-[#0b3b6e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082b52]"
          >
            Browse Found Registry
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {claims.map((claim) => (
            <div
              key={claim.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    {claim.id}
                    {claim.foundTrackingNumber
                      ? ` • ${claim.foundTrackingNumber}`
                      : ""}
                  </span>
                  <h2 className="text-base font-bold text-slate-900">
                    {claim.itemTitle}
                  </h2>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    STATUS_BADGES[claim.status] || "bg-slate-100 text-slate-700"
                  }`}
                >
                  {claim.status}
                </span>
              </div>

              {claim.adminNote && (
                <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">
                    Reviewer Note:{" "}
                  </span>
                  {claim.adminNote}
                </p>
              )}

              {claim.status === "INFO_REQUESTED" && (
                <div className="space-y-2.5 rounded-xl border border-purple-200 bg-purple-50/60 p-4">
                  <p className="text-xs font-semibold text-purple-900">
                    Provide Additional Verification Info
                  </p>
                  <textarea
                    rows={2}
                    value={extraInfo[claim.id] || ""}
                    onChange={(e) =>
                      setExtraInfo((p) => ({ ...p, [claim.id]: e.target.value }))
                    }
                    placeholder="Type the extra verification details requested by staff..."
                    className="w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleSubmitExtraInfo(claim.id)}
                    className="rounded-lg bg-[#0b3b6e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082b52]"
                  >
                    Send Reply
                  </button>
                </div>
              )}

              {(claim.pickupSlot || claim.pickupLocation) && (
                <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#0b3b6e]">
                  {claim.pickupLocation && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {claim.pickupLocation}
                    </span>
                  )}
                  {claim.pickupSlot && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5" />
                      {claim.pickupSlot}
                    </span>
                  )}
                </div>
              )}

              {claim.status === "APPROVED" && (
                <div>
                  {schedulingId === claim.id ? (
                    <form
                      onSubmit={(e) => handleSchedulePickup(e, claim.id)}
                      className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3"
                    >
                      <select
                        value={pickupLocation}
                        onChange={(e) => setPickupLocation(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                      >
                        {claim.pickupLocation &&
                          !OUSL_LOCATIONS.includes(
                            claim.pickupLocation as (typeof OUSL_LOCATIONS)[number]
                          ) && (
                            <option value={claim.pickupLocation}>
                              {claim.pickupLocation}
                            </option>
                          )}
                        {OUSL_LOCATIONS.map((loc) => (
                          <option key={loc} value={loc}>
                            {loc}
                          </option>
                        ))}
                      </select>
                      <input
                        type="datetime-local"
                        required
                        value={slotStart}
                        onChange={(e) => setSlotStart(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                      />
                      <input
                        type="datetime-local"
                        required
                        value={slotEnd}
                        onChange={(e) => setSlotEnd(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                      />
                      <div className="flex gap-2 sm:col-span-3">
                        <button
                          type="submit"
                          className="rounded-lg bg-[#0b3b6e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082b52]"
                        >
                          Confirm Pickup Slot
                        </button>
                        <button
                          type="button"
                          onClick={() => setSchedulingId(null)}
                          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (claim.pickupLocation) {
                          setPickupLocation(claim.pickupLocation);
                        }
                        setSchedulingId(claim.id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b3b6e] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#082b52]"
                    >
                      <CalendarClock className="h-3.5 w-3.5" />
                      {claim.pickupSlot
                        ? "Reschedule Pickup"
                        : "Schedule Item Pickup"}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
