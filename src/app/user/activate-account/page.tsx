"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, ArrowLeft, CreditCard, Check } from "lucide-react";

const PAYMENT_CHANNELS = [
  { id: "COPAY", name: "COPAY", tag: "Instant UPI" },
  { id: "CCPAY", name: "CCPAY", tag: "Fast Pay" },
  { id: "WOWPAY", name: "WOWPAY", tag: "Direct Bank" },
  { id: "WATCHPAY", name: "WATCHPAY", tag: "Official Gateway" },
] as const;
import { formatINR } from "@/lib/format";
import { useToast } from "@/components/ToastProvider";

interface AccountInfo {
  id: number;
  type: string;
  status: string;
  upiId: string | null;
  bankName: string | null;
  accountNumber: string | null;
  walletApp?: string | null;
  walletAddress?: string | null;
  network?: string | null;
  securityDepositAmount: number;
}

function ActivateAccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const accountId = searchParams.get("account_id");

  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [discount, setDiscount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<string>("WATCHPAY");

  useEffect(() => {
    if (!accountId) {
      setLoading(false);
      return;
    }
    fetch(`/api/accounts/${accountId}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setAccount(d.account);
          setDiscount(d.bonusDiscount || 0);
        }
      })
      .finally(() => setLoading(false));
  }, [accountId]);

  async function handlePayDeposit() {
    if (!account) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/accounts/${account.id}/activate`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || "Activation failed", "error");
        return;
      }
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
        return;
      }
      router.push("/user/accounts");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="h-56 rounded-2xl bg-slate-200 animate-pulse" />;
  }

  if (!account) {
    return (
      <div className="wp-card p-8 text-center">
        <p className="text-[#0F172A] text-sm font-semibold">Account not found.</p>
        <Link href="/user/accounts" className="inline-block mt-4 text-[#1D4ED8] font-semibold text-xs hover:underline">
          &larr; Back to My Accounts
        </Link>
      </div>
    );
  }

  const payable = Math.max(0, account.securityDepositAmount - discount);

  return (
    <div className="space-y-4 wp-animate-in">
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-6 rounded-b-[24px] text-white flex items-center gap-3">
        <Link
          href="/user/accounts"
          className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white hover:bg-white/25 transition shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-lg font-bold tracking-tight">Activate Account</h1>
          <p className="text-xs text-white/80 mt-0.5">
            Complete security deposit for {account.type} account
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-[#ECEFF4] shadow-[0_6px_22px_rgba(7,25,64,0.06)] overflow-hidden">
        <div className="px-5 py-4 bg-[#F5F6FA] border-b border-[#ECEFF4] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF3FF] text-[#0875D1] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#071940]">Payment Summary</h2>
              <p className="text-[11px] text-[#7B8492]">Official Payment Gateway</p>
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-[#EAF9F0] text-[#16A34A] text-[10px] font-bold">
            256-Bit SSL
          </span>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-4 rounded-2xl bg-[#F5F6FA] border border-[#ECEFF4] space-y-2.5 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-[#7B8492]">Account Type</span>
              <span className="font-bold text-[#303B4D] px-2 py-0.5 rounded-md bg-white border border-[#ECEFF4]">
                {account.type}
              </span>
            </div>
            {account.upiId && (
              <div className="flex justify-between items-center">
                <span className="text-[#7B8492]">UPI ID</span>
                <span className="font-bold text-[#303B4D] font-mono">{account.upiId}</span>
              </div>
            )}
            {account.bankName && (
              <div className="flex justify-between items-center">
                <span className="text-[#7B8492]">Bank Name</span>
                <span className="font-bold text-[#303B4D]">{account.bankName}</span>
              </div>
            )}
            {account.walletApp && (
              <div className="flex justify-between items-center">
                <span className="text-[#7B8492]">Wallet App</span>
                <span className="font-bold text-[#303B4D]">{account.walletApp}</span>
              </div>
            )}
            {account.network && (
              <div className="flex justify-between items-center">
                <span className="text-[#7B8492]">Network</span>
                <span className="font-bold text-[#303B4D]">{account.network}</span>
              </div>
            )}
            {account.walletAddress && (
              <div className="flex justify-between items-center gap-3">
                <span className="text-[#7B8492] shrink-0">Wallet Address</span>
                <span className="font-bold text-[#303B4D] font-mono text-[11px] break-all text-right">
                  {account.walletAddress}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="text-[#7B8492]">Payment Method</span>
              <span className="font-bold text-[#0875D1]">{selectedChannel} Gateway</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between items-center text-[#16A34A] font-bold">
                <span>Bonus Code Discount</span>
                <span>-{formatINR(discount)}</span>
              </div>
            )}
          </div>

          {/* 4 Selectable Payment Channels (all route through active gateway) */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7B8492]">
              Select Payment Gateway
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {PAYMENT_CHANNELS.map((ch) => {
                const isSelected = selectedChannel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChannel(ch.id)}
                    className={`relative p-3 rounded-2xl border text-left transition cursor-pointer active:scale-[0.98] ${
                      isSelected
                        ? "border-[#D97706] bg-[#FFFBEB] shadow-[0_2px_10px_rgba(217,119,6,0.14)]"
                        : "border-[#ECEFF4] bg-[#F5F6FA] hover:bg-white hover:border-[#CBD5E1]"
                    }`}
                  >
                    {isSelected && (
                      <span
                        className="absolute top-2 right-2 w-5 h-5 rounded-full bg-gradient-to-br from-[#FBBF24] to-[#D97706] text-white flex items-center justify-center shadow-xs"
                        aria-label="Selected"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                    <p
                      className={`text-xs font-extrabold tracking-wide ${
                        isSelected ? "text-[#92400E]" : "text-[#071940]"
                      }`}
                    >
                      {ch.name}
                    </p>
                    <p className="text-[10px] font-medium text-[#7B8492] mt-0.5">
                      {ch.tag}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-4 py-3.5 rounded-2xl bg-[#EAF3FF]/60 border border-[#BFDBFE] flex justify-between items-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#071940]">
              Security Deposit
            </span>
            <span className="text-lg font-extrabold text-[#071940] tabular-nums">
              {formatINR(payable)}
            </span>
          </div>

          <button
            type="button"
            disabled={submitting || account.status !== "PENDING_ACTIVATION"}
            onClick={handlePayDeposit}
            className="w-full h-11 rounded-xl font-bold text-white text-sm wp-fintech-card hover:opacity-95 active:scale-[0.98] flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 shadow-sm"
          >
            <CreditCard className="w-4 h-4" />
            {submitting
              ? "Processing Payment..."
              : account.status !== "PENDING_ACTIVATION"
              ? "Already Activated"
              : "PAY SECURITY DEPOSIT"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ActivateAccountPage() {
  return (
    <Suspense fallback={<div className="h-56 rounded-xl bg-slate-200 animate-pulse max-w-lg" />}>
      <ActivateAccountContent />
    </Suspense>
  );
}
