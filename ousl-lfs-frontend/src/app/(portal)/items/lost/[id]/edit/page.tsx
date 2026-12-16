"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { PhotoUploader } from "@/components/items/PhotoUploader";
import { itemService } from "@/services/itemService";
import type { ApiError } from "@/types/api";

function EditLostItemContent() {
  const params = useParams<{ id: string }>();
  const [serialNumber, setSerialNumber] = useState("");
  const [distinguishingFeatures, setDistinguishingFeatures] = useState("");
  const [estimatedValue, setEstimatedValue] = useState("");
  const [rewardAmount, setRewardAmount] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    itemService
      .getItemById(`lost-${params.id.replace(/^lost-/, "")}`)
      .then((res) => {
        if (!active || !res.data) return;
        const d = res.data;
        if (d.serialNumber) setSerialNumber(d.serialNumber);
        if (d.distinguishingFeatures) {
          setDistinguishingFeatures(d.distinguishingFeatures);
        }
        if (d.estimatedValue !== undefined) {
          setEstimatedValue(String(d.estimatedValue));
        }
        if (d.rewardAmount !== undefined) {
          setRewardAmount(String(d.rewardAmount));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [params.id]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setIsSaving(true);

    try {
      await itemService.updateLostItem(params.id, {
        serialNumber: serialNumber.trim(),
        distinguishingFeatures: distinguishingFeatures.trim(),
        estimatedValue: estimatedValue ? Number(estimatedValue) : undefined,
        rewardAmount: rewardAmount ? Number(rewardAmount) : undefined,
        photos,
      });
      setPhotos([]);
      setMessage("Lost item details updated and audit log entry recorded.");
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href={ROUTES.dashboard}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b3b6e] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Dashboard
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900">
            Enrich Lost Item Details
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
            <Clock className="h-3.5 w-3.5" />
            24h Edit Window
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Add serial numbers, distinguishing markings, or extra photos within 24 hours of reporting.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleUpdate} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Serial Number / IMEI / Markings
            </label>
            <input
              type="text"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              placeholder="Enter serial number or unique engraving"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Distinguishing Features
            </label>
            <textarea
              rows={3}
              value={distinguishingFeatures}
              onChange={(e) => setDistinguishingFeatures(e.target.value)}
              placeholder="Describe scratches, stickers, case color, or contents"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Estimated Value (LKR)
              </label>
              <input
                type="number"
                min={0}
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Reward Amount (LKR)
              </label>
              <input
                type="number"
                min={0}
                value={rewardAmount}
                onChange={(e) => setRewardAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Additional Photos (max 3 total)
            </label>
            <PhotoUploader files={photos} onChange={setPhotos} />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full rounded-lg bg-[#0b3b6e] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#082b52] disabled:opacity-60"
          >
            {isSaving ? "Saving Changes..." : "Save Updated Details"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function EditLostItemPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500">
          Loading edit form...
        </div>
      }
    >
      <EditLostItemContent />
    </Suspense>
  );
}
