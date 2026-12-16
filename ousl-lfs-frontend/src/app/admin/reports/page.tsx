"use client";

import { useEffect, useState } from "react";
import { Download, CheckCircle2, AlertCircle } from "lucide-react";
import { adminService, type AdminStats } from "@/services/adminService";
import type { ApiError } from "@/types/api";

export default function AdminReportsPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [period, setPeriod] = useState<"DAILY" | "WEEKLY" | "MONTHLY">(
    "MONTHLY"
  );
  const [format, setFormat] = useState<"CSV" | "PDF">("CSV");
  const [dateFrom, setDateFrom] = useState("2026-01-01");
  const [dateTo, setDateTo] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        setDateTo((prev) => prev || new Date().toISOString().slice(0, 10));
      }
      try {
        const res = await adminService.getStats();
        if (active) setStats(res.data);
      } catch {
        // Handled by empty KPI state
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleExport = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    setIsExporting(true);

    try {
      const blob = await adminService.exportReport({
        period,
        format,
        dateFrom,
        dateTo,
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ousl-lfs-${period.toLowerCase()}-report.${format.toLowerCase()}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setNotice(`${period} ${format} report downloaded (${dateFrom} to ${dateTo}).`);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setIsExporting(false);
    }
  };

  const kpis = [
    {
      label: "Total Lost Reports",
      value: stats ? String(stats.lostTotal) : "—",
      sub: stats ? `${stats.lostActive} currently active` : "Loading...",
    },
    {
      label: "Total Found Logged",
      value: stats ? String(stats.foundTotal) : "—",
      sub: stats ? `${stats.foundAvailable} available in custody` : "Loading...",
    },
    {
      label: "Recovery Rate",
      value: stats ? `${stats.recoveryRate}%` : "—",
      sub: stats ? `${stats.claimsCollected} items collected` : "Loading...",
    },
    {
      label: "Avg. Resolution Time",
      value: stats ? `${stats.avgResolutionHours} hrs` : "—",
      sub: stats ? `${stats.claimsPending} claims pending` : "Loading...",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Administrative Analytics &amp; Reports
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor item recovery rates, category trends, and export periodic performance reports.
        </p>
      </div>

      {/* Live KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            <p className="mt-2 text-2xl font-extrabold text-[#0b3b6e]">
              {kpi.value}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {notice}
        </div>
      )}

      {/* Report Export Form */}
      <form
        onSubmit={handleExport}
        className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <h2 className="text-base font-bold text-slate-900">
          Generate &amp; Export Report
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Report Period
            </label>
            <select
              value={period}
              onChange={(e) =>
                setPeriod(e.target.value as "DAILY" | "WEEKLY" | "MONTHLY")
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800"
            >
              <option value="DAILY">Daily Activity Report</option>
              <option value="WEEKLY">Weekly Summary Report</option>
              <option value="MONTHLY">Monthly Performance Report</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Export Format
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as "CSV" | "PDF")}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800"
            >
              <option value="CSV">CSV Spreadsheet</option>
              <option value="PDF">PDF Document</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              From Date
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              To Date
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isExporting}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0b3b6e] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#082b52] disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {isExporting ? "Generating..." : "Download Report"}
        </button>
      </form>
    </div>
  );
}
