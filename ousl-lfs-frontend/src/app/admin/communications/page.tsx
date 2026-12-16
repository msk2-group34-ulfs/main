"use client";

import { useState } from "react";
import { Send, CheckCircle2, AlertCircle } from "lucide-react";
import { adminService } from "@/services/adminService";
import type { ApiError } from "@/types/api";
import type {
  BulkCommunicationPayload,
  NotificationChannel,
} from "@/types/notification";

export default function AdminCommunicationsPage() {
  const [targetGroup, setTargetGroup] =
    useState<BulkCommunicationPayload["targetGroup"]>("ALL_USERS");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [channels, setChannels] = useState<NotificationChannel[]>(["EMAIL"]);
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const toggleChannel = (ch: NotificationChannel) => {
    setChannels((prev) => {
      const next = prev.includes(ch)
        ? prev.filter((c) => c !== ch)
        : [...prev, ch];
      return next.length ? next : ["EMAIL"];
    });
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    setSentNotice(null);
    setError(null);

    try {
      const res = await adminService.sendBulkCommunication({
        targetGroup,
        subject: subject.trim(),
        message: message.trim(),
        channels,
      });
      setSentNotice(
        `Broadcast delivered to ${res.data.queuedCount} active user(s) via ${channels.join(" & ")}.`
      );
      setSubject("");
      setMessage("");
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Bulk Announcements &amp; Reminders
        </h1>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          Send system-wide notices or unclaimed item reminders across OUSL centers.
        </p>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {sentNotice && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>{sentNotice}</span>
          </div>
        )}

        <form onSubmit={handleSend} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Target Audience *
            </label>
            <select
              value={targetGroup}
              onChange={(e) =>
                setTargetGroup(
                  e.target.value as BulkCommunicationPayload["targetGroup"]
                )
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800"
            >
              <option value="ALL_USERS">
                All Registered Users (Students &amp; Staff)
              </option>
              <option value="STUDENTS">Students Only</option>
              <option value="STAFF">Academic &amp; Administrative Staff</option>
              <option value="UNCLAIMED_HOLDERS">
                Users with Unclaimed / Pending Items
              </option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Delivery Channels *
            </label>
            <div className="flex gap-3">
              {(["EMAIL", "SMS"] as NotificationChannel[]).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => toggleChannel(ch)}
                  className={`rounded-lg border px-4 py-2 text-xs font-semibold transition ${
                    channels.includes(ch)
                      ? "border-[#0b3b6e] bg-[#0b3b6e] text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Subject *
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Reminder: Unclaimed Exam Hall Items at Nawala Main Campus"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Message Content *
            </label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write announcement details..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800"
            />
          </div>

          <button
            type="submit"
            disabled={isSending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0b3b6e] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#082b52] disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {isSending ? "Dispatching..." : "Send Bulk Communication"}
          </button>
        </form>
      </div>
    </div>
  );
}
