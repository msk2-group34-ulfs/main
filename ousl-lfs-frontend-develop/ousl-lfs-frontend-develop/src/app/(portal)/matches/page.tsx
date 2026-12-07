"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, MapPin, ThumbsDown, ShieldCheck } from "lucide-react";
import { itemService } from "@/services/itemService";
import type { MatchConfidence, MatchSuggestion } from "@/types/item";

export default function MatchesPage() {
  const [matches, setMatches] = useState<MatchSuggestion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    itemService
      .getMatchSuggestions()
      .then((res) => {
        if (active) setMatches(res.data || []);
      })
      .catch(() => {
        if (active) setMatches([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRate = async (matchId: string, confidence: MatchConfidence) => {
    setMatches((prev) =>
      prev.map((m) =>
        m.matchId === matchId ? { ...m, confidence, userRating: confidence } : m
      )
    );
    try {
      await itemService.rateMatch(matchId, { confidence });
    } catch {
      // Optimistic state kept
    }
  };

  const handleDismiss = async (matchId: string) => {
    setMatches((prev) =>
      prev.map((m) => (m.matchId === matchId ? { ...m, dismissed: true } : m))
    );
    try {
      await itemService.rateMatch(matchId, { dismissed: true });
    } catch {
      // Optimistic state kept
    }
  };

  const activeMatches = matches.filter((m) => !m.dismissed);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Automated Match Suggestions
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Potential found items matched against your active lost item reports. Rate or dismiss matches to improve accuracy.
        </p>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Scanning active reports for matches...
        </div>
      ) : activeMatches.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No active match suggestions right now. You will be notified automatically when a match appears.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {activeMatches.map((match) => (
            <div
              key={match.matchId}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                    <Sparkles className="h-3.5 w-3.5" />
                    {match.similarityScore}% Match ({match.confidence})
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    Found: {match.foundItem.trackingNumber}
                  </span>
                  {match.lostTrackingNumber && (
                    <span className="font-mono text-xs text-slate-400">
                      • Your Lost Report: {match.lostTrackingNumber}
                    </span>
                  )}
                </div>

                <Link
                  href={`/claims/new?itemId=${match.foundItem.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b3b6e] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#082b52]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Claim This Item
                </Link>
              </div>

              <div className="flex flex-col gap-4 sm:flex-row">
                {match.foundItem.photoUrls?.[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={match.foundItem.photoUrls[0]}
                    alt={match.foundItem.category}
                    className="h-24 w-24 shrink-0 rounded-xl border border-slate-200 object-cover"
                  />
                )}
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {match.foundItem.category}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {match.foundItem.description}
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {match.foundItem.location}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">
                    Rate match:
                  </span>
                  {(["HIGH", "MEDIUM", "LOW"] as MatchConfidence[]).map(
                    (level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => handleRate(match.matchId, level)}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                          match.userRating === level ||
                          (!match.userRating && match.confidence === level)
                            ? "bg-[#0b3b6e] text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {level}
                      </button>
                    )
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDismiss(match.matchId)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600"
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                  Dismiss Match
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
