"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  FilePlus2,
  ShieldCheck,
  MapPin,
  ArrowRight,
  Clock,
  ImageOff,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { ROUTES } from "@/constants/routes";
import { itemService } from "@/services/itemService";
import type { ItemRecord } from "@/types/item";

export default function HomePage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [recentItems, setRecentItems] = useState<ItemRecord[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(true);

  useEffect(() => {
    let active = true;
    itemService
      .getRecentFound(4)
      .then((res) => {
        if (active) setRecentItems(res.data || []);
      })
      .catch(() => {
        if (active) setRecentItems([]);
      })
      .finally(() => {
        if (active) setLoadingRecent(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    router.push(
      query ? `${ROUTES.items}?q=${encodeURIComponent(query)}` : ROUTES.items
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        {/* Large Campus Hero Banner */}
        <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <div className="relative h-[430px] sm:h-[490px] w-full overflow-hidden rounded-2xl shadow-lg">
            <Image
              src="/images/ousl-building.jpg"
              alt="The Open University of Sri Lanka Campus"
              fill
              priority
              className="object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-900/55 via-slate-900/45 to-[#0b3b6e]/80" />

            <div className="relative z-10 flex h-full flex-col items-center justify-center px-4 text-center text-white">
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-medium backdrop-blur-sm">
                The Open University of Sri Lanka • Official Portal
              </span>
              <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl">
                Welcome to OUSL Lost &amp; Found
              </h1>
              <p className="mt-3 max-w-2xl text-sm text-slate-100 sm:text-base">
                Your trusted platform for reuniting lost items with their owners across all OUSL campuses and regional centers.
              </p>

              <form
                onSubmit={handleSearch}
                className="mt-6 flex w-full max-w-xl flex-col gap-2 rounded-xl bg-white p-2 shadow-xl sm:mt-7 sm:flex-row sm:items-center sm:gap-0 sm:p-1.5"
              >
                <div className="flex flex-1 items-center">
                  <Search className="ml-2.5 h-4 w-4 shrink-0 text-slate-400 sm:ml-3 sm:h-5 sm:w-5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search lost or found items (wallet, ID, book)..."
                    className="w-full bg-transparent px-2.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none sm:px-3 sm:py-2.5"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full shrink-0 rounded-lg bg-[#0b3b6e] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#082b52] sm:w-auto"
                >
                  Search
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* Recently Found Items Section */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Recently Found Items
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Latest items logged by students and campus security staff
              </p>
            </div>
            <Link
              href={ROUTES.items}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b3b6e] hover:underline"
            >
              View all items
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingRecent ? (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-60 animate-pulse rounded-xl border border-slate-200 bg-white p-4"
                />
              ))}
            </div>
          ) : recentItems.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No found items reported yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Recovered something on campus? Log it so its owner can be notified automatically.
              </p>
              <Link
                href={ROUTES.reportFound}
                className="mt-4 inline-block rounded-lg bg-[#0b3b6e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082b52]"
              >
                Submit a Found Item
              </Link>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {recentItems.map((item) => (
                <Link
                  key={item.id}
                  href={`/items/${item.id}`}
                  className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#0b3b6e]/40 hover:shadow-md"
                >
                  <div className="flex h-36 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-xs font-medium text-slate-400">
                    {item.photoUrls?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.photoUrls[0]}
                        alt={item.category}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1">
                        <ImageOff className="h-5 w-5 text-slate-300" />
                        <span>No photo attached</span>
                      </div>
                    )}
                  </div>
                  <div className="mt-3.5 flex items-center justify-between gap-2">
                    <span className="truncate rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-[#0b3b6e]">
                      {item.category}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-slate-400">
                      <Clock className="h-3 w-3" />
                      {new Date(item.occurredAt).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                      })}
                    </span>
                  </div>
                  <h3 className="mt-2 line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-[#0b3b6e]">
                    {item.description}
                  </h3>
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{item.location}</span>
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Three-Step Process Section */}
        <section className="border-y border-slate-200 bg-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-slate-900">How It Works</h2>
              <p className="mt-2 text-sm text-slate-500">
                A simple three-step process to recover lost belongings or report a found item
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#0b3b6e]/10 text-[#0b3b6e]">
                  <Search className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  1. Search for Items
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Browse our listings or filter by campus location, category, and date to locate your item quickly.
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#0b3b6e]/10 text-[#0b3b6e]">
                  <FilePlus2 className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  2. Report Lost or Found
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Can&apos;t find your item? Submit a detailed report with photos so automated matching alerts you.
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#0b3b6e]/10 text-[#0b3b6e]">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  3. Verify &amp; Claim
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Submit proof of ownership and schedule a secure campus pickup once verified by staff.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Call to Action Banner */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-6 rounded-2xl bg-[#0b3b6e] px-6 py-10 text-white shadow-md sm:flex-row sm:px-10">
            <div>
              <h2 className="text-xl font-bold sm:text-2xl">
                Ready to Find Your Lost Item or Report a Find?
              </h2>
              <p className="mt-1.5 text-sm text-blue-100">
                Join the OUSL community in keeping our campus a place where lost items find their way home.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link
                href={ROUTES.items}
                className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#0b3b6e] transition hover:bg-slate-100"
              >
                Start Searching
              </Link>
              <Link
                href={ROUTES.reportLost}
                className="rounded-lg border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Report an Item
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        © 2026 The Open University of Sri Lanka — Lost &amp; Found System
      </footer>
    </div>
  );
}
