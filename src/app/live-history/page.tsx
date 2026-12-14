"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, SlidersHorizontal, Download, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { LiveOrderEngine, LiveCreditItem } from "@/components/LiveOrderEngine";
import { getOfficialBankLogo, getOfficialUpiLogo } from "@/lib/indianBanks";

interface FeedTx {
  id: number;
  type: string;
  title: string;
  counterparty: string;
  amount: number;
  commission: number;
  direction: "IN" | "OUT";
  createdAt: string;
  accountId: number;
  accountType: string;
  bankName: string;
  bankShortCode: string;
  accountNumber: string | null;
  last4: string;
  upiApp: string | null;
  upiId: string | null;
  walletApp: string | null;
  walletAddress: string | null;
  network: string | null;
}

const AVATAR_COLORS = [
  "bg-[#F3DCE7] text-[#7A3558]",
  "bg-[#E2E8C0] text-[#535D27]",
  "bg-[#D2EEF1] text-[#1F5860]",
  "bg-[#F7DCE6] text-[#7D3453]",
  "bg-[#E8EAC2] text-[#596124]",
  "bg-[#D0ECEC] text-[#1D5757]",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "TX";
}

function formatHistoryTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();
  const timePart = d
    .toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })
    .toLowerCase();
  if (isToday) return `Today, ${timePart}`;
  const datePart = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  return `${datePart}, ${timePart}`;
}

function LiveHistoryContent() {
  const [transactions, setTransactions] = useState<FeedTx[]>([]);
  const [accountStatus, setAccountStatus] = useState<string>("STOPPED");
  const [unauth, setUnauth] = useState(false);
  const [query, setQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [loading, setLoading] = useState(true);

  const lastSeenIdRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const res = await fetch("/api/live-feed", { cache: "no-store" });
        if (res.status === 401) {
          if (active) setUnauth(true);
          return;
        }
        const data = await res.json();
        if (!active || !data?.success) return;

        setUnauth(false);
        setAccountStatus(data.user?.accountStatus || "STOPPED");
        const list: FeedTx[] = data.transactions || [];
        setTransactions(list);

        if (list.length > 0) {
          const newest = list[0];
          if (lastSeenIdRef.current !== null && newest.id > lastSeenIdRef.current) {
            const isCrypto =
              newest.accountType === "USDT_TRC20" || newest.accountType === "USDT_BEP20";
            const item: LiveCreditItem = {
              tx_type: newest.direction === "OUT" ? "DEBIT" : "CREDIT",
              account_id: newest.accountId,
              account_type: newest.accountType,
              is_crypto: isCrypto,
              wallet_app: newest.walletApp,
              wallet_address: newest.walletAddress,
              network: newest.network,
              bank_name: newest.bankName,
              account_number: newest.accountNumber,
              last4: newest.last4,
              upi_id: newest.upiId,
              upi_app: newest.upiApp,
              sender_name: newest.counterparty,
              amount: newest.amount,
              commission: newest.commission,
            };
            window.dispatchEvent(new CustomEvent("wp:trigger-notification", { detail: item }));
          }
          lastSeenIdRef.current = newest.id;
        }
      } catch {
        // ignore transient network errors
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    const timer = setInterval(load, 2000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const filtered = query.trim()
    ? transactions.filter(
        (t) =>
          t.counterparty.toLowerCase().includes(query.trim().toLowerCase()) ||
          t.bankName.toLowerCase().includes(query.trim().toLowerCase())
      )
    : transactions;

  return (
    <div className="min-h-screen bg-[#E8EDF4] flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-white shadow-xl flex flex-col relative">
        <LiveOrderEngine initialStatus={accountStatus} externalOnly />

        {/* Clean Paytm-Style Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-[#F1F5F9] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.history.back()}
              aria-label="Back"
              className="p-1 text-[#111827] hover:bg-slate-100 rounded-full transition cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-[16px] font-semibold text-[#111827]">
              Payment History
            </h1>
          </div>

          <div className="flex items-center gap-1.5 text-[#374151]">
            <button
              type="button"
              onClick={() => setShowSearch((s) => !s)}
              aria-label="Search"
              className="p-2 hover:bg-slate-100 rounded-full transition cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            <span className="p-2 rounded-full text-slate-500">
              <SlidersHorizontal className="w-4 h-4" />
            </span>
            <span className="p-2 rounded-full text-slate-500">
              <Download className="w-4 h-4" />
            </span>
          </div>
        </header>

        {showSearch && (
          <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0]">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or bank..."
              className="w-full h-9 px-3 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#111827] focus:outline-none focus:border-[#0875D1]"
            />
          </div>
        )}

        {/* Payment History List */}
        <div className="flex-1 divide-y divide-[#F3F4F6]">
          {unauth ? (
            <div className="py-20 px-6 text-center space-y-3">
              <p className="text-sm font-medium text-[#374151]">
                Sign in to sync your live Payment History
              </p>
              <Link
                href="/login"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#0875D1] text-white text-xs font-semibold"
              >
                Go to Login
              </Link>
            </div>
          ) : loading ? (
            <div className="p-4 space-y-3 animate-pulse">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-14 rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center text-xs text-[#6B7280]">
              No live transactions yet. Start Run Account in your dashboard to see real-time entries.
            </div>
          ) : (
            filtered.map((tx, idx) => {
              const isIn = tx.direction === "IN";
              const avatarCls = AVATAR_COLORS[idx % AVATAR_COLORS.length];
              const isUpi = tx.accountType === "UPI" && Boolean(tx.upiApp);
              const logoUrl = isUpi
                ? getOfficialUpiLogo(tx.upiApp)
                : getOfficialBankLogo(tx.bankName);

              return (
                <div
                  key={tx.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F9FAFB] transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-[12px] font-medium shrink-0 ${avatarCls}`}
                    >
                      {getInitials(tx.counterparty)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#111827] truncate leading-snug">
                        {tx.counterparty}
                      </p>
                      <p className="text-[11px] text-[#6B7280] mt-0.5">
                        {formatHistoryTime(tx.createdAt)}
                      </p>
                      <div className="flex items-center gap-1 mt-1 text-[10.5px] text-[#4B5563]">
                        <span
                          className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-xs ${
                            isIn ? "bg-[#DCFCE7] text-[#16A34A]" : "bg-[#FEE2E2] text-[#DC2626]"
                          }`}
                        >
                          {isIn ? (
                            <ArrowDownLeft className="w-2.5 h-2.5" />
                          ) : (
                            <ArrowUpRight className="w-2.5 h-2.5" />
                          )}
                        </span>
                        <span>{isIn ? "Money Received" : "Money Sent"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`text-[14px] font-semibold tabular-nums ${
                        isIn ? "text-[#16A34A]" : "text-[#DC2626]"
                      }`}
                    >
                      {isIn ? "+" : "-"} ₹{tx.amount.toLocaleString("en-IN")}
                    </p>
                    <div className="flex items-center justify-end gap-1 mt-1 text-[11px] text-[#6B7280]">
                      <span>{isIn ? "Credited to" : "Debited from"}</span>
                      <img
                        src={logoUrl}
                        alt={tx.bankShortCode}
                        className="w-3.5 h-3.5 rounded-full object-contain bg-white border border-slate-200"
                      />
                      <span className="font-medium text-[#374151]">{tx.bankShortCode}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export default function LiveHistoryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#E8EDF4]" />}>
      <LiveHistoryContent />
    </Suspense>
  );
}
