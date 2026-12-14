"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  TrendingUp,
  Activity,
  Award,
  Wallet,
  AlertCircle,
  ArrowLeftRight,
} from "lucide-react";
import { formatDateTime, formatINR } from "@/lib/format";
import { PosterModal } from "@/components/PosterModal";
import { DashboardChart } from "@/components/DashboardChart";
import { BankAtmCard } from "@/components/BankAtmCard";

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
    orderAmount?: number | null;
    commissionRate?: number | null;
    direction: "IN" | "OUT";
    status?: string;
    createdAt: string;
  }[];
  analytics: { day: string; credit: number; debit: number }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hideBalance, setHideBalance] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [activationError, setActivationError] = useState<string | null>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  function scrollCards(direction: "left" | "right") {
    if (!cardsRef.current) return;
    const offset = direction === "left" ? -310 : 310;
    cardsRef.current.scrollBy({ left: offset, behavior: "smooth" });
  }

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
      if (!res.ok || !json.success) {
        setActivationError(json.message || "Please activate your account first");
        return;
      }
      if (json.success && data) {
        setData({
          ...data,
          user: {
            ...data.user,
            accountStatus: json.accountStatus,
            availableBalance:
              typeof json.available_balance === "number"
                ? json.available_balance
                : data.user.availableBalance,
          },
          recentTransactions: json.recentTransactions || data.recentTransactions,
        });
        window.dispatchEvent(
          new CustomEvent("wp:account-status", {
            detail: {
              accountStatus: json.accountStatus,
              settlementDebits: json.settlementDebits || [],
            },
          })
        );
        if (json.settlementDebits?.length > 0) {
          window.dispatchEvent(new CustomEvent("wp:live-order", { detail: json }));
        }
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

      {/* Prominent Metallic Fintech Balance Card (Synced with Active ATM Card) */}
      <div className="relative overflow-hidden wp-fintech-card rounded-[22px] p-5 text-white min-h-[188px] flex flex-col justify-between shadow-[0_10px_28px_rgba(7,25,64,0.22)] border border-white/15">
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

          <div className="px-3 py-1.5 rounded-xl bg-white/12 border border-white/20 flex items-center gap-1.5 shrink-0 backdrop-blur-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-300" />
            <span className="text-[10px] font-bold tracking-wider uppercase text-white">
              1XPay Vault
            </span>
          </div>
        </div>

        <div className="relative z-10 flex items-end justify-between gap-3 pt-3.5 mt-2 border-t border-white/15">
          <div className="grid grid-cols-2 gap-4 flex-1">
            <div>
              <span className="block text-[10px] font-medium uppercase tracking-wider text-blue-100/70">
                Today&apos;s Comm
              </span>
              <span className="text-xs font-bold text-emerald-300 tabular-nums mt-0.5 block">
                +{formatINR(user.todayCommission)}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-medium uppercase tracking-wider text-blue-100/70">
                Today&apos;s Vol
              </span>
              <span className="text-xs font-bold text-white tabular-nums mt-0.5 block">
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

      {/* 4 Tactile Quick Action Tiles (Generated Realistic Banking Icons) */}
      <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] p-3.5 grid grid-cols-4 gap-2">
        <button
          type="button"
          disabled={toggling || isRunning}
          onClick={() => handleAccountAction("run")}
          className="flex flex-col items-center gap-1.5 disabled:opacity-45 active:scale-95 transition cursor-pointer"
        >
          <img
            src="/assets/img/icons/action-run.jpg"
            alt="Run Account"
            className="w-12 h-12 rounded-2xl object-cover border border-[#ECEFF4] shadow-2xs"
          />
          <span className="text-[11px] font-semibold text-[#303B4D]">Run Account</span>
        </button>

        <button
          type="button"
          disabled={toggling || !isRunning}
          onClick={() => handleAccountAction("stop")}
          className="flex flex-col items-center gap-1.5 disabled:opacity-45 active:scale-95 transition cursor-pointer"
        >
          <img
            src="/assets/img/icons/action-stop.jpg"
            alt="Stop Account"
            className="w-12 h-12 rounded-2xl object-cover border border-[#ECEFF4] shadow-2xs"
          />
          <span className="text-[11px] font-semibold text-[#303B4D]">Stop Account</span>
        </button>

        <Link
          href="/user/withdraw"
          className="flex flex-col items-center gap-1.5 active:scale-95 transition"
        >
          <img
            src="/assets/img/icons/action-withdraw.jpg"
            alt="Withdraw"
            className="w-12 h-12 rounded-2xl object-cover border border-[#ECEFF4] shadow-2xs"
          />
          <span className="text-[11px] font-semibold text-[#303B4D]">Withdraw</span>
        </Link>

        <Link
          href="/user/add-account"
          className="flex flex-col items-center gap-1.5 active:scale-95 transition"
        >
          <img
            src="/assets/img/icons/action-add.jpg"
            alt="Add Acc"
            className="w-12 h-12 rounded-2xl object-cover border border-[#ECEFF4] shadow-2xs"
          />
          <span className="text-[11px] font-semibold text-[#303B4D]">Add Acc</span>
        </Link>
      </div>

      {/* Physical ATM Cards Strip with Arrow Navigation */}
      {linkedAccounts.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-sm font-bold text-[#303B4D] truncate">My Linked Bank Cards</h2>
              <Link
                href="/user/accounts"
                className="text-xs font-semibold text-[#0875D1] hover:underline shrink-0"
              >
                {linkedAccounts.length} Linked &rarr;
              </Link>
            </div>

            {linkedAccounts.length > 1 && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollCards("left")}
                  aria-label="Previous card"
                  className="w-7 h-7 rounded-full bg-white border border-[#ECEFF4] text-[#303B4D] hover:bg-[#EAF3FF] hover:text-[#0875D1] flex items-center justify-center shadow-2xs active:scale-95 transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCards("right")}
                  aria-label="Next card"
                  className="w-7 h-7 rounded-full bg-white border border-[#ECEFF4] text-[#303B4D] hover:bg-[#EAF3FF] hover:text-[#0875D1] flex items-center justify-center shadow-2xs active:scale-95 transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div
            ref={cardsRef}
            className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory"
          >
            {linkedAccounts.map((acc) => {
              const isPending = acc.status === "PENDING_ACTIVATION";
              const href = isPending
                ? `/user/activate-account?account_id=${acc.id}`
                : "/user/accounts";
              return (
                <Link
                  key={acc.id}
                  href={href}
                  className="snap-start shrink-0 w-[304px] block active:scale-[0.99] transition"
                >
                  <BankAtmCard account={acc} fallbackHolder={user.name} compact />
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* 2x2 Banking KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="w-8 h-8 rounded-xl bg-[#EAF9F0] text-[#16A34A] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#EAF9F0] text-[#16A34A] text-[10px] font-bold">
              +12% - 15%
            </span>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#7B8492]">Today&apos;s Commission</p>
            <p className="text-base font-bold text-[#16A34A] mt-0.5 tabular-nums">
              {formatINR(user.todayCommission)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="w-8 h-8 rounded-xl bg-[#EAF3FF] text-[#0875D1] flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </span>
            <Link
              href="/user/debit-history"
              className="text-[11px] font-bold text-[#0875D1] hover:underline shrink-0"
            >
              Debits &rarr;
            </Link>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#7B8492]">Today&apos;s Volume</p>
            <p className="text-base font-bold text-[#071940] mt-0.5 tabular-nums">
              {formatINR(user.todayVolume)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="w-8 h-8 rounded-xl bg-[#F4ECFF] text-[#7C3AED] flex items-center justify-center">
              <Award className="w-4 h-4" />
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#F5F6FA] text-[#7B8492] text-[10px] font-semibold">
              Lifetime
            </span>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#7B8492]">Total Commission</p>
            <p className="text-base font-bold text-[#071940] mt-0.5 tabular-nums">
              {formatINR(user.totalCommission)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="w-8 h-8 rounded-xl bg-[#FFF2E7] text-[#F97316] flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#FFF2E7] text-[#D97706] text-[10px] font-bold">
              Min ₹200
            </span>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#7B8492]">Total Withdraw</p>
            <p className="text-base font-bold text-[#071940] mt-0.5 tabular-nums">
              {formatINR(user.totalWithdraw)}
            </p>
          </div>
        </div>
      </div>

      {/* Earnings Overview Donut Chart */}
      <DashboardChart
        totalCommission={user.totalCommission}
        totalWithdraw={user.totalWithdraw}
        todayVolume={user.todayVolume}
        todayCommission={user.todayCommission}
      />

      {/* Refer & Earn Compact Banner */}
      <Link
        href="/user/referral"
        className="wp-fintech-card rounded-2xl p-4 flex items-center justify-between gap-3 text-white shadow-[0_6px_18px_rgba(7,25,64,0.16)] active:scale-[0.99] transition"
      >
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/assets/img/icons/shortcut-team.jpg"
            alt="Refer & Earn"
            className="w-11 h-11 rounded-xl object-cover border border-white/20 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold">Refer &amp; Earn</p>
              <span className="px-2 py-0.5 rounded-full bg-[#16A34A] text-white text-[10px] font-bold">
                20% BONUS
              </span>
            </div>
            <p className="text-xs text-white/80 truncate mt-0.5">
              Invite partners &amp; earn on every activation
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-white/80 shrink-0" />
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
              const grossAmount = isIn ? tx.orderAmount || tx.amount : tx.amount;
              return (
                <div
                  key={tx.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#F5F6FA]/60 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        isIn ? "bg-[#EAF9F0] text-[#16A34A]" : "bg-[#FEF2F2] text-[#DC2626]"
                      }`}
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="text-xs font-bold text-[#071940] truncate">{tx.title}</p>
                        {tx.status && tx.status !== "COMPLETED" && (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${
                              tx.status === "PENDING"
                                ? "bg-[#FEF3C7] text-[#D97706]"
                                : "bg-[#FEF2F2] text-[#DC2626]"
                            }`}
                          >
                            {tx.status}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#7B8492] mt-0.5">
                        {formatDateTime(tx.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-bold tabular-nums ${
                        isIn ? "text-[#16A34A]" : "text-[#DC2626]"
                      }`}
                    >
                      {isIn ? "+" : "-"} {formatINR(grossAmount)}
                    </p>
                    <p
                      className={`text-[10.5px] font-semibold tabular-nums mt-0.5 ${
                        isIn ? "text-[#D97706]" : "text-[#B45309]"
                      }`}
                    >
                      {isIn ? `Earned: ${formatINR(tx.amount)}` : "Debited / Sent"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {activationError &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4 pointer-events-auto">
            <div className="w-full max-w-[330px] rounded-3xl bg-white border border-[#E2E8F0] shadow-[0_18px_48px_rgba(7,25,64,0.18)] p-5 text-center space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-[#071940]">{activationError}</h3>
                <p className="text-xs text-[#64748B] mt-1">
                  Please activate and turn on at least one linked bank or UPI account before running collections.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setActivationError(null)}
                  className="h-10 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#303B4D] text-xs font-bold cursor-pointer hover:bg-slate-100 transition"
                >
                  Close
                </button>
                <Link
                  href="/user/accounts"
                  onClick={() => setActivationError(null)}
                  className="h-10 rounded-xl bg-gradient-to-r from-[#071940] to-[#0875D1] text-white text-xs font-bold flex items-center justify-center shadow-sm hover:opacity-95 transition"
                >
                  My Accounts
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
