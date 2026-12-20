"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  ArrowLeft,
  CreditCard,
  Check,
  Lock,
  Zap,
  Landmark,
  Wallet,
  Copy,
  Download,
  ExternalLink,
  Clock,
} from "lucide-react";

const PAYMENT_CHANNELS = [
  {
    id: "COPAY",
    name: "COPAY",
    tag: "Instant UPI • 99.8%",
    accent: "from-[#0284C7] to-[#0369A1]",
    icon: Zap,
  },
  {
    id: "CCPAY",
    name: "CCPAY",
    tag: "Fast Pay • 24/7",
    accent: "from-[#4F46E5] to-[#4338CA]",
    icon: CreditCard,
  },
  {
    id: "WOWPAY",
    name: "WOWPAY",
    tag: "Direct Bank • IMPS",
    accent: "from-[#059669] to-[#047857]",
    icon: Landmark,
  },
  {
    id: "WATCHPAY",
    name: "WATCHPAY",
    tag: "Official Gateway • SSL",
    accent: "from-[#092D70] to-[#0875D1]",
    icon: Wallet,
  },
] as const;
import { formatINR } from "@/lib/format";
import { useToast } from "@/components/ToastProvider";

interface CashierDetails {
  upi: string;
  upiLink: string;
  qrDataUrl: string;
  paytmLink?: string;
  phonepeLink?: string;
  amount: number;
  remark?: string;
  countDown: number;
  cashierOrderNo: string;
}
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
  runningFeeAmount?: number;
  isRunningFeePaid?: boolean;
}

function ActivateAccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const accountId = searchParams.get("account_id");
  const purposeParam = (searchParams.get("purpose") || "").toLowerCase();
  const isRunningFee = purposeParam === "running_fee";

  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [discount, setDiscount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<string>("WATCHPAY");
  const [pendingOrder, setPendingOrder] = useState<{
    mchOrderNo: string;
    payUrl: string;
    cashier?: CashierDetails | null;
  } | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [utrInput, setUtrInput] = useState("");
  const [submittingUtr, setSubmittingUtr] = useState(false);
  const payWindowRef = React.useRef<Window | null>(null);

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

  useEffect(() => {
    if (!pendingOrder?.cashier?.countDown) return;
    setCountdown(pendingOrder.cashier.countDown);
    const t = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [pendingOrder]);

  useEffect(() => {
    if (!pendingOrder) return;
    let active = true;

    const checkNow = async () => {
      try {
        const res = await fetch(
          `/api/watchpay/status?order=${encodeURIComponent(pendingOrder.mchOrderNo)}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (!active || !json?.success) return;

        if (json.status === "approved") {
          try {
            payWindowRef.current?.close();
          } catch {
            // ignore cross-origin close error
          }
          showToast("Payment verified! Account activated.", "success");
          router.push("/user/accounts");
          router.refresh();
        } else if (json.status === "failed" || json.status === "rejected") {
          setPendingOrder(null);
          showToast("Payment failed or cancelled. Please try again.", "error");
        }
      } catch {
        // ignore transient network errors
      }
    };

    const timer = setInterval(checkNow, 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pendingOrder, router, showToast]);

  async function handleManualCheck() {
    if (!pendingOrder) return;
    setCheckingStatus(true);
    try {
      const res = await fetch(
        `/api/watchpay/status?order=${encodeURIComponent(pendingOrder.mchOrderNo)}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (json?.success && json.status === "approved") {
        try {
          payWindowRef.current?.close();
        } catch {
          // ignore
        }
        showToast("Payment verified! Account activated.", "success");
        router.push("/user/accounts");
        router.refresh();
      } else if (json?.status === "failed" || json?.status === "rejected") {
        setPendingOrder(null);
        showToast("Payment failed or cancelled.", "error");
      } else {
        showToast("Waiting for gateway confirmation...", "info");
      }
    } finally {
      setCheckingStatus(false);
    }
  }

  async function handleSubmitUtr(e: React.FormEvent) {
    e.preventDefault();
    const cleanedUtr = utrInput.trim();
    if (!pendingOrder || !/^\d{12}$/.test(cleanedUtr)) {
      showToast("UTR is invalid. It must be 12 digits.", "error");
      return;
    }
    setSubmittingUtr(true);
    try {
      const res = await fetch("/api/watchpay/bind-utr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order: pendingOrder.mchOrderNo,
          utr: cleanedUtr,
          cashierOrderNo: pendingOrder.cashier?.cashierOrderNo || "",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || "Unable to submit UTR", "error");
        return;
      }
      if (json.status === "approved") {
        try {
          payWindowRef.current?.close();
        } catch {
          // ignore
        }
        showToast("Payment verified! Account activated.", "success");
        router.push("/user/accounts");
        router.refresh();
        return;
      }
      showToast("UTR submitted! Checking confirmation...", "success");
    } finally {
      setSubmittingUtr(false);
    }
  }

  async function handlePayDeposit() {
    if (!account) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/accounts/${account.id}/activate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: isRunningFee ? "RUNNING_FEE" : "SECURITY_DEPOSIT",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || "Activation failed", "error");
        return;
      }
      if (data.mchOrderNo) {
        if (data.cashier) {
          try {
            sessionStorage.setItem(
              `wp_cashier_${data.mchOrderNo}`,
              JSON.stringify(data.cashier)
            );
          } catch {
            // ignore sessionStorage errors
          }
        }
        router.push(`/user/pay?order=${encodeURIComponent(data.mchOrderNo)}`);
        return;
      }
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
        return;
      }
      router.push("/user/accounts");
    } catch {
      showToast("Network error starting payment", "error");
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

  const baseAmount = isRunningFee
    ? Number(account.runningFeeAmount || 0)
    : Number(account.securityDepositAmount || 0);
  const payable = isRunningFee ? baseAmount : Math.max(0, baseAmount - discount);
  const isEligible = isRunningFee
    ? account.status === "RUNNING_FEE_PENDING"
    : account.status === "PENDING_ACTIVATION";

  return (
    <div className="space-y-4 wp-animate-in">
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-12 rounded-b-[26px] text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/user/accounts"
            className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white hover:bg-white/25 transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-lg font-bold tracking-tight">
              {isRunningFee ? "Pay Running Fees" : "Activate Account"}
            </h1>
            <p className="text-xs text-white/80 mt-0.5">
              {isRunningFee
                ? `Running fees checkout for ${account.type}`
                : `Security deposit checkout for ${account.type}`}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[10px] font-bold shrink-0">
          <Lock className="w-3 h-3 text-[#38BDF8]" />
          256-Bit SSL
        </span>
      </div>

      {/* Overlapping Banking Checkout Card */}
      <div className="-mt-7 relative z-10 bg-white rounded-3xl border border-[#ECEFF4] shadow-[0_10px_30px_rgba(7,25,64,0.08)] overflow-hidden">
        {/* Top Payable Banner */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#F8FAFC] to-[#EFF6FF] border-b border-[#ECEFF4] flex items-center justify-between gap-3">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#64748B]">
              {isRunningFee ? "Total Running Fees" : "Total Security Deposit"}
            </p>
            <p className="text-2xl font-extrabold text-[#071940] tabular-nums tracking-tight mt-0.5">
              {formatINR(payable)}
            </p>
          </div>
          <div className="text-right">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF9F0] border border-[#BBF7D0] text-[#15803D] text-[10px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified Checkout
            </span>
            <p className="text-[10.5px] font-semibold text-[#64748B] mt-1">
              {account.type} Account
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* 4 Selectable Payment Channels (all route through active gateway) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Choose Payment Channel
              </p>
              <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#16A34A]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse" />
                All Channels Online
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {PAYMENT_CHANNELS.map((ch) => {
                const isSelected = selectedChannel === ch.id;
                const Icon = ch.icon;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChannel(ch.id)}
                    className={`relative p-3 rounded-2xl border text-left transition cursor-pointer active:scale-[0.98] flex items-center gap-2.5 ${
                      isSelected
                        ? "border-[#D97706] bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7]/45 shadow-[0_4px_14px_rgba(217,119,6,0.16)]"
                        : "border-[#ECEFF4] bg-[#F8FAFC] hover:bg-white hover:border-[#CBD5E1]"
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl bg-gradient-to-br ${ch.accent} text-white flex items-center justify-center shrink-0 shadow-xs`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-extrabold tracking-wide truncate ${
                          isSelected ? "text-[#92400E]" : "text-[#071940]"
                        }`}
                      >
                        {ch.name}
                      </p>
                      <p className="text-[10px] font-medium text-[#64748B] truncate mt-0.5">
                        {ch.tag}
                      </p>
                    </div>
                    {isSelected && (
                      <span
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-gradient-to-br from-[#FBBF24] to-[#D97706] text-white flex items-center justify-center shadow-sm border-2 border-white"
                        aria-label="Selected"
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Account & Settlement Summary */}
          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#ECEFF4] space-y-2.5 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-[#7B8492]">Account Type</span>
              <span className="font-bold text-[#071940] px-2 py-0.5 rounded-md bg-white border border-[#ECEFF4]">
                {account.type}
              </span>
            </div>
            {account.upiId && (
              <div className="flex justify-between items-center">
                <span className="text-[#7B8492]">UPI ID</span>
                <span className="font-bold text-[#071940] font-mono">{account.upiId}</span>
              </div>
            )}
            {account.bankName && (
              <div className="flex justify-between items-center">
                <span className="text-[#7B8492]">Bank Name</span>
                <span className="font-bold text-[#071940]">{account.bankName}</span>
              </div>
            )}
            {account.walletApp && (
              <div className="flex justify-between items-center">
                <span className="text-[#7B8492]">Wallet App</span>
                <span className="font-bold text-[#071940]">{account.walletApp}</span>
              </div>
            )}
            {account.network && (
              <div className="flex justify-between items-center">
                <span className="text-[#7B8492]">Network</span>
                <span className="font-bold text-[#071940]">{account.network}</span>
              </div>
            )}
            {account.walletAddress && (
              <div className="flex justify-between items-center gap-3">
                <span className="text-[#7B8492] shrink-0">Wallet Address</span>
                <span className="font-bold text-[#071940] font-mono text-[11px] break-all text-right">
                  {account.walletAddress}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center pt-1 border-t border-[#ECEFF4]">
              <span className="text-[#7B8492]">Selected Channel</span>
              <span className="font-bold text-[#0875D1]">{selectedChannel} Gateway</span>
            </div>
            {!isRunningFee && discount > 0 && (
              <div className="flex justify-between items-center text-[#16A34A] font-bold">
                <span>Bonus Code Discount</span>
                <span>-{formatINR(discount)}</span>
              </div>
            )}
          </div>

          {pendingOrder ? (
            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#DCE6F5] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#071940] text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-ping" />
                  {pendingOrder.cashier ? "Scan QR or Pay via UPI" : "Waiting for Payment Confirmation..."}
                </div>
                {pendingOrder.cashier && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] text-[11px] font-bold tabular-nums">
                    <Clock className="w-3 h-3" />
                    {String(Math.floor(countdown / 60)).padStart(2, "0")}:
                    {String(countdown % 60).padStart(2, "0")}
                  </span>
                )}
              </div>

              {pendingOrder.cashier ? (
                <div className="space-y-3.5">
                  {/* Scannable UPI QR Code */}
                  <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4 flex flex-col items-center gap-2.5 shadow-2xs">
                    <img
                      src={pendingOrder.cashier.qrDataUrl}
                      alt="UPI Payment QR Code"
                      className="w-44 h-44 object-contain rounded-xl border border-[#F1F5F9]"
                    />
                    <div className="flex items-center gap-2">
                      <a
                        href={pendingOrder.cashier.qrDataUrl}
                        download={`1xpay-qr-${pendingOrder.mchOrderNo}.png`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#071940] text-[11px] font-semibold transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Save QR
                      </a>
                      <a
                        href={pendingOrder.cashier.upiLink}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0875D1] hover:bg-[#092D70] text-white text-[11px] font-semibold transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open UPI App
                      </a>
                    </div>
                  </div>

                  {/* Quick UPI App Deep Links */}
                  {(pendingOrder.cashier.paytmLink || pendingOrder.cashier.phonepeLink) && (
                    <div className="grid grid-cols-2 gap-2">
                      {pendingOrder.cashier.paytmLink && (
                        <a
                          href={pendingOrder.cashier.paytmLink}
                          className="h-10 rounded-xl bg-white border border-[#ECEFF4] hover:border-[#0875D1] flex items-center justify-center gap-2 text-xs font-bold text-[#071940] transition"
                        >
                          <img src="/assets/img/upi/paytm.png" alt="Paytm" className="w-4 h-4 object-contain" />
                          Pay with Paytm
                        </a>
                      )}
                      {pendingOrder.cashier.phonepeLink && (
                        <a
                          href={pendingOrder.cashier.phonepeLink}
                          className="h-10 rounded-xl bg-white border border-[#ECEFF4] hover:border-[#0875D1] flex items-center justify-center gap-2 text-xs font-bold text-[#071940] transition"
                        >
                          <img src="/assets/img/upi/phonepe.png" alt="PhonePe" className="w-4 h-4 object-contain" />
                          Pay with PhonePe
                        </a>
                      )}
                    </div>
                  )}

                  {/* Copyable UPI ID & Remark */}
                  <div className="bg-white rounded-xl border border-[#ECEFF4] p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#64748B]">UPI ID</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(pendingOrder.cashier!.upi);
                          showToast("UPI ID copied", "success");
                        }}
                        className="inline-flex items-center gap-1.5 font-mono font-bold text-[#071940] hover:text-[#0875D1] cursor-pointer"
                      >
                        {pendingOrder.cashier.upi}
                        <Copy className="w-3.5 h-3.5 text-[#0875D1]" />
                      </button>
                    </div>
                    {pendingOrder.cashier.remark && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#64748B]">Remark / Ref</span>
                        <span className="font-mono font-semibold text-[#334155]">
                          {pendingOrder.cashier.remark}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-[#64748B] leading-relaxed text-center">
                  Complete your payment in the opened gateway tab, then enter your 12-digit UTR below.
                </p>
              )}

              {/* Direct UTR Submission & Instant Verification */}
              <form onSubmit={handleSubmitUtr} className="space-y-2">
                <label className="block text-[11px] font-bold text-[#071940]">
                  Enter 12-Digit UTR After Payment
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value.replace(/\D/g, "").slice(0, 12))}
                    placeholder="Enter 12-digit UTR"
                    className="flex-1 h-10 px-3 rounded-xl bg-white border border-[#CBD5E1] text-xs text-[#071940] font-mono focus:outline-none focus:border-[#0875D1]"
                  />
                  <button
                    type="submit"
                    disabled={submittingUtr}
                    className="h-10 px-4 rounded-xl bg-[#071940] text-white text-xs font-bold hover:bg-[#0875D1] transition cursor-pointer disabled:opacity-60 shrink-0"
                  >
                    {submittingUtr ? "Verifying..." : "Submit UTR"}
                  </button>
                </div>
              </form>

              <div className="flex flex-col gap-2 pt-1 text-center">
                <button
                  type="button"
                  disabled={checkingStatus}
                  onClick={handleManualCheck}
                  className="w-full h-11 rounded-xl font-bold text-white text-xs wp-fintech-card hover:opacity-95 active:scale-[0.98] transition cursor-pointer disabled:opacity-60"
                >
                  {checkingStatus ? "Checking Status..." : "I've Paid — Check Status Now"}
                </button>
                {pendingOrder.payUrl && (
                  <a
                    href={pendingOrder.payUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-[#64748B] hover:text-[#0875D1] hover:underline"
                  >
                    Open External Gateway Page &rarr;
                  </a>
                )}
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={submitting || !isEligible}
              onClick={handlePayDeposit}
              className="w-full h-12 rounded-2xl font-bold text-white text-sm wp-fintech-card hover:opacity-95 active:scale-[0.98] flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 shadow-[0_8px_20px_rgba(9,45,112,0.22)]"
            >
              <Lock className="w-4 h-4" />
              {submitting
                ? "Connecting to Gateway..."
                : !isEligible
                ? isRunningFee
                  ? "Running Fees Not Pending"
                  : "Already Activated"
                : `PAY ${formatINR(payable)} SECURELY`}
            </button>
          )}

          <p className="text-center text-[10.5px] font-medium text-[#7B8492]">
            Instant activation upon confirmation &bull; PCI-DSS Protected
          </p>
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
