"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, AlertCircle, Save } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { PhotoUploader } from "@/components/items/PhotoUploader";
import { claimService } from "@/services/claimService";
import { itemService } from "@/services/itemService";
import type { ApiError } from "@/types/api";
import type { ItemRecord } from "@/types/item";

function NewClaimForm() {
  const searchParams = useSearchParams();
  const foundItemId = searchParams.get("itemId") || "";

  const [itemInfo, setItemInfo] = useState<ItemRecord | null>(null);
  const [uniqueFeatures, setUniqueFeatures] = useState("");
  const [purchaseDetails, setPurchaseDetails] = useState("");
  const [exactContents, setExactContents] = useState("");
  const [alternativeContact, setAlternativeContact] = useState("");
  const [proofFiles, setProofFiles] = useState<File[]>([]);
  const [draftSaved, setDraftSaved] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Restore draft & fetch target found item summary on mount
  useEffect(() => {
    if (!foundItemId) return;
    let active = true;

    const hydrateClaimContext = async () => {
      await Promise.resolve();
      if (!active) return;

      const rawDraft = window.localStorage.getItem(
        `ousl_claim_draft_${foundItemId}`
      );
      if (rawDraft) {
        try {
          const parsed = JSON.parse(rawDraft);
          if (parsed.uniqueFeatures) setUniqueFeatures(parsed.uniqueFeatures);
          if (parsed.purchaseDetails) setPurchaseDetails(parsed.purchaseDetails);
          if (parsed.exactContents) setExactContents(parsed.exactContents);
          if (parsed.alternativeContact) {
            setAlternativeContact(parsed.alternativeContact);
          }
        } catch {
          // Ignore malformed draft
        }
      }

      try {
        const res = await itemService.getItemById(foundItemId);
        if (active) setItemInfo(res.data);
      } catch {
        // Item lookup is optional context for header display
      }
    };

    void hydrateClaimContext();
    return () => {
      active = false;
    };
  }, [foundItemId]);

  const handleSaveDraft = () => {
    window.localStorage.setItem(
      `ousl_claim_draft_${foundItemId}`,
      JSON.stringify({
        uniqueFeatures,
        purchaseDetails,
        exactContents,
        alternativeContact,
      })
    );
    setDraftSaved(true);
    setTimeout(() => setDraftSaved(false), 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!foundItemId) {
      setError("Missing target found item ID. Please select an item from Browse Items.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await claimService.submitClaim({
        foundItemId,
        uniqueFeatures: uniqueFeatures.trim(),
        securityAnswers: {
          purchaseOrSerialInfo: purchaseDetails.trim(),
          exactContentsOrWallpaper: exactContents.trim(),
        },
        alternativeContact: alternativeContact.trim() || undefined,
        proofFiles,
      });
      setSubmittedId(res.data.id);
      window.localStorage.removeItem(`ousl_claim_draft_${foundItemId}`);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href={ROUTES.items}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b3b6e] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Items
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Initiate Item Claim
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Provide verifiable proof of ownership for item{" "}
              <span className="font-mono font-semibold">
                {itemInfo?.trackingNumber || foundItemId || "N/A"}
              </span>
              .
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Save className="h-3.5 w-3.5" />
            {draftSaved ? "Draft Saved" : "Save Draft"}
          </button>
        </div>

        {itemInfo && (
          <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-700">
            <p className="font-semibold text-[#0b3b6e]">{itemInfo.category}</p>
            <p className="mt-0.5">{itemInfo.description}</p>
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {submittedId ? (
          <div className="mt-5 space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-xs text-emerald-800">
            <div className="flex items-center gap-2 text-sm font-bold">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Claim Submitted (Pending Review)
            </div>
            <p>
              Claim Reference:{" "}
              <span className="font-mono font-bold">{submittedId}</span>. You
              will be notified once campus staff verify your proof.
            </p>
            <Link
              href={ROUTES.claims}
              className="inline-block rounded-lg bg-[#0b3b6e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082b52]"
            >
              Go to My Claims
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Unique Identifying Features * (min 20 chars recommended)
              </label>
              <textarea
                rows={3}
                required
                value={uniqueFeatures}
                onChange={(e) => setUniqueFeatures(e.target.value)}
                placeholder="Describe private markings, scratches, engraving, or lockscreen wallpaper not visible in public listings..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Serial Number / Receipt / Warranty Details *
              </label>
              <input
                type="text"
                required
                value={purchaseDetails}
                onChange={(e) => setPurchaseDetails(e.target.value)}
                placeholder="e.g., Invoice number, serial number, or approximate purchase date"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Exact Contents / Security Question Answer *
              </label>
              <input
                type="text"
                required
                value={exactContents}
                onChange={(e) => setExactContents(e.target.value)}
                placeholder="List items inside the bag/wallet or specific accessories attached"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Alternative Contact Number (Optional)
              </label>
              <input
                type="tel"
                value={alternativeContact}
                onChange={(e) => setAlternativeContact(e.target.value)}
                placeholder="e.g., 0771234567"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Proof of Ownership Uploads (Receipts, Warranty, Photos)
              </label>
              <PhotoUploader files={proofFiles} onChange={setProofFiles} />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-[#0b3b6e] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#082b52] disabled:opacity-60"
            >
              {isSubmitting
                ? "Submitting Claim..."
                : "Submit Claim for Verification"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function NewClaimPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500">
          Loading claim form...
        </div>
      }
    >
      <NewClaimForm />
    </Suspense>
  );
}
