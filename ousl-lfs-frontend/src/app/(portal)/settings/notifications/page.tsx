"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCircle2, CheckCheck, AlertCircle } from "lucide-react";
import { claimService } from "@/services/claimService";
import type { ApiError } from "@/types/api";
import type {
  InAppNotification,
  NotificationChannel,
  NotificationFrequency,
  NotificationPreferences,
} from "@/types/notification";

export default function NotificationSettingsPage() {
  const router = useRouter();
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    channels: ["EMAIL"],
    frequency: "IMMEDIATE",
    quietHoursStart: "22:00",
    quietHoursEnd: "07:00",
    mutedTemporarily: false,
  });
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      claimService.getNotificationPreferences(),
      claimService.getNotifications(),
    ])
      .then(([prefsRes, notifRes]) => {
        if (!active) return;
        if (prefsRes.data) setPrefs(prefsRes.data);
        setNotifications(notifRes.data || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const toggleChannel = (channel: NotificationChannel) => {
    setPrefs((prev) => {
      const exists = prev.channels.includes(channel);
      const next = exists
        ? prev.channels.filter((c) => c !== channel)
        : [...prev.channels, channel];
      return { ...prev, channels: next.length ? next : ["EMAIL"] };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await claimService.updateNotificationPreferences(prefs);
      setPrefs(res.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError((err as ApiError).message);
    }
  };

  const handleOpenNotif = async (n: InAppNotification) => {
    if (!n.read) {
      try {
        await claimService.markNotificationRead(n.id);
        setNotifications((prev) =>
          prev.map((item) => (item.id === n.id ? { ...item, read: true } : item))
        );
      } catch {}
    }
    if (n.link && n.link !== "/settings/notifications") {
      router.push(n.link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await claimService.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {}
  };

  return (
    <div className="mx-auto max-w-4xl grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Recent Notifications Inbox */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Recent Notifications
            </h2>
            <p className="text-xs text-slate-500">
              Match suggestions, claim verification updates, and campus notices.
            </p>
          </div>
          {notifications.some((n) => !n.read) && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#0b3b6e] hover:bg-slate-50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-8 text-center text-xs text-slate-500">
            No notifications yet.
          </p>
        ) : (
          <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleOpenNotif(n)}
                className={`cursor-pointer rounded-xl border p-3.5 transition ${
                  n.read
                    ? "border-slate-200 bg-white hover:bg-slate-50"
                    : "border-blue-200 bg-blue-50/60 hover:bg-blue-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="font-semibold uppercase text-[#0b3b6e]">
                    {n.type}
                  </span>
                  <span>{new Date(n.createdAt).toLocaleString()}</span>
                </div>
                <p className="mt-1 text-xs font-bold text-slate-900">
                  {n.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Communication Preferences Form (FR22) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
        <div className="flex items-center gap-2.5">
          <Bell className="h-5 w-5 text-[#0b3b6e]" />
          <h1 className="text-lg font-bold text-slate-900">
            Communication Preferences
          </h1>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Configure how and when you receive match alerts and claim notifications.
        </p>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {saved && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Notification preferences saved.
          </div>
        )}

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Delivery Channels
            </label>
            <div className="flex gap-3">
              {(["EMAIL", "SMS"] as NotificationChannel[]).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => toggleChannel(ch)}
                  className={`rounded-lg border px-4 py-2 text-xs font-semibold transition ${
                    prefs.channels.includes(ch)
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
              Alert Frequency
            </label>
            <select
              value={prefs.frequency}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  frequency: e.target.value as NotificationFrequency,
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800"
            >
              <option value="IMMEDIATE">Immediate Alerts</option>
              <option value="DAILY">Daily Digest</option>
              <option value="WEEKLY">Weekly Summary</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Quiet Hours Start
              </label>
              <input
                type="time"
                value={prefs.quietHoursStart || ""}
                onChange={(e) =>
                  setPrefs({ ...prefs, quietHoursStart: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Quiet Hours End
              </label>
              <input
                type="time"
                value={prefs.quietHoursEnd || ""}
                onChange={(e) =>
                  setPrefs({ ...prefs, quietHoursEnd: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={prefs.mutedTemporarily}
              onChange={(e) =>
                setPrefs({ ...prefs, mutedTemporarily: e.target.checked })
              }
              className="h-4 w-4 rounded border-slate-300 text-[#0b3b6e]"
            />
            Temporarily mute all non-urgent notifications
          </label>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#0b3b6e] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#082b52]"
          >
            Save Preferences
          </button>
        </form>
      </section>
    </div>
  );
}
