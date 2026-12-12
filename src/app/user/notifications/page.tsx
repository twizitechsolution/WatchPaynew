"use client";

import React, { useEffect, useState } from "react";
import { Bell, CheckCheck, ChevronDown, ArrowDownLeft, ShieldCheck } from "lucide-react";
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
  const [expandedId, setExpandedId] = useState<number | null>(null);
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
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-11 rounded-b-[24px] text-white flex items-start justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Notifications</h1>
          <p className="text-xs text-white/80 mt-0.5">Account activity &amp; settlement alerts</p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/25 text-white text-[11px] font-bold shrink-0">
          Live Updates
        </span>
      </div>

      {/* Overlapping Device Push Alerts Card */}
      <div className="-mt-7 relative z-10 bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_6px_20px_rgba(7,25,64,0.08)] p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EAF3FF] text-[#0875D1] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-[#303B4D] text-sm">Device Push Alerts</p>
            <p className="text-xs text-[#7B8492]">
              {pushEnabled ? "Instant alerts active on this device" : "Enable browser push notifications"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={togglePush}
          aria-label="Toggle push alerts"
          className={`w-12 h-6 rounded-full transition p-0.5 cursor-pointer shrink-0 ${
            pushEnabled ? "bg-[#0875D1]" : "bg-[#CBD5E1]"
          }`}
        >
          <div
            className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
              pushEnabled ? "translate-x-6" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      {/* Recent Activity (Click-to-open individual notifications) */}
      <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECEFF4] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#303B4D]">
            Recent Activity ({notifications.length})
          </h2>
          <button
            type="button"
            onClick={markAllRead}
            className="text-xs font-bold text-[#0875D1] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </button>
        </div>

        {loading ? (
          <div className="p-4 space-y-3 animate-pulse">
            <div className="h-12 rounded-xl bg-slate-200" />
            <div className="h-12 rounded-xl bg-slate-200" />
          </div>
        ) : notifications.length === 0 ? (
          <p className="text-xs text-[#7B8492] text-center py-8">No notifications yet.</p>
        ) : (
          <div className="divide-y divide-[#ECEFF4]">
            {notifications.map((n) => {
              const isOpen = expandedId === n.id;
              const isCredit = n.category === "COMMISSION" || n.category === "CREDIT";
              return (
                <div
                  key={n.id}
                  className={`transition ${n.isRead ? "bg-white" : "bg-[#EAF3FF]/35"}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedId((prev) => (prev === n.id ? null : n.id));
                      if (!n.isRead) {
                        setNotifications((prev) =>
                          prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item))
                        );
                      }
                    }}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F5F6FA]/60 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isCredit
                            ? "bg-[#EAF9F0] text-[#16A34A]"
                            : "bg-[#EAF3FF] text-[#0875D1]"
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <ShieldCheck className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {!n.isRead && (
                            <span className="w-2 h-2 rounded-full bg-[#0875D1] shrink-0" />
                          )}
                          <p className="text-xs font-bold text-[#303B4D] truncate">{n.title}</p>
                        </div>
                        <p className="text-[11px] text-[#7B8492] mt-0.5">
                          {formatRelativeTime(n.createdAt)}
                        </p>
                      </div>
                    </div>

                    <ChevronDown
                      className={`w-4 h-4 text-[#7B8492] shrink-0 transition-transform ${
                        isOpen ? "rotate-180 text-[#0875D1]" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-3.5 pt-0.5 pl-[68px]">
                      <div className="p-3 rounded-xl bg-[#F5F6FA] border border-[#ECEFF4] space-y-1.5">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-white border border-[#ECEFF4] text-[10px] font-bold text-[#0875D1] uppercase">
                          {n.category}
                        </span>
                        <p className="text-xs text-[#303B4D] leading-relaxed">{n.message}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
