"use client";

import React, { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { formatRelativeTime } from "@/lib/format";
import { useToast } from "@/components/ToastProvider";

interface NotifItem {
  id: number;
  title: string;
  message: string;
  category: string;
  isRead: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const { showToast } = useToast();
  const [pushEnabled, setPushEnabled] = useState(false);
  const [notifications, setNotifications] = useState<NotifItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/notifications", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setPushEnabled(d.pushEnabled);
          setNotifications(d.notifications);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function togglePush() {
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_push" }),
    });
    const d = await res.json();
    if (d.success) {
      setPushEnabled(d.pushEnabled);
      showToast(
        d.pushEnabled ? "Device push alerts enabled" : "Device push alerts disabled",
        "success"
      );
    }
  }

  async function markAllRead() {
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_all_read" }),
    });
    const d = await res.json();
    if (d.success) {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      showToast("All notifications marked as read", "info");
    }
  }

  return (
    <div className="space-y-4 wp-animate-in">
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-6 rounded-b-[24px] text-white flex items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Notifications</h1>
          <p className="text-xs text-white/80 mt-0.5">Account activity &amp; settlement alerts</p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/25 text-white text-[11px] font-semibold">
          Live Updates
        </span>
      </div>

      {/* Device Push Alerts Card */}
      <div className="wp-card p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <p className="font-semibold text-[#0F172A] text-sm">Device Push Alerts</p>
            <p className="text-xs text-[#64748B]">
              {pushEnabled ? "Instant alerts active on this device" : "Enable browser push notifications"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={togglePush}
          aria-label="Toggle push alerts"
          className={`w-11 h-6 rounded-full transition p-0.5 cursor-pointer ${
            pushEnabled ? "bg-[#0875D1]" : "bg-[#CBD5E1]"
          }`}
        >
          <div
            className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
              pushEnabled ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      {/* Recent Activity */}
      <div className="wp-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#F1F5F9] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#0F172A]">
            Recent Activity ({notifications.length})
          </h2>
          <button
            type="button"
            onClick={markAllRead}
            className="text-xs font-medium text-[#1D4ED8] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </button>
        </div>

        {loading ? (
          <div className="p-6 h-32 bg-slate-100 animate-pulse" />
        ) : notifications.length === 0 ? (
          <p className="text-xs text-[#64748B] text-center py-8">No notifications yet.</p>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`px-5 py-3.5 transition ${
                  n.isRead ? "bg-white" : "bg-[#EFF6FF]/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0F172A]">{n.title}</p>
                  <span className="text-[11px] text-[#64748B]">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-[#475569] mt-1">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
