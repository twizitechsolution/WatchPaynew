"use client";

import React, { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Search } from "lucide-react";
import { formatDateTime, formatINR } from "@/lib/format";
import { CustomSelect } from "@/components/CustomSelect";

interface TxItem {
  id: number;
  type: string;
  title: string;
  amount: number;
  direction: "IN" | "OUT";
  status: string;
  referenceId: string;
  createdAt: string;
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<TxItem[]>([]);
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (typeFilter !== "ALL") params.set("type", typeFilter);
    if (query.trim()) params.set("q", query.trim());

    setLoading(true);
    fetch(`/api/transactions?${params.toString()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setTransactions(d.transactions);
      })
      .finally(() => setLoading(false));
  }, [typeFilter, query]);

  return (
    <div className="space-y-4 wp-animate-in">
      {/* Unified Gradient Header */}
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-10 rounded-b-[24px] text-white">
        <h1 className="text-lg font-bold tracking-tight">Transactions</h1>
        <p className="text-xs text-white/80 mt-0.5">
          Complete ledger of credits, commissions &amp; payouts
        </p>
      </div>

      {/* Overlapping Filter Card */}
      <div className="-mt-7 relative z-10 bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_4px_16px_rgba(9,45,112,0.06)] p-3.5 space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#7B8492] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search transactions..."
            className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F5F6FA] border border-[#ECEFF4] text-sm text-[#303B4D] placeholder-[#7B8492] focus:outline-none focus:bg-white focus:border-[#0875D1]"
          />
        </div>
        <CustomSelect
          value={typeFilter}
          onChange={setTypeFilter}
          options={[
            { value: "ALL", label: "All Types" },
            { value: "CREDIT", label: "Credit" },
            { value: "DEBIT", label: "Debit" },
            { value: "COMMISSION", label: "Commission" },
            { value: "WITHDRAWAL", label: "Withdrawal" },
            { value: "DEPOSIT", label: "Deposit" },
          ]}
        />
      </div>

      <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] overflow-hidden">
        {loading ? (
          <div className="p-4 space-y-3 animate-pulse">
            <div className="h-12 rounded-xl bg-slate-200" />
            <div className="h-12 rounded-xl bg-slate-200" />
          </div>
        ) : transactions.length === 0 ? (
          <p className="text-center text-[#7B8492] py-10 text-xs">No transactions found.</p>
        ) : (
          <div className="divide-y divide-[#ECEFF4]">
            {transactions.map((tx) => {
              const isIn = tx.direction === "IN";
              return (
                <div key={tx.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isIn ? "bg-[#EAF9F0] text-[#16A34A]" : "bg-[#EAF3FF] text-[#0875D1]"
                      }`}
                    >
                      {isIn ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#303B4D] truncate">{tx.title}</p>
                      <p className="text-[11px] text-[#7B8492] truncate mt-0.5">
                        {tx.referenceId} &middot; {formatDateTime(tx.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-bold tabular-nums ${
                        isIn ? "text-[#16A34A]" : "text-[#092D70]"
                      }`}
                    >
                      {isIn ? "+" : "-"}
                      {formatINR(tx.amount)}
                    </p>
                    <span
                      className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                        isIn ? "bg-[#EAF9F0] text-[#16A34A]" : "bg-[#F5F6FA] text-[#7B8492]"
                      }`}
                    >
                      {isIn ? "Credit" : "Debit"}
                    </span>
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
