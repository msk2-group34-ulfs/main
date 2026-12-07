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
  Building2,
  UserCheck,
} from "lucide-react";
import { ITEM_CATEGORIES, OUSL_LOCATIONS } from "@/constants/items";
import { ROUTES } from "@/constants/routes";
import { PhotoUploader } from "@/components/items/PhotoUploader";
import { itemService } from "@/services/itemService";
import type { ApiError } from "@/types/api";
import type { CustodyStatus } from "@/types/item";

export default function ReportFoundPage() {
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [foundLocation, setFoundLocation] = useState<string>(OUSL_LOCATIONS[0]);
  const [foundAt, setFoundAt] = useState("");
  const [custodyStatus, setCustodyStatus] = useState<CustodyStatus>("CAMPUS_OFFICE");
  const [holdingLocationDetails, setHoldingLocationDetails] = useState("");
  const [availabilityWindows, setAvailabilityWindows] = useState("");
  const [preferredContactMethod, setPreferredContactMethod] = useState<
    "EMAIL" | "PHONE" | "IN_APP"
  >("EMAIL");
  const [photos, setPhotos] = useState<File[]>([]);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const descLength = description.trim().length;
  const isDescValid = descLength >= 20;

  // Submit found item record with custody metadata and trigger match check (FR8, FR9)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isDescValid) {
      setError("Please provide at least 20 characters describing the found item.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await itemService.reportFound({
        category,
        description: description.trim(),
        foundLocation,
        foundAt,
        custodyStatus,
        holdingLocationDetails: holdingLocationDetails.trim(),
        availabilityWindows: availabilityWindows.trim() || undefined,
        preferredContactMethod,
        photos,
      });
      setSubmittedCode(res.data.trackingNumber);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = () => {
    if (!submittedCode) return;
    navigator.clipboard.writeText(submittedCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleResetForm = () => {
    setCategory(ITEM_CATEGORIES[0]);
    setDescription("");
    setFoundLocation(OUSL_LOCATIONS[0]);
    setFoundAt("");
    setCustodyStatus("CAMPUS_OFFICE");
    setHoldingLocationDetails("");
    setAvailabilityWindows("");
    setPreferredContactMethod("EMAIL");
    setPhotos([]);
    setSubmittedCode(null);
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
              OUSL Lost &amp; Found Registry • FR8 &amp; FR9
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Submit a Found Item
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Log an item recovered on campus so the matching system can notify its rightful owner.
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
            <p className="font-semibold">Unable to log found item</p>
            <p className="mt-0.5 text-xs text-rose-700">{error}</p>
          </div>
        </div>
      )}

      {/* Confirmation Banner */}
      {submittedCode && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-emerald-950">
                  Found Item Logged Successfully
                </h2>
                <p className="mt-0.5 text-xs text-emerald-800">
                  Thank you for helping the OUSL community. Potential owners are being matched automatically:
                </p>
                <div className="mt-2.5 inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3 py-1.5">
                  <span className="font-mono text-sm font-bold text-slate-900">
                    {submittedCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-[#0b3b6e] hover:bg-slate-100"
                  >
                    {copiedCode ? (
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
                View Registry
              </Link>
              <button
                type="button"
                onClick={handleResetForm}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Log Another
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Structured Form */}
        <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-8">
          {/* Section 1: Found Item Details */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0b3b6e] text-xs font-bold text-white">
                1
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Found Item Details</h2>
                <p className="text-xs text-slate-500">
                  Category, recovery spot, and general outward description
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="found-category"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Item Category <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="found-category"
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
                    htmlFor="found-at"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Found Date &amp; Time <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="found-at"
                    type="datetime-local"
                    required
                    value={foundAt}
                    onChange={(e) => setFoundAt(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="found-location"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Where Was It Found? <span className="text-rose-600">*</span>
                </label>
                <select
                  id="found-location"
                  value={foundLocation}
                  onChange={(e) => setFoundLocation(e.target.value)}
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
                    htmlFor="found-description"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Public Item Description <span className="text-rose-600">*</span>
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
                  id="found-description"
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe general appearance (color, type, brand) without revealing private verification clues such as serial numbers or wallet contents..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Custody & Handover Details (FR9) */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0b3b6e] text-xs font-bold text-white">
                2
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Custody &amp; Handover Details (FR9)
                </h2>
                <p className="text-xs text-slate-500">
                  Specify where the item is currently stored for verified owner pickup
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Visual Custody Option Selector */}
              <div>
                <span className="mb-2 block text-xs font-semibold text-slate-700">
                  Current Possession Status <span className="text-rose-600">*</span>
                </span>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setCustodyStatus("CAMPUS_OFFICE")}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      custodyStatus === "CAMPUS_OFFICE"
                        ? "border-[#0b3b6e] bg-[#0b3b6e]/5 ring-1 ring-[#0b3b6e]"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <Building2
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        custodyStatus === "CAMPUS_OFFICE"
                          ? "text-[#0b3b6e]"
                          : "text-slate-400"
                      }`}
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Handed to Security / Office
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                        Deposited at an OUSL security desk, library counter, or faculty office.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCustodyStatus("SELF_HELD")}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      custodyStatus === "SELF_HELD"
                        ? "border-[#0b3b6e] bg-[#0b3b6e]/5 ring-1 ring-[#0b3b6e]"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <UserCheck
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        custodyStatus === "SELF_HELD"
                          ? "text-[#0b3b6e]"
                          : "text-slate-400"
                      }`}
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Currently Held by Finder
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                        Keeping safely until an approved claim handover is arranged.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="found-holding-details"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  {custodyStatus === "CAMPUS_OFFICE"
                    ? "Security Desk / Office Location"
                    : "Preferred Campus Handover Point"}{" "}
                  <span className="text-rose-600">*</span>
                </label>
                <input
                  id="found-holding-details"
                  type="text"
                  required
                  value={holdingLocationDetails}
                  onChange={(e) => setHoldingLocationDetails(e.target.value)}
                  placeholder={
                    custodyStatus === "CAMPUS_OFFICE"
                      ? "e.g., Nawala Main Gate Security Desk or Main Library Circulation Counter"
                      : "e.g., Engineering Faculty Lobby or Student Canteen"
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="found-contact-method"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Preferred Contact Method <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="found-contact-method"
                    value={preferredContactMethod}
                    onChange={(e) =>
                      setPreferredContactMethod(
                        e.target.value as "EMAIL" | "PHONE" | "IN_APP"
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
                  >
                    <option value="EMAIL">University Email</option>
                    <option value="IN_APP">In-App Notification</option>
                    <option value="PHONE">Phone Call / SMS</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="found-availability"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Availability Windows (Optional)
                  </label>
                  <input
                    id="found-availability"
                    type="text"
                    value={availabilityWindows}
                    onChange={(e) => setAvailabilityWindows(e.target.value)}
                    placeholder="e.g., Weekdays 9:00 AM – 4:00 PM"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b3b6e] focus:ring-2 focus:ring-[#0b3b6e]/10 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: Item Photos */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0b3b6e] text-xs font-bold text-white">
                3
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Item Photos</h2>
                <p className="text-xs text-slate-500">
                  Upload up to 3 photos (avoid showing sensitive ID numbers or barcodes)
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
              {isSubmitting ? "Submitting Found Item..." : "Submit Found Item"}
            </button>
          </div>
        </form>

        {/* Right Column: Live Summary & Finder Guidelines */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="sticky top-6 space-y-5">
            {/* Live Summary Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Submission Summary
                </h3>
                <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold uppercase text-emerald-800">
                  Found Item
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
                    <dt className="text-slate-400">Recovered At</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">{foundLocation}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#0b3b6e]" />
                  <div>
                    <dt className="text-slate-400">Found Date &amp; Time</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">
                      {foundAt
                        ? new Date(foundAt).toLocaleString("en-GB", {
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
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0b3b6e]" />
                  <div>
                    <dt className="text-slate-400">Custody Status</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">
                      {custodyStatus === "CAMPUS_OFFICE"
                        ? "Security / Campus Office"
                        : "Held by Finder"}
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

            {/* Institutional Finder Guidelines */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <ShieldCheck className="h-4 w-4 text-[#0b3b6e]" />
                <span>Protect Ownership Verification</span>
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
                <li className="flex items-start gap-2">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>
                    Avoid posting unique serial numbers, card numbers, or hidden contents in the public description so true owners can prove ownership.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>
                    High-value electronics, wallets, and official IDs should ideally be deposited at the Nawala Main Gate Security Office.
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