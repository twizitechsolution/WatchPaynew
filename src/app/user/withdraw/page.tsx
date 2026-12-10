"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, CheckCircle2, ArrowDownToLine } from "lucide-react";
import { formatINR, formatShortDate, maskAccountNumber } from "@/lib/format";
import { useToast } from "@/components/ToastProvider";

interface AccountOption {
  id: number;
  type: string;
  status: string;
  bankName: string | null;
  accountNumber: string | null;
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
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRecord[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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

  function formatOptionLabel(acc: AccountOption) {
    if (acc.type === "UPI") {
      return `UPI Account · ${acc.upiId || ""}`;
    }
    return `Bank Account ${acc.bankName || ""} • ${maskAccountNumber(acc.accountNumber)}`;
  }

  const selectedAccount = accounts.find((a) => a.id === selectedId) || null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!selectedId) {
      setError("Please select an approved account.");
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
      {/* Unified Gradient Header + Balance */}
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-10 rounded-b-[24px] text-white flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Withdraw</h1>
          <p className="text-xs text-white/80 mt-0.5">Transfer available funds to a verified account</p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/25 text-white text-[11px] font-semibold shrink-0">
          Min ₹200
        </span>
      </div>

      {/* Overlapping Available Balance Card */}
      <div className="-mt-7 relative z-10 bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_4px_16px_rgba(9,45,112,0.06)] p-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7B8492]">
            Available for Withdrawal
          </p>
          <p className="text-xl font-bold text-[#092D70] mt-0.5 tabular-nums">
            {loading ? "..." : formatINR(balance)}
          </p>
        </div>
        <span className="w-10 h-10 rounded-xl bg-[#EAF9F0] text-[#16A34A] flex items-center justify-center">
          <ArrowDownToLine className="w-5 h-5" />
        </span>
      </div>

      {/* Request Form */}
      <div className="wp-card p-4">
        <h2 className="text-sm font-bold text-[#303B4D] mb-3.5">Request Withdrawal</h2>

            {error && (
              <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-[#B91C1C] font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <label className="block text-xs font-medium text-[#475569] mb-1.5">
                  Select Account
                </label>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((o) => !o)}
                  className="w-full h-10 px-3.5 rounded-lg bg-white border border-[#CBD5E1] text-left text-sm text-[#0F172A] flex items-center justify-between cursor-pointer"
                >
                  <span className={selectedAccount ? "text-[#0F172A] font-medium truncate" : "text-[#94A3B8]"}>
                    {selectedAccount ? formatOptionLabel(selectedAccount) : "Choose account"}
                  </span>
                  <ChevronDown className="w-4 h-4 text-[#64748B] shrink-0" />
                </button>

                {dropdownOpen && (
                  <div className="absolute z-30 mt-1 w-full rounded-lg bg-white border border-[#E2E8F0] shadow-lg overflow-hidden">
                    {accounts.map((acc) => {
                      const isPending = acc.status === "PENDING_ACTIVATION";
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            setSelectedId(acc.id);
                            setDropdownOpen(false);
                          }}
                          className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between border-b border-[#F1F5F9] last:border-b-0 ${
                            isPending
                              ? "opacity-45 cursor-not-allowed text-[#64748B]"
                              : "hover:bg-[#F8FAFC] text-[#0F172A] font-medium cursor-pointer"
                          }`}
                        >
                          <span>{formatOptionLabel(acc)}</span>
                          {isPending && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-50 text-[#B45309] font-medium">
                              Pending
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5">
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
                  placeholder="Enter amount"
                  className="w-full h-10 px-3.5 rounded-lg bg-white border border-[#CBD5E1] text-[#0F172A] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
                <p className="text-[11px] text-[#64748B] mt-1.5">
                  Available: {formatINR(balance)} | Minimum: ₹200.00
                </p>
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

      {/* Withdrawal History Mobile Cards */}
      <div className="wp-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#F1F5F9]">
          <h2 className="text-sm font-bold text-[#0F172A]">Withdrawal History</h2>
        </div>

        {withdrawals.length === 0 ? (
          <p className="text-xs text-[#64748B] text-center py-8">No withdrawals yet.</p>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {withdrawals.map((w) => (
              <div key={w.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F172A] truncate">{w.methodLabel}</p>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    {formatShortDate(w.createdAt)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-[#0F172A] tabular-nums">
                    {formatINR(w.amount)}
                  </p>
                  <span className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-full bg-emerald-50 text-[#059669] text-[10px] font-semibold">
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
