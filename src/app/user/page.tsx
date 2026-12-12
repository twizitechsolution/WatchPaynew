"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  Play,
  Square,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowDownToLine,
  Plus,
  ChevronRight,
  Gift,
} from "lucide-react";
import { formatINR, formatRelativeTime, maskAccountNumber } from "@/lib/format";
import { PosterModal } from "@/components/PosterModal";
import { DashboardChart } from "@/components/DashboardChart";

interface DashboardData {
  user: {
    uid: string;
    name: string;
    accountStatus: "ACTIVE" | "STOPPED";
    availableBalance: number;
    todayCommission: number;
    todayVolume: number;
    totalCommission: number;
    totalWithdraw: number;
    linkedAccountsCount: number;
    primaryBank?: {
      bankName: string;
      ifscCode: string;
      type: string;
    } | null;
  };
  linkedAccounts: {
    id: number;
    type: "SAVING" | "CURRENT" | "CORPORATE" | "UPI";
    status: "PENDING_ACTIVATION" | "INACTIVE" | "ACTIVE";
    holderName: string | null;
    bankName: string | null;
    accountNumber: string | null;
    ifscCode: string | null;
    upiApp: string | null;
    upiId: string | null;
  }[];
  recentTransactions: {
    id: number;
    type: string;
    title: string;
    amount: number;
    direction: "IN" | "OUT";
    createdAt: string;
  }[];
  analytics: { day: string; credit: number; debit: number }[];
}

function getAccountCardLogo(acc: {
  type: string;
  bankName?: string | null;
  ifscCode?: string | null;
  upiApp?: string | null;
}): string {
  if (acc.type === "UPI") {
    const app = (acc.upiApp || "").toLowerCase();
    if (app.includes("google") || app.includes("gpay")) return "/assets/img/upi/gpay.svg";
    if (app.includes("phonepe")) return "/assets/img/upi/phonepe.svg";
    if (app.includes("paytm")) return "/assets/img/banks/paytm-mark.jpg";
    if (app.includes("navi")) return "/assets/img/upi/navi.svg";
    if (app.includes("bhim")) return "/assets/img/upi/bhim.svg";
    if (app.includes("amazon")) return "/assets/img/upi/amazonpay.svg";
    if (app.includes("cred")) return "/assets/img/upi/cred.svg";
    if (app.includes("super")) return "/assets/img/upi/supermoney.svg";
    if (app.includes("whatsapp")) return "/assets/img/upi/whatsapp.svg";
    return "/assets/img/upi/upi-default.svg";
  }
  return getDynamicBankLogo({
    bankName: acc.bankName || "",
    ifscCode: acc.ifscCode || "",
    type: acc.type,
  }).src;
}

