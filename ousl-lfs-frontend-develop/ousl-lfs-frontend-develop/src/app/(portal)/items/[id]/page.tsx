"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Clock,
  Tag,
  ShieldCheck,
  Building2,
  AlertCircle,
} from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { ITEM_STATUS_LABELS } from "@/constants/items";
import { itemService } from "@/services/itemService";
import type { ApiError } from "@/types/api";
import type { ItemRecord } from "@/types/item";

function ItemDetailContent() {
  const params = useParams<{ id: string }>();
  const [item, setItem] = useState<ItemRecord | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loading = loadedId !== params.id;

  useEffect(() => {
    let active = true;
    itemService
      .getItemById(params.id)
      .then((res) => {
        if (active) {
          setItem(res.data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError((err as ApiError).message);
      })
      .finally(() => {
        if (active) setLoadedId(params.id);
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Loading item details...
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link
          href={ROUTES.items}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b3b6e] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Browse Items
        </Link>
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error || "Item not found."}</span>
        </div>
      </div>
    );
  }

  const badge = ITEM_STATUS_LABELS[item.status] || {
    label: item.status,
    badgeClass: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href={ROUTES.items}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b3b6e] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Browse Items
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-slate-500">
            Tracking ID: {item.trackingNumber}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.badgeClass}`}
          >
            {badge.label}
          </span>
        </div>

        <h1 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">
          {item.category}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          {item.description}
        </p>

        {item.photoUrls.length > 0 && (
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {item.photoUrls.map((url, idx) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={idx}
                src={url}
                alt={`${item.category} photo ${idx + 1}`}
                className="h-44 w-full rounded-xl border border-slate-200 object-cover"
              />
            ))}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-600 sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#0b3b6e]" />
            <span>{item.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-[#0b3b6e]" />
            <span>{new Date(item.occurredAt).toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 shrink-0 text-[#0b3b6e]" />
            <span>Report Type: {item.type}</span>
          </div>
          {item.holdingLocationDetails && (
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 shrink-0 text-[#0b3b6e]" />
              <span>Held at: {item.holdingLocationDetails}</span>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {item.myClaimId ? (
            <Link
              href={ROUTES.claims}
              className="inline-flex items-center gap-2 rounded-lg border border-[#0b3b6e] bg-blue-50 px-5 py-2.5 text-sm font-semibold text-[#0b3b6e]"
            >
              View Your Submitted Claim ({item.myClaimId})
            </Link>
          ) : (
            item.type === "FOUND" &&
            (item.canClaim ??
              (item.status === "ACTIVE" || item.status === "CLAIM_PENDING")) && (
              <Link
                href={`/claims/new?itemId=${item.id}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0b3b6e] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#082b52]"
              >
                <ShieldCheck className="h-4 w-4" />
                Initiate Ownership Claim
              </Link>
            )
          )}

          {item.type === "FOUND" && item.owner && (
            <Link
              href={`/items/found/${item.id}/custody`}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Update Custody Info
            </Link>
          )}

          {item.type === "LOST" && item.owner && item.editable && (
            <Link
              href={`/items/lost/${item.id}/edit`}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Edit Lost Report
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ItemDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500">
          Loading item details...
        </div>
      }
    >
      <ItemDetailContent />
    </Suspense>
  );
}
