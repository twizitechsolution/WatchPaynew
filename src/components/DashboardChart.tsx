"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatINR } from "@/lib/format";

interface EarningsChartProps {
  totalCommission: number;
  totalWithdraw: number;
  todayVolume: number;
  todayCommission: number;
}

export function DashboardChart({
  totalCommission,
  totalWithdraw,
  todayVolume,
  todayCommission,
}: EarningsChartProps) {
  const items = [
    {
      label: "Total Commission",
      value: Math.max(totalCommission, 0),
      color: "#071940",
      textCls: "text-[#071940]",
      prefix: "",
    },
    {
      label: "Total Withdrawn",
      value: Math.max(totalWithdraw, 0),
      color: "#0875D1",
      textCls: "text-[#0875D1]",
      prefix: "",
    },
    {
      label: "Today's Volume",
      value: Math.max(todayVolume, 0),
      color: "#12B9D5",
      textCls: "text-[#071940]",
      prefix: "",
    },
    {
      label: "Today's Comm",
      value: Math.max(todayCommission, 0),
      color: "#16A34A",
      textCls: "text-[#16A34A]",
      prefix: "+",
    },
  ];

  const totalSum = items.reduce((acc, item) => acc + item.value, 0);

  return (
    <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_12px_rgba(7,25,64,0.05)] p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#071940]">Earnings Overview</h3>
          <p className="text-[11px] text-[#7B8492]">Settlement &amp; commission summary</p>
        </div>
        <Link
          href="/user/debit-history"
          className="px-2.5 py-1.5 rounded-lg bg-[#EAF3FF] hover:bg-blue-100 text-[#0875D1] text-[11px] font-bold inline-flex items-center gap-1 transition shrink-0"
        >
          Debit History
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Sleek Segmented Distribution Bar */}
      <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#F1F5F9]">
        {totalSum > 0 ? (
          items.map((item) => {
            const pct = (item.value / totalSum) * 100;
            if (pct <= 0) return null;
            return (
              <div
                key={item.label}
                style={{ width: `${Math.max(pct, 4)}%`, backgroundColor: item.color }}
                className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-500"
              />
            );
          })
        ) : (
          <div className="w-full h-full bg-[#E2E8F0]" />
        )}
      </div>

      {/* 2x2 Structured Financial Metric Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        {items.map((item) => (
          <div
            key={item.label}
            style={{ borderLeftColor: item.color }}
            className="rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] border-l-[3px] px-3 py-2.5"
          >
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7B8492] truncate">
              {item.label}
            </p>
            <p className={`text-[13px] font-bold tabular-nums mt-0.5 ${item.textCls}`}>
              {item.prefix}
              {formatINR(item.value)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
