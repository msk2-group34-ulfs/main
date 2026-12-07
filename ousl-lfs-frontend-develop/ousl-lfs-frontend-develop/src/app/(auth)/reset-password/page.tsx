"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Lock, AlertCircle, CheckCircle2, ArrowLeft } from "lucide-react";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { ROUTES } from "@/constants/routes";
import { authService } from "@/services/authService";
import { validatePasswordStrength } from "@/utils/validators";
import type { ApiError } from "@/types/api";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!token) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Reset token is missing or invalid. Please request a new password reset link.</span>
        </div>
        <Link
          href={ROUTES.forgotPassword}
          className="block w-full rounded-lg bg-[#0b3b6e] py-2.5 text-center text-sm font-semibold text-white hover:bg-[#082b52]"
        >
          Request New Reset Link
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const check = validatePasswordStrength(newPassword);
    if (!check.isValid) {
      setErrorMessage(`Password must include: ${check.errors.join(", ")}.`);
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await authService.resetPassword(token, newPassword);
      setSuccessMessage(
        res.message || "Your password has been updated. You may now sign in."
      );
    } catch (err) {
      const apiErr = err as ApiError;
      setErrorMessage(apiErr.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {errorMessage && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <Link
            href={ROUTES.login}
            className="block w-full rounded-lg bg-[#0b3b6e] py-2.5 text-center text-sm font-semibold text-white hover:bg-[#082b52]"
          >
            Go to Login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New Password (8+ chars, mixed case, number, symbol)"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm New Password"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b3b6e] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-[#0b3b6e] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#082b52] disabled:opacity-60"
          >
            {isSubmitting ? "Updating Password..." : "Set New Password"}
          </button>
        </form>
      )}

      <div className="mt-6 text-center">
        <Link
          href={ROUTES.login}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b3b6e] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Login
        </Link>
      </div>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthSplitLayout
      title="Set New Password"
      subtitle="Enter a strong new password for your OUSL account."
      heroTitle="Secure Account Reset"
      heroSubtitle="Your previous password will be invalidated immediately once your new password is saved."
    >
      <Suspense fallback={<div className="p-4 text-xs text-slate-500">Loading reset form...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthSplitLayout>
  );
}
