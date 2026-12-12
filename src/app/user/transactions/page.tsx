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

  const totalIn = transactions
    .filter((t) => t.direction === "IN")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalOut = transactions
    .filter((t) => t.direction === "OUT")
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-4 wp-animate-in">
      {/* Unified Navy Gradient Header */}
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-11 rounded-b-[24px] text-white flex items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Transactions</h1>
          <p className="text-xs text-white/80 mt-0.5">
            Complete ledger of credits, commissions &amp; payouts
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold shrink-0">
          {transactions.length} Entries
        </span>
      </div>

      {/* Overlapping Summary & Filter Card */}
      <div className="-mt-7 relative z-10 bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_6px_20px_rgba(7,25,64,0.08)] p-4 space-y-3">
        <div className="grid grid-cols-2 divide-x divide-[#ECEFF4] text-center pb-3 border-b border-[#ECEFF4]">
          <div className="px-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7B8492]">
              Filtered Credits
            </p>
            <p className="text-sm font-bold text-[#16A34A] tabular-nums mt-0.5">
              +{formatINR(totalIn)}
            </p>
          </div>
          <div className="px-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7B8492]">
              Filtered Debits
            </p>
            <p className="text-sm font-bold text-[#071940] tabular-nums mt-0.5">
              -{formatINR(totalOut)}
            </p>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#7B8492] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title or reference ID..."
            className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-[#F5F6FA] border border-[#ECEFF4] text-sm text-[#303B4D] placeholder-[#7B8492] focus:outline-none focus:bg-white focus:border-[#0875D1]"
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

      {/* Banking Statement List */}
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
                <div
                  key={tx.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F5F6FA]/60 transition"
                >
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
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded bg-[#F5F6FA] font-mono text-[10px] text-[#7B8492]">
                          {tx.referenceId}
                        </span>
                        <span className="text-[10px] text-[#7B8492]">
                          {formatDateTime(tx.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-bold tabular-nums ${
                        isIn ? "text-[#16A34A]" : "text-[#071940]"
                      }`}
                    >
                      {isIn ? "+" : "-"}
                      {formatINR(tx.amount)}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        isIn ? "bg-[#EAF9F0] text-[#16A34A]" : "bg-[#F5F6FA] text-[#7B8492]"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isIn ? "bg-[#16A34A]" : "bg-[#0875D1]"
                        }`}
                      />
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
