"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Clock,
  Tag,
  ShieldCheck,
  FileText,
  Camera,
  Copy,
  Check,
  Info,
} from "lucide-react";
import { ITEM_CATEGORIES, OUSL_LOCATIONS } from "@/constants/items";
import { ROUTES } from "@/constants/routes";
import { PhotoUploader } from "@/components/items/PhotoUploader";
import { itemService } from "@/services/itemService";
import type { ApiError } from "@/types/api";

export default function ReportLostPage() {
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState<string>(OUSL_LOCATIONS[0]);
  const [occurredAt, setOccurredAt] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [distinguishingFeatures, setDistinguishingFeatures] = useState("");
  const [estimatedValue, setEstimatedValue] = useState("");
  const [rewardAmount, setRewardAmount] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [trackingNumber, setTrackingNumber] = useState<string | null>(null);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const descLength = description.trim().length;
  const isDescValid = descLength >= 20;

  // Validate required inputs and create lost item report (FR5)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isDescValid) {
      setError("Please provide at least 20 characters in the item description.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await itemService.reportLost({
        category,
        description: description.trim(),
        location,
        occurredAt,
        serialNumber: serialNumber.trim() || undefined,
        distinguishingFeatures: distinguishingFeatures.trim() || undefined,
        estimatedValue: estimatedValue ? Number(estimatedValue) : undefined,
        rewardAmount: rewardAmount ? Number(rewardAmount) : undefined,
        photos,
      });
      setTrackingNumber(response.data.trackingNumber);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyTracking = () => {
    if (!trackingNumber) return;
    navigator.clipboard.writeText(trackingNumber);
    setCopiedTracking(true);
    setTimeout(() => setCopiedTracking(false), 2000);
  };

  const handleResetForm = () => {
    setCategory(ITEM_CATEGORIES[0]);
    setDescription("");
    setLocation(OUSL_LOCATIONS[0]);
    setOccurredAt("");
    setSerialNumber("");
    setDistinguishingFeatures("");
    setEstimatedValue("");
    setRewardAmount("");
    setPhotos([]);
    setTrackingNumber(null);
    setError(null);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      {/* Top Breadcrumb & Header */}
      <div className="border-b border-slate-200 pb-5">
        <Link
          href={ROUTES.dashboard}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b3b6e] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>

        <div className="mt-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0b3b6e]">
              OUSL Lost &amp; Found Registry • FR5
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Report a Lost Item
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Register missing personal belongings so campus security and automated matching can alert you.
            </p>
          </div>
          <span className="text-xs text-slate-500">
            Fields marked <span className="font-semibold text-rose-600">*</span> are required
          </span>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">Unable to submit report</p>
            <p className="mt-0.5 text-xs text-rose-700">{error}</p>
          </div>
        </div>
      )}

      {/* Confirmation Banner */}
      {trackingNumber && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-emerald-950">
                  Lost Item Report Registered
                </h2>
                <p className="mt-0.5 text-xs text-emerald-800">
                  Your report is now active in the OUSL matching system. Keep this reference code for verification:
                </p>
                <div className="mt-2.5 inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3 py-1.5">
                  <span className="font-mono text-sm font-bold text-slate-900">
                    {trackingNumber}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyTracking}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-[#0b3b6e] hover:bg-slate-100"
                  >
                    {copiedTracking ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href={ROUTES.items}
                className="rounded-lg bg-[#0b3b6e] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#082b52]"
              >
                Browse Found Items
              </Link>
              <button
                type="button"
                onClick={handleResetForm}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                New Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Structured Form */}
        <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-8">
          {/* Section 1: Core Item Details */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0b3b6e] text-xs font-bold text-white">
                1
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Core Item Details</h2>
                <p className="text-xs text-slate-500">
                  Basic classification, last known campus spot, and incident time
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="lost-category"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Item Category <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="lost-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
                  >
                    {ITEM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="lost-occurred-at"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Approximate Date &amp; Time <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="lost-occurred-at"
                    type="datetime-local"
                    required
                    value={occurredAt}
                    onChange={(e) => setOccurredAt(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="lost-location"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Last Seen Campus Location <span className="text-rose-600">*</span>
                </label>
                <select
                  id="lost-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
                >
                  {OUSL_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="lost-description"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Detailed Item Description <span className="text-rose-600">*</span>
                  </label>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                      isDescValid
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {descLength} / 20 min chars
                  </span>
                </div>
                <textarea
                  id="lost-description"
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Include brand, model, color, size, contents inside, and the exact bench, lab, or hall where you last had it..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Verification & Ownership Clues */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0b3b6e] text-xs font-bold text-white">
                2
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Verification &amp; Ownership Clues
                </h2>
                <p className="text-xs text-slate-500">
                  Optional identifiers used to verify ownership when a match is found
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="lost-serial"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Serial Number / ID Markings
                  </label>
                  <input
                    id="lost-serial"
                    type="text"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="e.g., S/N, IMEI, or engraved text"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lost-features"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Distinguishing Features
                  </label>
                  <input
                    id="lost-features"
                    type="text"
                    value={distinguishingFeatures}
                    onChange={(e) => setDistinguishingFeatures(e.target.value)}
                    placeholder="e.g., Laptop stickers, keychain, corner dent"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="lost-value"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Estimated Value (Optional)
                  </label>
                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-3 text-xs font-semibold text-slate-400">
                      LKR
                    </span>
                    <input
                      id="lost-value"
                      type="number"
                      min={0}
                      value={estimatedValue}
                      onChange={(e) => setEstimatedValue(e.target.value)}
                      placeholder="0.00"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-11 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="lost-reward"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Finder Reward Offer (Optional)
                  </label>
                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-3 text-xs font-semibold text-slate-400">
                      LKR
                    </span>
                    <input
                      id="lost-reward"
                      type="number"
                      min={0}
                      value={rewardAmount}
                      onChange={(e) => setRewardAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-11 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: Reference Photos */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0b3b6e] text-xs font-bold text-white">
                3
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Reference Photos</h2>
                <p className="text-xs text-slate-500">
                  Upload up to 3 clear photos of the item or a similar model (optional)
                </p>
              </div>
            </div>

            <PhotoUploader files={photos} onChange={setPhotos} />
          </section>

          {/* Submit Footer */}
          <div className="flex flex-col-reverse items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row">
            <Link
              href={ROUTES.dashboard}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-center text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:w-auto"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-[#0b3b6e] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#082b52] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isSubmitting ? "Submitting Report..." : "Submit Lost Item Report"}
            </button>
          </div>
        </form>

        {/* Right Column: Live Summary & Guidelines */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="sticky top-6 space-y-5">
            {/* Live Summary Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Report Summary
                </h3>
                <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold uppercase text-amber-800">
                  Lost Draft
                </span>
              </div>

              <dl className="mt-4 space-y-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <Tag className="mt-0.5 h-4 w-4 shrink-0 text-[#0b3b6e]" />
                  <div>
                    <dt className="text-slate-400">Category</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">{category}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0b3b6e]" />
                  <div>
                    <dt className="text-slate-400">Location</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">{location}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#0b3b6e]" />
                  <div>
                    <dt className="text-slate-400">Date &amp; Time</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">
                      {occurredAt
                        ? new Date(occurredAt).toLocaleString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "Not selected yet"}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#0b3b6e]" />
                  <div>
                    <dt className="text-slate-400">Description Status</dt>
                    <dd
                      className={`mt-0.5 font-medium ${
                        isDescValid ? "text-emerald-700" : "text-slate-600"
                      }`}
                    >
                      {isDescValid
                        ? `Ready (${descLength} characters)`
                        : `${20 - descLength} more characters needed`}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Camera className="mt-0.5 h-4 w-4 shrink-0 text-[#0b3b6e]" />
                  <div>
                    <dt className="text-slate-400">Attachments</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">
                      {photos.length} of 3 photos attached
                    </dd>
                  </div>
                </div>
              </dl>
            </div>

            {/* Institutional Security Guidance */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <ShieldCheck className="h-4 w-4 text-[#0b3b6e]" />
                <span>Verification Guidelines</span>
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
                <li className="flex items-start gap-2">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>
                    Keep private serial numbers or unique inner contents accurate—admin staff use them to verify your claim.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>
                    For Student IDs, NICs, or bank cards, check directly with the Nawala Main Security Office as well.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}