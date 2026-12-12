"use client";

import React from "react";
import Link from "next/link";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { formatINR } from "@/lib/format";

interface EarningsChartProps {
  totalCommission: number;
  totalWithdraw: number;
  todayVolume: number;
  todayCommission: number;
}

const COLORS = ["#071940", "#0875D1", "#12B9D5", "#16A34A"];

export function DashboardChart({
  totalCommission,
  totalWithdraw,
  todayVolume,
  todayCommission,
}: EarningsChartProps) {
  const rawData = [
    { name: "Total Comm", value: Math.max(totalCommission, 0) },
    { name: "Total Withdraw", value: Math.max(totalWithdraw, 0) },
    { name: "Today's Vol", value: Math.max(todayVolume, 0) },
    { name: "Today's Comm", value: Math.max(todayCommission, 0) },
  ];

  const totalSum = rawData.reduce((acc, item) => acc + item.value, 0);
  const chartData =
    totalSum > 0
      ? rawData.map((d) => ({ ...d, displayValue: d.value || 1 }))
      : [{ name: "No Activity", value: 1, displayValue: 1 }];

  return (
    <div className="wp-card p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-[#303B4D]">Earnings Overview</h3>
        <Link
          href="/user/debit-history"
          className="text-xs font-semibold text-[#0875D1] hover:underline"
        >
          Debit History &rarr;
        </Link>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative w-28 h-28 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="displayValue"
                nameKey="name"
                innerRadius={35}
                outerRadius={51}
                paddingAngle={3}
                cornerRadius={5}
                stroke="none"
                isAnimationActive={true}
              >
                {chartData.map((entry, idx) => (
                  <Cell
                    key={entry.name}
                    fill={totalSum > 0 ? COLORS[idx % COLORS.length] : "#E2E8F0"}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(val) => formatINR(Number(val) || 0)}
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E2E8F0",
                  borderRadius: "10px",
                  color: "#0F172A",
                  fontSize: "11px",
                  boxShadow: "0 4px 12px rgba(11, 19, 43, 0.12)",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-[10px] font-medium text-[#64748B]">Today</span>
            <span className="text-[11px] font-bold text-[#0F172A] tabular-nums">
              {formatINR(todayCommission)}
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-1.5 min-w-0">
          {rawData.map((item, idx) => (
            <div
              key={item.name}
              className="flex items-center justify-between gap-2 text-xs px-2.5 py-1.5 rounded-xl bg-[#F5F6FA]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: COLORS[idx] }}
                />
                <span className="text-[#303B4D] font-medium truncate">{item.name}</span>
              </div>
              <span
                className={`font-bold tabular-nums shrink-0 ${
                  idx === 3 ? "text-[#16A34A]" : "text-[#071940]"
                }`}
              >
                {idx === 3 ? `+${formatINR(item.value)}` : formatINR(item.value)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
