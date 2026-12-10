"use client";

import React, { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { formatDateTime, formatINR, maskAccountNumber } from "@/lib/format";

interface TxItem {
  id: number;
  type: string;
  title: string;
  amount: number;
  createdAt: string;
}

export default function DebitHistoryPage() {
  const [debits, setDebits] = useState<TxItem[]>([]);
  const [todayVolume, setTodayVolume] = useState(0);
  const [totalDebited, setTotalDebited] = useState(0);
  const [primaryAccount, setPrimaryAccount] = useState<{
    type: string;
    bankName: string;
    accountNumber: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/transactions?type=DEBIT", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setDebits(d.transactions);
          setTodayVolume(d.todayVolume || 0);
          setTotalDebited(d.totalDebited || 0);
          setPrimaryAccount(d.primaryAccount);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4 wp-animate-in">
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-10 rounded-b-[24px] text-white flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Debit History</h1>
          <p className="text-xs text-white/80 mt-0.5">
            Auto-Pay debits &amp; today&apos;s settlement volume
          </p>
        </div>
      </div>

      <div className="-mt-7 relative z-10 bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_4px_16px_rgba(9,45,112,0.06)] p-4 grid grid-cols-2 divide-x divide-[#ECEFF4] text-center">
        <div className="px-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7B8492]">
            Today&apos;s Volume
          </p>
          <p className="text-lg font-bold text-[#092D70] mt-1 tabular-nums">
            {formatINR(todayVolume)}
          </p>
        </div>
        <div className="px-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7B8492]">
            Total Debited
          </p>
          <p className="text-lg font-bold text-[#0875D1] mt-1 tabular-nums">
            {formatINR(totalDebited)}
          </p>
        </div>
      </div>

      <div className="wp-card p-4">
        <h2 className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider mb-3">
          Primary Account Information
        </h2>
        <div className="grid grid-cols-3 gap-2.5 text-xs">
          <div>
            <p className="text-[#64748B]">Type</p>
            <p className="font-semibold text-[#0F172A] mt-0.5">{primaryAccount?.type || "UPI"}</p>
          </div>
          <div>
            <p className="text-[#64748B]">Bank</p>
            <p className="font-semibold text-[#0F172A] mt-0.5 truncate">
              {primaryAccount?.bankName || "—"}
            </p>
          </div>
          <div>
            <p className="text-[#64748B]">Account No</p>
            <p className="font-semibold text-[#0F172A] mt-0.5 font-mono">
              {maskAccountNumber(primaryAccount?.accountNumber)}
            </p>
          </div>
        </div>
      </div>

      <div className="wp-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#F1F5F9]">
          <h2 className="text-sm font-bold text-[#0F172A]">Auto Pay Debits</h2>
        </div>
        {loading ? (
          <div className="p-4 h-28 bg-slate-100 animate-pulse" />
        ) : debits.length === 0 ? (
          <p className="text-xs text-[#64748B] text-center py-8">No debit transactions found.</p>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {debits.map((tx) => (
              <div key={tx.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-slate-100 text-[#475569] flex items-center justify-center shrink-0">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0F172A] truncate">{tx.title}</p>
                    <p className="text-[11px] text-[#64748B]">{formatDateTime(tx.createdAt)}</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#B91C1C] tabular-nums shrink-0">
                  -{formatINR(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
