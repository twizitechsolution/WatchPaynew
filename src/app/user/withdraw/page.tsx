"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, CheckCircle2, ArrowDownToLine, Plus, Check, Landmark, Smartphone } from "lucide-react";
import { formatINR, formatShortDate, maskAccountNumber } from "@/lib/format";
import { useToast } from "@/components/ToastProvider";

interface WithdrawalAccountOption {
  id: number;
  type: "BANK" | "UPI";
  holderName: string | null;
  bankName: string | null;
  accountNumber: string | null;
  ifscCode: string | null;
  upiApp: string | null;
  upiId: string | null;
}

interface WithdrawalRecord {
  id: number;
  amount: number;
  methodLabel: string;
  status: string;
  createdAt: string;
}

export default function WithdrawPage() {
  const { showToast } = useToast();
  const [balance, setBalance] = useState(0);
  const [accounts, setAccounts] = useState<WithdrawalAccountOption[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRecord[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  async function loadData() {
    try {
      const res = await fetch("/api/withdrawals", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setBalance(data.availableBalance);
        setAccounts(data.accounts);
        setWithdrawals(data.withdrawals);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [dropdownOpen]);

  function formatOptionLabel(acc: WithdrawalAccountOption) {
    if (acc.type === "UPI") {
      return `${acc.upiApp || "UPI"} · ${acc.upiId || ""}`;
    }
    return `${acc.bankName || "Bank"} • ${maskAccountNumber(acc.accountNumber)}`;
  }

  const selectedAccount = accounts.find((a) => a.id === selectedId) || null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!selectedId) {
      setError("Please select a withdrawal account.");
      return;
    }

    const num = Number(amount);
    if (!Number.isFinite(num) || num < 200) {
      setError("Minimum withdrawal amount is ₹200.00.");
      return;
    }
    if (num > balance) {
      setError("Amount exceeds your available balance.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ linkedAccountId: selectedId, amount: num }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Withdrawal failed");
        return;
      }

      setBalance(data.availableBalance);
      setWithdrawals((prev) => [data.withdrawal, ...prev]);
      setAmount("");
      showToast(data.message, "success");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4 wp-animate-in">
      {/* Unified Navy Gradient Header with Add Account Button */}
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-11 rounded-b-[24px] text-white flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Withdraw</h1>
          <p className="text-xs text-white/80 mt-0.5">
            Transfer available funds to your payout account
          </p>
        </div>
        <Link
          href="/user/add-withdrawal-account"
          className="h-9 px-3.5 rounded-xl bg-white/15 border border-white/25 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 transition shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Account
        </Link>
      </div>

      {/* Overlapping Available Balance Card */}
      <div className="-mt-7 relative z-10 bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_6px_20px_rgba(7,25,64,0.08)] p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7B8492]">
            Commission Wallet Balance
          </p>
          <p className="text-2xl font-bold text-[#071940] mt-0.5 tabular-nums">
            {loading ? "..." : formatINR(balance)}
          </p>
          <p className="text-[11px] text-[#7B8492] mt-0.5">Minimum payout: ₹200.00</p>
        </div>
        <img
          src="/assets/img/icons/shortcut-withdraw.jpg"
          alt="Withdraw"
          className="w-12 h-12 rounded-2xl object-cover border border-[#ECEFF4] shadow-2xs shrink-0"
        />
      </div>

      {/* Request Withdrawal Card */}
      <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#303B4D]">Request Withdrawal</h2>
          <Link
            href="/user/add-withdrawal-account"
            className="text-xs font-semibold text-[#0875D1] hover:underline"
          >
            + New Payout Account
          </Link>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-[#DC2626] font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div ref={dropdownRef} className="relative">
            <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
              Select Account
            </label>
            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              className={`w-full h-11 px-3.5 rounded-xl bg-white border text-left text-sm flex items-center justify-between gap-2 cursor-pointer transition ${
                dropdownOpen
                  ? "border-[#0875D1] ring-2 ring-[#0875D1]/15"
                  : "border-[#ECEFF4] hover:border-[#CBD5E1]"
              }`}
            >
              <span
                className={
                  selectedAccount
                    ? "text-[#303B4D] font-semibold truncate"
                    : "text-[#7B8492]"
                }
              >
                {selectedAccount ? formatOptionLabel(selectedAccount) : "Choose account"}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#7B8492] shrink-0 transition-transform ${
                  dropdownOpen ? "rotate-180 text-[#0875D1]" : ""
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute z-40 mt-1.5 w-full rounded-2xl bg-white border border-[#ECEFF4] shadow-[0_12px_30px_rgba(9,45,112,0.12)] py-1.5 overflow-hidden">
                {accounts.length === 0 ? (
                  <div className="p-4 text-center space-y-2">
                    <p className="text-xs text-[#7B8492]">No withdrawal accounts added yet.</p>
                    <Link
                      href="/user/add-withdrawal-account"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0875D1] hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Withdrawal Account
                    </Link>
                  </div>
                ) : (
                  accounts.map((acc) => {
                    const active = acc.id === selectedId;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(acc.id);
                          setDropdownOpen(false);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                          active
                            ? "bg-[#EAF3FF] text-[#071940] font-bold"
                            : "text-[#303B4D] font-medium hover:bg-[#F5F6FA]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-[#F5F6FA] text-[#0875D1] flex items-center justify-center shrink-0">
                            {acc.type === "UPI" ? (
                              <Smartphone className="w-3.5 h-3.5" />
                            ) : (
                              <Landmark className="w-3.5 h-3.5" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate">{formatOptionLabel(acc)}</p>
                            {acc.holderName && (
                              <p className="text-[10px] text-[#7B8492] truncate">
                                {acc.holderName}
                              </p>
                            )}
                          </div>
                        </div>
                        {active && <Check className="w-4 h-4 text-[#0875D1] shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
              Amount (₹)
            </label>
            <input
              type="number"
              name="amount"
              min={200}
              max={balance}
              step={1}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount (Min ₹200)"
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#ECEFF4] text-[#303B4D] text-sm font-semibold focus:outline-none focus:border-[#0875D1] tabular-nums"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {[500, 1000, 5000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={balance < preset}
                  onClick={() => setAmount(String(preset))}
                  className="px-2.5 py-1 rounded-lg bg-[#F5F6FA] hover:bg-[#EAF3FF] text-[#071940] text-[11px] font-bold disabled:opacity-40 cursor-pointer transition"
                >
                  ₹{preset.toLocaleString("en-IN")}
                </button>
              ))}
              <button
                type="button"
                disabled={balance < 200}
                onClick={() => setAmount(String(Math.floor(balance)))}
                className="px-2.5 py-1 rounded-lg bg-[#EAF3FF] text-[#0875D1] text-[11px] font-bold disabled:opacity-40 cursor-pointer transition"
              >
                Max
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl font-semibold text-white text-sm wp-fintech-card hover:opacity-95 active:scale-[0.98] flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 shadow-sm"
          >
            <ArrowDownToLine className="w-4 h-4" />
            {submitting ? "Processing..." : "Request Withdrawal"}
          </button>
        </form>
      </div>

      {/* Redesigned Withdrawal History Card */}
      <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECEFF4] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#303B4D]">Withdrawal History</h2>
          <span className="text-[11px] font-semibold text-[#7B8492]">
            {withdrawals.length} Payouts
          </span>
        </div>

        {withdrawals.length === 0 ? (
          <p className="text-xs text-[#7B8492] text-center py-8">No withdrawals yet.</p>
        ) : (
          <div className="divide-y divide-[#ECEFF4]">
            {withdrawals.map((w) => (
              <div
                key={w.id}
                className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F5F6FA]/60 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src="/assets/img/icons/tx-debit.svg"
                    alt="Payout"
                    className="w-10 h-10 rounded-xl shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#303B4D] truncate">{w.methodLabel}</p>
                    <p className="text-[11px] text-[#7B8492] mt-0.5">
                      {formatShortDate(w.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-[#DC2626] tabular-nums">
                    -{formatINR(w.amount)}
                  </p>
                  <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-[#EAF9F0] text-[#16A34A] text-[10px] font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    {w.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
