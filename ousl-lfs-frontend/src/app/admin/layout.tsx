"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Boxes,
  ClipboardCheck,
  Megaphone,
  BarChart3,
  LogOut,
  Shield,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { authService } from "@/services/authService";
import type { User } from "@/types/auth";

const ADMIN_NAV = [
  { label: "Inventory", href: ROUTES.adminInventory, icon: Boxes },
  { label: "Claim Review", href: ROUTES.adminClaims, icon: ClipboardCheck },
  { label: "Bulk Comms", href: ROUTES.adminCommunications, icon: Megaphone },
  { label: "Reports", href: ROUTES.adminReports, icon: BarChart3 },
];

function DesktopAdminNav() {
  const pathname = usePathname();

  return (
    <nav className="hidden items-center gap-1 md:flex">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              active
                ? "bg-[#0b3b6e] text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function MobileAdminNav({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col space-y-1">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
              active
                ? "bg-[#0b3b6e] text-white"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const token = window.localStorage.getItem("auth_token");
    const rawUser = window.localStorage.getItem("auth_user");
    if (!token) {
      router.replace(ROUTES.login);
      return;
    }
    if (rawUser) {
      try {
        const u = JSON.parse(rawUser) as User;
        if (u.role !== "ADMIN" && u.role !== "SYSTEM_ADMIN") {
          router.replace(ROUTES.dashboard);
        }
      } catch {
        router.replace(ROUTES.login);
      }
    }
  }, [router]);

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local session regardless of token expiry
    } finally {
      window.localStorage.removeItem("auth_token");
      window.localStorage.removeItem("auth_user");
      router.push(ROUTES.login);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href={ROUTES.adminInventory}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5"
            >
              <Image
                src="/images/ousl-logo.png"
                alt="OUSL Crest"
                width={32}
                height={32}
                className="h-8 w-auto object-contain"
              />
              <span className="text-sm font-bold text-slate-900 sm:text-base">
                OUSL Admin
              </span>
            </Link>
            <span className="hidden items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 sm:inline-flex">
              <Shield className="h-3 w-3" />
              Staff / Security
            </span>
          </div>

          <Suspense fallback={<div className="hidden h-8 w-96 md:block" />}>
            <DesktopAdminNav />
          </Suspense>

          <div className="flex items-center gap-2">
            <Link
              href={ROUTES.dashboard}
              className="hidden items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs font-semibold text-[#0b3b6e] transition hover:bg-blue-100/80 md:inline-flex"
            >
              User Portal
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="hidden items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 md:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle admin menu"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 md:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 shadow-lg md:hidden">
            <Suspense fallback={null}>
              <MobileAdminNav onNavigate={() => setMobileOpen(false)} />
            </Suspense>

            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3">
              <Link
                href={ROUTES.dashboard}
                onClick={() => setMobileOpen(false)}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 py-2.5 text-xs font-semibold text-[#0b3b6e]"
              >
                User Portal
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 py-2.5 text-xs font-semibold text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </main>
    </div>
  );
}