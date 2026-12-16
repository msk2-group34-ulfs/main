"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  HelpCircle,
  XCircle,
  PackageCheck,
  AlertCircle,
} from "lucide-react";
import { adminService } from "@/services/adminService";
import type { ApiError } from "@/types/api";
import type { ClaimRecord, ClaimStatus } from "@/types/claim";

export default function AdminClaimsPage() {
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [loadedFilter, setLoadedFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("PENDING");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [pickupLocations, setPickupLocations] = useState<Record<string, string>>(
    {}
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loading = loadedFilter !== statusFilter;

  useEffect(() => {
    let active = true;
    adminService
      .getPendingClaims(statusFilter || undefined)
      .then((res) => {
        if (active) {
          setClaims(res.data || []);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError((err as ApiError).message);
      })
      .finally(() => {
        if (active) setLoadedFilter(statusFilter);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const handleDecision = async (
    claimId: string,
    decision: Extract<ClaimStatus, "APPROVED" | "INFO_REQUESTED" | "DENIED">
  ) => {
    setError(null);
    const adminNote =
      notes[claimId]?.trim() || `Status updated to ${decision}.`;
    const pickupLoc = pickupLocations[claimId]?.trim();

    try {
      const res = await adminService.reviewClaim(
        claimId,
        decision,
        adminNote,
        pickupLoc
      );
      setClaims((prev) =>
        prev.map((c) => (c.id === claimId ? res.data : c))
      );
      setFeedback(`Claim ${claimId} marked as ${decision}. Claimant notified.`);
      setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      setError((err as ApiError).message);
    }
  };

  const handleMarkCollected = async (claimId: string) => {
    setError(null);
    try {
      const res = await adminService.markClaimCollected(claimId);
      setClaims((prev) =>
        prev.map((c) => (c.id === claimId ? res.data : c))
      );
      setFeedback(`Claim ${claimId} marked as COLLECTED.`);
      setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      setError((err as ApiError).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Claim Review &amp; Verification Queue
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Inspect claimant ownership evidence, request additional proof, or approve items for campus handover.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="PENDING">Pending Review</option>
          <option value="MORE_INFO_REQUESTED">More Info Requested</option>
          <option value="APPROVED">Approved (Awaiting Pickup)</option>
          <option value="COLLECTED">Collected</option>
          <option value="">All Claims</option>
        </select>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading claims queue...
        </div>
      ) : claims.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No claims in this queue right now.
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
                    {claim.id} • Item {claim.foundTrackingNumber || claim.foundItemId}
                  </span>
                  <h2 className="text-base font-bold text-slate-900">
                    {claim.itemTitle}
                  </h2>
                  {claim.claimantName && (
                    <p className="text-xs text-slate-500">
                      Claimant: <strong>{claim.claimantName}</strong> ({claim.claimantEmail})
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {claim.highValue && (
                    <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700">
                      High-Value Check
                    </span>
                  )}
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                    {claim.status}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700">
                {claim.ownershipDescription && (
                  <p>
                    <strong>Ownership Features:</strong> {claim.ownershipDescription}
                  </p>
                )}
                {claim.proofDetails && (
                  <p>
                    <strong>Security / Serial Proof:</strong> {claim.proofDetails}
                  </p>
                )}
                {claim.additionalInfo && (
                  <p className="text-purple-900">
                    <strong>Claimant Follow-up:</strong> {claim.additionalInfo}
                  </p>
                )}
                {claim.proofUrls && claim.proofUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {claim.proofUrls.map((url, idx) => (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#0b3b6e] underline"
                      >
                        View Proof #{idx + 1}
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {(claim.status === "PENDING" ||
                claim.status === "INFO_REQUESTED") && (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Pickup Location (for Approval)
                      </label>
                      <input
                        type="text"
                        value={
                          pickupLocations[claim.id] ??
                          claim.pickupLocation ??
                          "Nawala Main Campus — Security Office"
                        }
                        onChange={(e) =>
                          setPickupLocations({
                            ...pickupLocations,
                            [claim.id]: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Reviewer Note / Message to Claimant
                      </label>
                      <input
                        type="text"
                        value={notes[claim.id] || ""}
                        onChange={(e) =>
                          setNotes({ ...notes, [claim.id]: e.target.value })
                        }
                        placeholder="Add approval instructions or specify extra proof required..."
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDecision(claim.id, "APPROVED")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Claim
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(claim.id, "INFO_REQUESTED")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-600"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      Request More Info
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(claim.id, "DENIED")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Deny Claim
                    </button>
                  </div>
                </>
              )}

              {claim.status === "APPROVED" && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-600">
                    Handover Location: <strong>{claim.pickupLocation}</strong>
                    {claim.pickupSlot ? ` • Slot: ${claim.pickupSlot}` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleMarkCollected(claim.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b3b6e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082b52]"
                  >
                    <PackageCheck className="h-3.5 w-3.5" />
                    Mark Item Collected
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
