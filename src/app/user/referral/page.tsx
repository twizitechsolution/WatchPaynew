"use client";

import React, { useEffect, useState } from "react";
import { Copy, Share2, MessageCircle, Users, CheckCircle2, Clock } from "lucide-react";
import { formatShortDate, maskMobile } from "@/lib/format";
import { useToast } from "@/components/ToastProvider";

interface ReferralData {
  referralCode: string;
  stats: {
    totalReferrals: number;
    activatedCount: number;
    pendingCount: number;
  };
  referredUsers: {
    id: number;
    uid: string;
    name: string;
    mobile: string;
    isActivated: boolean;
    accountStatus: string;
    createdAt: string;
  }[];
}

export default function ReferralPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<ReferralData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/referrals", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setData(d);
      })
      .finally(() => setLoading(false));
  }, []);

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3001";
  const referralLink = data ? `${origin}/register?ref=${data.referralCode}` : "";

  function copyText(text: string, label: string) {
    navigator.clipboard?.writeText(text);
    showToast(`${label} copied`, "success");
  }

  async function handleShare() {
    if (!referralLink) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join WatchPay",
          text: `Use my referral code ${data?.referralCode} to join WatchPay.`,
          url: referralLink,
        });
        return;
      } catch {
        // fallback
      }
    }
    copyText(referralLink, "Referral link");
  }

  if (loading || !data) {
    return <div className="h-56 rounded-xl bg-slate-200 animate-pulse" />;
  }

  return (
    <div className="space-y-4 wp-animate-in">
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-10 rounded-b-[24px] text-white flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
            Partner Program
          </p>
          <h1 className="text-lg font-bold mt-0.5">Refer &amp; Earn</h1>
          <p className="text-xs text-white/80 mt-0.5">
            Earn 20% commission on every referred activation
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/25 text-white text-[11px] font-bold shrink-0">
          20%
        </span>
      </div>

      {/* Overlapping KPIs */}
      <div className="-mt-7 relative z-10 grid grid-cols-3 gap-2.5">
        <div className="wp-card p-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-[#64748B]">Total</p>
            <Users className="w-3.5 h-3.5 text-[#64748B]" />
          </div>
          <p className="text-lg font-bold text-[#0F172A] mt-1.5 tabular-nums">
            {data.stats.totalReferrals}
          </p>
        </div>

        <div className="wp-card p-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-[#64748B]">Activated</p>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
          </div>
          <p className="text-lg font-bold text-[#0F172A] mt-1.5 tabular-nums">
            {data.stats.activatedCount}
          </p>
        </div>

        <div className="wp-card p-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-[#64748B]">Pending</p>
            <Clock className="w-3.5 h-3.5 text-[#B45309]" />
          </div>
          <p className="text-lg font-bold text-[#0F172A] mt-1.5 tabular-nums">
            {data.stats.pendingCount}
          </p>
        </div>
      </div>

      {/* Share & Earn */}
      <div className="wp-card p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#0F172A]">Share &amp; Earn</h2>

        <div className="space-y-2.5">
          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Referral Code
              </p>
              <p className="text-sm font-bold text-[#0F172A] tracking-wider mt-0.5">
                {data.referralCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyText(data.referralCode, "Referral code")}
              className="h-8 px-3 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#0F172A] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>

          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Referral Link
              </p>
              <p className="text-xs text-[#0F172A] truncate mt-0.5">{referralLink}</p>
            </div>
            <button
              type="button"
              onClick={() => copyText(referralLink, "Referral link")}
              className="shrink-0 h-8 px-3 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#0F172A] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Join WatchPay using my referral link: ${referralLink}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="h-10 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp
          </a>
          <button
            type="button"
            onClick={handleShare}
            className="h-10 rounded-xl wp-fintech-card text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            Share Link
          </button>
        </div>
      </div>

      {/* Referred Users Mobile List */}
      <div className="wp-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#F1F5F9] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#0F172A]">
            Referred Users ({data.referredUsers.length})
          </h2>
        </div>

        {data.referredUsers.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#64748B]">No referred users yet.</p>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {data.referredUsers.map((u) => (
              <div key={u.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F172A] truncate">{u.name}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {maskMobile(u.mobile)} &middot; <span className="font-mono">{u.uid}</span>
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      u.isActivated
                        ? "bg-emerald-50 text-[#059669]"
                        : "bg-slate-100 text-[#64748B]"
                    }`}
                  >
                    {u.isActivated ? "Activated" : "Pending"}
                  </span>
                  <p className="text-[10px] text-[#64748B] mt-0.5">
                    {formatShortDate(u.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
