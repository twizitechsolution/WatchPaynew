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
    return <div className="h-56 rounded-2xl bg-slate-200 animate-pulse" />;
  }

  return (
    <div className="space-y-4 wp-animate-in">
      {/* Metallic Navy Partner Header Banner (Synced with Home) */}
      <div className="-mx-4 -mt-4 relative overflow-hidden wp-fintech-card px-5 pt-5 pb-12 rounded-b-[26px] text-white">
        <img
          src="/assets/img/cards/atm-navy.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#071940]/45 via-transparent to-[#040D24]/60 pointer-events-none"
        />
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/assets/img/icons/shortcut-team.jpg"
              alt="Refer & Earn"
              className="w-11 h-11 rounded-2xl object-cover border border-white/25 shrink-0 shadow-xs"
            />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-100/80">
                Partner Program
              </p>
              <h1 className="text-lg font-bold tracking-tight">Refer &amp; Earn</h1>
              <p className="text-xs text-white/80">Earn 20% commission per activation</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#16A34A] border border-emerald-300/40 text-white text-[11px] font-bold shrink-0">
            20% BONUS
          </span>
        </div>
      </div>

      {/* Overlapping 3-Column KPIs */}
      <div className="-mt-7 relative z-10 grid grid-cols-3 gap-2.5">
        <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_6px_20px_rgba(7,25,64,0.08)] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#7B8492]">Total</span>
            <span className="w-7 h-7 rounded-lg bg-[#EAF3FF] text-[#0875D1] flex items-center justify-center">
              <Users className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xl font-bold text-[#071940] mt-1.5 tabular-nums">
            {data.stats.totalReferrals}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_6px_20px_rgba(7,25,64,0.08)] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#7B8492]">Active</span>
            <span className="w-7 h-7 rounded-lg bg-[#EAF9F0] text-[#16A34A] flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xl font-bold text-[#16A34A] mt-1.5 tabular-nums">
            {data.stats.activatedCount}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_6px_20px_rgba(7,25,64,0.08)] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#7B8492]">Pending</span>
            <span className="w-7 h-7 rounded-lg bg-[#FFF9DF] text-[#D97706] flex items-center justify-center">
              <Clock className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xl font-bold text-[#D97706] mt-1.5 tabular-nums">
            {data.stats.pendingCount}
          </p>
        </div>
      </div>

      {/* Share & Earn Card */}
      <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#303B4D]">Share &amp; Earn</h2>

        <div className="space-y-2.5">
          <div className="p-3 rounded-xl bg-[#F5F6FA] border border-[#ECEFF4] flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#7B8492]">
                Referral Code
              </p>
              <p className="text-base font-extrabold text-[#071940] tracking-widest font-mono mt-0.5">
                {data.referralCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyText(data.referralCode, "Referral code")}
              className="h-9 px-3.5 rounded-xl bg-white border border-[#ECEFF4] hover:border-[#0875D1] text-[#071940] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Copy className="w-3.5 h-3.5 text-[#0875D1]" />
              Copy
            </button>
          </div>

          <div className="p-3 rounded-xl bg-[#F5F6FA] border border-[#ECEFF4] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#7B8492]">
                Referral Link
              </p>
              <p className="text-xs text-[#303B4D] font-medium truncate mt-0.5">{referralLink}</p>
            </div>
            <button
              type="button"
              onClick={() => copyText(referralLink, "Referral link")}
              className="shrink-0 h-9 px-3.5 rounded-xl bg-white border border-[#ECEFF4] hover:border-[#0875D1] text-[#071940] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Copy className="w-3.5 h-3.5 text-[#0875D1]" />
              Copy
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Join WatchPay using my referral link: ${referralLink}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="h-11 rounded-xl bg-[#16A34A] hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp
          </a>
          <button
            type="button"
            onClick={handleShare}
            className="h-11 rounded-xl wp-fintech-card text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Share2 className="w-4 h-4" />
            Share Link
          </button>
        </div>
      </div>

      {/* Referred Users List */}
      <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECEFF4] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#303B4D]">
            Referred Users ({data.referredUsers.length})
          </h2>
          <span className="text-[11px] font-semibold text-[#0875D1]">Team Ledger</span>
        </div>

        {data.referredUsers.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#7B8492]">No referred users yet.</p>
        ) : (
          <div className="divide-y divide-[#ECEFF4]">
            {data.referredUsers.map((u) => {
              const initials = u.name
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              return (
                <div
                  key={u.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F5F6FA]/60 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                        u.isActivated
                          ? "bg-[#EAF9F0] text-[#16A34A]"
                          : "bg-[#EAF3FF] text-[#0875D1]"
                      }`}
                    >
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#303B4D] truncate">{u.name}</p>
                      <p className="text-[11px] text-[#7B8492] mt-0.5">
                        {maskMobile(u.mobile)} &middot;{" "}
                        <span className="px-1.5 py-0.5 rounded bg-[#F5F6FA] font-mono text-[10px]">
                          {u.uid}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        u.isActivated
                          ? "bg-[#EAF9F0] text-[#16A34A]"
                          : "bg-[#FFF9DF] text-[#D97706]"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          u.isActivated ? "bg-[#16A34A]" : "bg-[#D97706]"
                        }`}
                      />
                      {u.isActivated ? "Activated" : "Pending"}
                    </span>
                    <p className="text-[10px] text-[#7B8492] mt-1">
                      {formatShortDate(u.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
