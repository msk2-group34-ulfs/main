"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { itemService } from "@/services/itemService";
import type { ApiError } from "@/types/api";
import type { CustodyStatus } from "@/types/item";

function FoundCustodyContent() {
  const params = useParams<{ id: string }>();
  const [custodyStatus, setCustodyStatus] =
    useState<CustodyStatus>("CAMPUS_OFFICE");
  const [holdingLocationDetails, setHoldingLocationDetails] = useState("");
  const [availabilityWindows, setAvailabilityWindows] = useState("");
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    itemService
      .getItemById(`found-${params.id.replace(/^found-/, "")}`)
      .then((res) => {
        if (!active || !res.data) return;
        if (res.data.custodyStatus) setCustodyStatus(res.data.custodyStatus);
        if (res.data.holdingLocationDetails) {
          setHoldingLocationDetails(res.data.holdingLocationDetails);
        }
        if (res.data.availabilityWindows) {
          setAvailabilityWindows(res.data.availabilityWindows);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [params.id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSaving(true);

    try {
      await itemService.updateFoundCustody(params.id, {
        custodyStatus,
        holdingLocationDetails: holdingLocationDetails.trim(),
        availabilityWindows: availabilityWindows.trim() || undefined,
      });
      setSuccess("Found item custody and availability details updated.");
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link
        href={ROUTES.dashboard}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b3b6e] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Dashboard
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-xl font-bold text-slate-900">
          Manage Found Item Custody
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Update where the found item is currently stored and when claimants can collect it.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Possession Status *
            </label>
            <select
              value={custodyStatus}
              onChange={(e) =>
                setCustodyStatus(e.target.value as CustodyStatus)
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
            >
              <option value="CAMPUS_OFFICE">Campus Security / Office</option>
              <option value="SELF_HELD">Held by Finder</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Specific Holding Location *
            </label>
            <input
              type="text"
              required
              value={holdingLocationDetails}
              onChange={(e) => setHoldingLocationDetails(e.target.value)}
              placeholder="e.g., Nawala Main Security Office, Counter 2"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Availability Times
            </label>
            <input
              type="text"
              value={availabilityWindows}
              onChange={(e) => setAvailabilityWindows(e.target.value)}
              placeholder="e.g., Mon–Sat 8:30 AM – 5:00 PM"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full rounded-lg bg-[#0b3b6e] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#082b52] disabled:opacity-60"
          >
            {isSaving ? "Updating..." : "Update Custody Details"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function FoundCustodyPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500">
          Loading custody form...
        </div>
      }
    >
      <FoundCustodyContent />
    </Suspense>
  );
}