function getDynamicBankLogo(
  primaryBank?: { bankName: string; ifscCode: string; type: string } | null
): { src: string; label: string } {
  const bankName = (primaryBank?.bankName || "").toLowerCase();
  const ifsc = (primaryBank?.ifscCode || "").toUpperCase();

  if (bankName.includes("sbi") || bankName.includes("state bank") || ifsc.startsWith("SBIN")) {
    return { src: "/assets/img/banks/sbi.png", label: "State Bank of India" };
  }
  if (bankName.includes("standard chartered") || ifsc.startsWith("SCBL")) {
    return { src: "/assets/img/banks/standard-chartered.svg", label: "Standard Chartered" };
  }
  if (bankName.includes("bank of india") || bankName.includes("boi") || ifsc.startsWith("BKID")) {
    return { src: "/assets/img/banks/bank-of-india.svg", label: "Bank of India" };
  }
  if (bankName.includes("hdfc") || ifsc.startsWith("HDFC")) {
    return { src: "/assets/img/banks/hdfc.svg", label: "HDFC Bank" };
  }
  if (bankName.includes("icici") || ifsc.startsWith("ICIC")) {
    return { src: "/assets/img/banks/icici.svg", label: "ICICI Bank" };
  }
  if (bankName.includes("axis") || ifsc.startsWith("UTIB")) {
    return { src: "/assets/img/banks/axis.svg", label: "Axis Bank" };
  }
  return { src: "/assets/img/banks/sbi.png", label: "Linked Bank" };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hideBalance, setHideBalance] = useState(false);
  const [toggling, setToggling] = useState(false);

  async function loadDashboard() {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    const onLiveOrder = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          available_balance: number;
          today_commission: number;
          today_volume: number;
          total_commission: number;
          total_withdraw: number;
          recentTransactions?: DashboardData["recentTransactions"];
        }>
      ).detail;
      if (!detail) return;
      setData((prev) =>
        prev
          ? {
              ...prev,
              user: {
                ...prev.user,
                availableBalance: detail.available_balance,
                todayCommission: detail.today_commission,
                todayVolume: detail.today_volume,
                totalCommission: detail.total_commission,
                totalWithdraw: detail.total_withdraw,
              },
              recentTransactions: detail.recentTransactions || prev.recentTransactions,
            }
          : prev
      );
    };
    window.addEventListener("wp:live-order", onLiveOrder);
    return () => window.removeEventListener("wp:live-order", onLiveOrder);
  }, []);

  async function handleAccountAction(action: "run" | "stop") {
    setToggling(true);
    try {
      const res = await fetch("/api/dashboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (json.success && data) {
        setData({
          ...data,
          user: { ...data.user, accountStatus: json.accountStatus },
        });
        window.dispatchEvent(
          new CustomEvent("wp:account-status", {
            detail: { accountStatus: json.accountStatus },
          })
        );
      }
    } finally {
      setToggling(false);
    }
  }

  if (loading || !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-9 rounded-xl bg-slate-200" />
        <div className="h-44 rounded-[22px] bg-slate-200" />
        <div className="grid grid-cols-4 gap-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 rounded-2xl bg-slate-200" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 rounded-2xl bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  const { user, linkedAccounts = [], recentTransactions } = data;
  const isRunning = user.accountStatus === "ACTIVE";
  const bankLogo = getDynamicBankLogo(user.primaryBank);

  return (
    <div className="space-y-4 wp-animate-in">
      <PosterModal />

      {/* Notice Marquee */}
      <div className="rounded-2xl bg-white border border-[#ECEFF4] px-3 py-2 flex items-center gap-2.5 overflow-hidden shadow-[0_2px_8px_rgba(9,45,112,0.03)]">
        <span className="px-2 py-0.5 rounded-md bg-[#092D70] text-white text-[10px] font-bold tracking-wide shrink-0">
          NOTICE
        </span>
        <div className="flex-1 overflow-hidden text-xs text-[#7B8492] font-medium">
          <div className="wp-marquee-track">
            12% Commission on every approved transaction. Daily collection limits apply.
          </div>
        </div>
      </div>

      {/* Prominent Fintech Balance Card */}
      <div className="wp-fintech-card rounded-[22px] p-5 text-white min-h-[184px] flex flex-col justify-between">
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-blue-100/80">Available Balance</span>
              <button
                type="button"
                onClick={() => setHideBalance((h) => !h)}
                aria-label={hideBalance ? "Show balance" : "Hide balance"}
                className="text-blue-100/75 hover:text-white transition cursor-pointer"
              >
                {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="text-[28px] leading-tight font-bold tracking-tight mt-1.5 tabular-nums">
              {hideBalance ? "••••••" : formatINR(user.availableBalance)}
            </div>
          </div>

          <div className="w-11 h-11 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow-sm">
            <img
              src={bankLogo.src}
              alt={bankLogo.label}
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        <div className="relative z-10 flex items-end justify-between gap-3 pt-4 border-t border-white/15">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-blue-100/75">Today&apos;s Commission:</span>
              <span className="font-semibold text-emerald-300 tabular-nums">
                +{formatINR(user.todayCommission)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-blue-100/75">Today&apos;s Volume:</span>
              <span className="font-semibold text-white tabular-nums">
                {formatINR(user.todayVolume)}
              </span>
            </div>
          </div>

          <div
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide flex items-center gap-1.5 shrink-0 ${
              isRunning
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/35"
                : "bg-white/12 text-slate-200 border border-white/20"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isRunning ? "bg-emerald-400 animate-pulse" : "bg-slate-300"
              }`}
            />
            {isRunning ? "RUNNING" : "STOPPED"}
          </div>
        </div>
      </div>

      {/* 4 Tactile Quick Action Tiles (Pastel Icon Containers matching Reference) */}
      <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] p-3.5 grid grid-cols-4 gap-2">
        <button
          type="button"
          disabled={toggling || isRunning}
          onClick={() => handleAccountAction("run")}
          className="flex flex-col items-center gap-1.5 disabled:opacity-45 active:scale-95 transition cursor-pointer"
        >
          <span className="w-12 h-12 rounded-2xl bg-[#EAF3FF] text-[#0875D1] flex items-center justify-center">
            <Play className="w-5 h-5 fill-current" />
          </span>
          <span className="text-[11px] font-semibold text-[#303B4D]">Run Account</span>
        </button>

        <button
          type="button"
          disabled={toggling || !isRunning}
          onClick={() => handleAccountAction("stop")}
          className="flex flex-col items-center gap-1.5 disabled:opacity-45 active:scale-95 transition cursor-pointer"
        >
          <span className="w-12 h-12 rounded-2xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center">
            <Square className="w-4 h-4 fill-current" />
          </span>
          <span className="text-[11px] font-semibold text-[#303B4D]">Stop Account</span>
        </button>

        <Link
          href="/user/withdraw"
          className="flex flex-col items-center gap-1.5 active:scale-95 transition"
        >
          <span className="w-12 h-12 rounded-2xl bg-[#FFF2E7] text-[#F97316] flex items-center justify-center">
            <ArrowDownToLine className="w-5 h-5" />
          </span>
          <span className="text-[11px] font-semibold text-[#303B4D]">Withdraw</span>
        </Link>

        <Link
          href="/user/add-account"
          className="flex flex-col items-center gap-1.5 active:scale-95 transition"
        >
          <span className="w-12 h-12 rounded-2xl bg-[#EAF9F0] text-[#16A34A] flex items-center justify-center">
            <Plus className="w-5 h-5" />
          </span>
          <span className="text-[11px] font-semibold text-[#303B4D]">Add Acc</span>
        </Link>
      </div>

      {/* Compact My Linked Bank Cards Strip */}
      {linkedAccounts.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-sm font-bold text-[#303B4D]">My Linked Bank Cards</h2>
            <Link
              href="/user/accounts"
              className="text-xs font-semibold text-[#0875D1] hover:underline"
            >
              {linkedAccounts.length} Linked &rarr;
            </Link>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory">
            {linkedAccounts.map((acc) => {
              const isAccActive = acc.status === "ACTIVE";
              const isPending = acc.status === "PENDING_ACTIVATION";
              const href = isPending
                ? `/user/activate-account?account_id=${acc.id}`
                : "/user/accounts";
              return (
                <Link
                  key={acc.id}
                  href={href}
                  className={`snap-start shrink-0 w-[272px] rounded-2xl p-4 flex flex-col justify-between gap-3 transition active:scale-[0.99] ${
                    isAccActive
                      ? "wp-fintech-card text-white shadow-[0_6px_18px_rgba(9,45,112,0.18)]"
                      : "bg-white border border-[#ECEFF4] text-[#303B4D] shadow-[0_2px_10px_rgba(9,45,112,0.04)]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={getAccountCardLogo(acc)}
                        alt={acc.bankName || acc.upiApp || acc.type}
                        className="w-9 h-9 rounded-xl bg-white p-1 object-contain border border-[#ECEFF4] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate uppercase">
                          {acc.type === "UPI"
                            ? acc.upiApp || "UPI Account"
                            : acc.bankName || "Bank Account"}
                        </p>
                        <p
                          className={`text-[11px] truncate ${
                            isAccActive ? "text-white/75" : "text-[#7B8492]"
                          }`}
                        >
                          {acc.holderName || acc.upiId || "Verified Account"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        isAccActive
                          ? "bg-[#16A34A] text-white"
                          : isPending
                          ? "bg-[#FFF9DF] text-[#D97706]"
                          : "bg-[#F5F6FA] text-[#7B8492]"
                      }`}
                    >
                      {isAccActive ? "Active" : isPending ? "Pending" : "Inactive"}
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-2 pt-2 border-t border-current/10">
                    <div>
                      <p
                        className={`text-[9px] font-semibold uppercase tracking-wider ${
                          isAccActive ? "text-white/65" : "text-[#7B8492]"
                        }`}
                      >
                        {acc.type === "UPI" ? "UPI ID" : "Account Number"}
                      </p>
                      <p className="text-xs font-bold font-mono tracking-wider mt-0.5">
                        {acc.type === "UPI"
                          ? acc.upiId || "—"
                          : maskAccountNumber(acc.accountNumber)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-[9px] font-semibold uppercase tracking-wider ${
                          isAccActive ? "text-white/65" : "text-[#7B8492]"
                        }`}
                      >
                        {acc.ifscCode ? "IFSC" : "Type"}
                      </p>
                      <p className="text-[11px] font-bold font-mono mt-0.5">
                        {acc.ifscCode || acc.type}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* 2x2 KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="wp-card p-3.5 flex flex-col justify-between">
          <p className="text-[11px] font-medium text-[#7B8492]">Today&apos;s Commission</p>
          <p className="text-base font-bold text-[#16A34A] mt-1.5 tabular-nums">
            {formatINR(user.todayCommission)}
          </p>
        </div>

        <div className="wp-card p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <p className="text-[11px] font-medium text-[#7B8492]">Today&apos;s Volume</p>
            <Link
              href="/user/debit-history"
              className="text-[11px] font-semibold text-[#0875D1] hover:underline shrink-0"
            >
              Debits &rarr;
            </Link>
          </div>
          <p className="text-base font-bold text-[#092D70] mt-1.5 tabular-nums">
            {formatINR(user.todayVolume)}
          </p>
        </div>

        <div className="wp-card p-3.5 flex flex-col justify-between">
          <p className="text-[11px] font-medium text-[#7B8492]">Total Commission</p>
          <p className="text-base font-bold text-[#092D70] mt-1.5 tabular-nums">
            {formatINR(user.totalCommission)}
          </p>
        </div>

        <div className="wp-card p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <p className="text-[11px] font-medium text-[#7B8492]">Total Withdraw</p>
            <span className="px-1.5 py-0.5 rounded bg-[#F5F6FA] text-[#7B8492] text-[10px] font-semibold">
              Min ₹200
            </span>
          </div>
          <p className="text-base font-bold text-[#092D70] mt-1.5 tabular-nums">
            {formatINR(user.totalWithdraw)}
          </p>
        </div>
      </div>

      {/* Earnings Overview Donut Chart */}
      <DashboardChart
        totalCommission={user.totalCommission}
        totalWithdraw={user.totalWithdraw}
        todayVolume={user.todayVolume}
        todayCommission={user.todayCommission}
      />

      {/* Refer & Earn Compact Row */}
      <Link
        href="/user/referral"
        className="wp-card p-3.5 flex items-center justify-between gap-3 active:scale-[0.99] transition"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#FFF2E7] text-[#F97316] flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#303B4D]">Refer &amp; Earn</p>
            <p className="text-xs text-[#7B8492] truncate">
              Share your code &amp; earn 20% commission
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#B0B8C4] shrink-0" />
      </Link>

      {/* Latest Transactions Mobile List */}
      <div className="wp-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECEFF4] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#303B4D]">Latest Transactions</h2>
          <Link
            href="/user/transactions"
            className="text-xs font-semibold text-[#0875D1] hover:underline"
          >
            View All &rarr;
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <p className="text-xs text-[#7B8492] text-center py-6">No recent transactions yet.</p>
        ) : (
          <div className="divide-y divide-[#ECEFF4]">
            {recentTransactions.map((tx) => {
              const isIn = tx.direction === "IN";
              return (
                <div
                  key={tx.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#F5F6FA]/60 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isIn
                          ? "bg-[#EAF9F0] text-[#16A34A]"
                          : "bg-[#F5F6FA] text-[#7B8492]"
                      }`}
                    >
                      {isIn ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#303B4D] truncate">{tx.title}</p>
                      <p className="text-[11px] text-[#7B8492]">
                        {tx.type.toLowerCase()} &middot; {formatRelativeTime(tx.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div
                    className={`text-xs font-bold tabular-nums shrink-0 ${
                      isIn ? "text-[#16A34A]" : "text-[#303B4D]"
                    }`}
                  >
                    {isIn ? "+" : "-"}
                    {formatINR(tx.amount)}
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
