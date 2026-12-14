"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  MoreVertical,
  CreditCard,
  ChevronDown,
  ShieldAlert,
  Info,
} from "lucide-react";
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

interface ActiveAcc {
  id: number;
  type: string;
  bankName: string;
  bankShortCode: string;
  last4: string;
  upiApp: string | null;
}

function formatSmsTime(iso: string): string {
  return new Date(iso)
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })
    .toLowerCase();
}

function LiveSmsContent() {
  const [transactions, setTransactions] = useState<FeedTx[]>([]);
  const [activeAccount, setActiveAccount] = useState<ActiveAcc | null>(null);
  const [accountStatus, setAccountStatus] = useState<string>("STOPPED");
  const [unauth, setUnauth] = useState(false);
  const [loading, setLoading] = useState(true);

  const lastSeenIdRef = useRef<number | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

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
        setActiveAccount(data.activeAccount || null);

        const list: FeedTx[] = data.transactions || [];
        const chronological = [...list].reverse();
        setTransactions(chronological);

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
            setTimeout(() => {
              bottomRef.current?.scrollIntoView({ behavior: "smooth" });
            }, 150);
          }
          lastSeenIdRef.current = newest.id;
        }
      } catch {
        // ignore transient errors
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

  const headerBankName = activeAccount?.bankName || "State Bank of India";
  const headerLogo =
    activeAccount?.type === "UPI" && activeAccount?.upiApp
      ? getOfficialUpiLogo(activeAccount.upiApp)
      : getOfficialBankLogo(headerBankName);

  return (
    <div className="min-h-screen bg-[#05070B] flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-[#0B0E14] text-white shadow-2xl flex flex-col relative">
        <LiveOrderEngine initialStatus={accountStatus} externalOnly />

        {/* Clean Android Messages Header */}
        <header className="sticky top-0 z-30 bg-[#10141D] border-b border-[#1E2532] px-3.5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => window.history.back()}
              aria-label="Back"
              className="p-1 text-slate-300 hover:bg-white/10 rounded-full transition cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <img
              src={headerLogo}
              alt={headerBankName}
              className="w-7 h-7 rounded-full bg-white p-0.5 object-contain shrink-0"
            />
            <h1 className="text-[15px] font-medium text-white truncate">
              {headerBankName}
            </h1>
          </div>

          <button
            type="button"
            aria-label="Options"
            className="p-1.5 text-slate-300 hover:bg-white/10 rounded-full transition"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </header>

        {/* SMS Message Bubbles */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-4">
          {unauth ? (
            <div className="py-20 px-6 text-center space-y-3">
              <p className="text-sm font-medium text-slate-300">
                Sign in to sync your live Bank SMS feed
              </p>
              <Link
                href="/login"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#0875D1] text-white text-xs font-semibold"
              >
                Go to Login
              </Link>
            </div>
          ) : loading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-2xl bg-[#161C27]" />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <div className="py-20 text-center text-xs text-slate-400">
              No live banking SMS yet. Start Run Account in your dashboard to receive real-time SMS.
            </div>
          ) : (
            transactions.map((tx) => {
              const isIn = tx.direction === "IN";
              const shortBank = tx.bankName.split(" ").slice(0, 2).join(" ");
              return (
                <div key={tx.id} className="max-w-[88%] space-y-1">
                  <div className="rounded-2xl bg-[#171C26] border border-[#252D3D] p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11.5px] text-slate-300">
                      <span className="truncate">
                        {isIn ? "Received " : "Sent "}
                        <span className="text-[#60A5FA] underline">
                          Rs.{tx.amount.toFixed(2)}
                        </span>{" "}
                        {isIn ? `in your ${shortBank}...` : `from ${shortBank}...`}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </div>

                    <div className="rounded-xl bg-[#0F131B] border border-[#222938] p-3 space-y-2">
                      <div className="flex items-center gap-2 text-[11px] font-normal text-slate-300 tracking-wide">
                        <CreditCard className="w-3.5 h-3.5 text-[#60A5FA]" />
                        <span>Transaction</span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <p className="text-[13.5px] font-medium text-white truncate">
                          {tx.counterparty}
                        </p>
                        <p
                          className={`text-[13.5px] font-semibold tabular-nums shrink-0 ${
                            isIn ? "text-[#22C55E]" : "text-[#FB923C]"
                          }`}
                        >
                          {isIn ? "+" : "-"} ₹{tx.amount.toLocaleString("en-IN")}
                        </p>
                      </div>

                      <p className="text-[11px] text-slate-400">
                        {tx.accountNumber ? `Account xx${tx.last4}` : `UPI ${tx.last4}`}
                      </p>
                    </div>
                  </div>

                  <p className="text-[10.5px] text-slate-500 pl-1">
                    SMS &bull; {formatSmsTime(tx.createdAt)}
                  </p>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Footer matching Android Messages */}
        <footer className="border-t border-[#1E2532] bg-[#0B0E14] px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#2C3545] text-xs font-medium text-slate-300">
              <ShieldAlert className="w-3.5 h-3.5 text-[#F87171]" />
              Report
            </span>
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#2C3545] text-xs font-medium text-slate-300">
              <Info className="w-3.5 h-3.5 text-[#60A5FA]" />
              View profile
            </span>
          </div>
          <p className="text-center text-[11px] text-slate-500">
            Replying is not supported by this sender
          </p>
        </footer>
      </div>
    </div>
  );
}

export default function LiveSmsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0B0E14]" />}>
      <LiveSmsContent />
    </Suspense>
  );
}
