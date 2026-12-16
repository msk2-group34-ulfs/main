"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { ROUTES } from "@/constants/routes";
import { authService } from "@/services/authService";
import type { ApiError } from "@/types/api";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error"
  );
  const [message, setMessage] = useState<string>(
    token
      ? "Verifying your university email..."
      : "Verification token is missing from the link."
  );
  const calledRef = useRef(false);

  useEffect(() => {
    if (!token || calledRef.current) return;
    calledRef.current = true;

    authService
      .verifyEmail(token)
      .then((res) => {
        setStatus("success");
        setMessage(res.message || "Email verified! You can now sign in.");
      })
      .catch((err) => {
        const apiErr = err as ApiError;
        setStatus("error");
        setMessage(apiErr.message || "Invalid or expired verification link.");
      });
  }, [token]);

  return (
    <div className="space-y-4">
      {status === "loading" && (
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
          <Loader2 className="h-4 w-4 animate-spin text-[#0b3b6e]" />
          <span>{message}</span>
        </div>
      )}

      {status === "success" && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{message}</span>
          </div>
          <Link
            href={ROUTES.login}
            className="block w-full rounded-lg bg-[#0b3b6e] py-2.5 text-center text-sm font-semibold text-white shadow-sm transition hover:bg-[#082b52]"
          >
            Proceed to Login
          </Link>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{message}</span>
          </div>
          <Link
            href={ROUTES.login}
            className="block w-full rounded-lg bg-[#0b3b6e] py-2.5 text-center text-sm font-semibold text-white shadow-sm transition hover:bg-[#082b52]"
          >
            Back to Login
          </Link>
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <AuthSplitLayout
      title="Email Verification"
      subtitle="Activating your OUSL Lost & Found account."
      heroTitle="Verified Campus Access"
      heroSubtitle="University email verification protects item claims and keeps the OUSL community trusted."
    >
      <Suspense
        fallback={
          <div className="p-4 text-xs text-slate-500">
            Checking verification link...
          </div>
        }
      >
        <VerifyEmailContent />
      </Suspense>
    </AuthSplitLayout>
  );
}
