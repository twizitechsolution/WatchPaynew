"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Lock,
  ShieldCheck,
} from "lucide-react";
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

function PayCheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const order = searchParams.get("order") || "";

  const [cashier, setCashier] = useState<CashierDetails | null>(null);
  const [amount, setAmount] = useState<number>(0);
  const [status, setStatus] = useState<"pending" | "approved" | "failed" | "rejected">("pending");
  const [countdown, setCountdown] = useState<number>(240);
  const [utrInput, setUtrInput] = useState("");
  const [submittingUtr, setSubmittingUtr] = useState(false);
  const [resultBanner, setResultBanner] = useState<{
    kind: "success" | "pending";
    text: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!order) {
      setLoading(false);
      return;
    }

    try {
      const raw = sessionStorage.getItem(`wp_cashier_${order}`);
      if (raw) {
        const parsed = JSON.parse(raw) as CashierDetails;
        setCashier(parsed);
        if (parsed.amount) setAmount(parsed.amount);
        if (parsed.countDown) setCountdown(parsed.countDown);
      }
    } catch {
      // ignore sessionStorage errors
    }

    fetch(`/api/watchpay/status?order=${encodeURIComponent(order)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json?.success) {
          setStatus(json.status);
          if (json.amount) setAmount(json.amount);
          if (json.status === "approved") {
            setResultBanner({
              kind: "success",
              text: "Payment Successful! Redirecting to Deposit History...",
            });
            setTimeout(() => {
              router.push("/user/transactions?type=DEPOSIT");
            }, 1500);
          }
        }
      })
      .finally(() => setLoading(false));
  }, [order, router]);

  useEffect(() => {
    if (status !== "pending") return;
    const t = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [status]);

  // Background status polling while waiting on checkout
  useEffect(() => {
    if (!order || status !== "pending" || resultBanner) return;
    let active = true;

    const poll = async () => {
      try {
        const res = await fetch(`/api/watchpay/status?order=${encodeURIComponent(order)}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (!active || !json?.success) return;
        if (json.status === "approved") {
          setStatus("approved");
          showToast("Payment Successful! Account activated.", "success");
          setResultBanner({
            kind: "success",
            text: "Payment Successful! Redirecting to Deposit History...",
          });
          setTimeout(() => {
            if (active) router.push("/user/transactions?type=DEPOSIT");
          }, 1500);
        } else if (json.status === "failed" || json.status === "rejected") {
          setStatus(json.status);
          showToast("Payment failed or expired.", "error");
          router.push("/user/transactions?type=DEPOSIT");
        }
      } catch {
        // ignore transient network errors
      }
    };

    const timer = setInterval(poll, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [order, status, resultBanner, router, showToast]);

  async function handleSubmitUtr(e: React.FormEvent) {
    e.preventDefault();
    const cleanedUtr = utrInput.trim();
    if (!order || !/^\d{12}$/.test(cleanedUtr)) {
      showToast("UTR is invalid. It must be 12 digits.", "error");
      return;
    }

    setSubmittingUtr(true);
    try {
      const res = await fetch("/api/watchpay/bind-utr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order,
          utr: cleanedUtr,
          cashierOrderNo: cashier?.cashierOrderNo || "",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || "Unable to submit UTR", "error");
        return;
      }

      if (json.status === "approved") {
        setStatus("approved");
        showToast("Payment Successful! Account activated.", "success");
        setResultBanner({
          kind: "success",
          text: "Payment Successful! Redirecting to Deposit History...",
        });
      } else {
        showToast("Payment Pending, please wait.", "info");
        setResultBanner({
          kind: "pending",
          text: "Payment Pending, please wait. Redirecting to Deposit History...",
        });
      }

      setTimeout(() => {
        router.push("/user/transactions?type=DEPOSIT");
        router.refresh();
      }, 1600);
    } finally {
      setSubmittingUtr(false);
    }
  }

  if (loading) {
    return <div className="h-72 rounded-3xl bg-slate-200 animate-pulse" />;
  }

  if (!order) {
    return (
      <div className="wp-card p-8 text-center space-y-3">
        <p className="text-sm font-bold text-[#071940]">Missing Order Reference</p>
        <Link
          href="/user/accounts"
          className="inline-block text-xs font-semibold text-[#0875D1] hover:underline"
        >
          &larr; Back to My Accounts
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 wp-animate-in">
      {/* Unified 1XPay Navy Gradient Header */}
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-12 rounded-b-[26px] text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/user/accounts"
            className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white hover:bg-white/25 transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight truncate">UPI Payment</h1>
            <p className="text-[11px] text-white/80 font-mono truncate mt-0.5">{order}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[10px] font-bold shrink-0">
          <Lock className="w-3 h-3 text-[#38BDF8]" />
          256-Bit SSL
        </span>
      </div>

      {/* Overlapping Checkout Card */}
      <div className="-mt-7 relative z-10 bg-white rounded-3xl border border-[#ECEFF4] shadow-[0_10px_30px_rgba(7,25,64,0.08)] overflow-hidden">
        {/* Top Payable & Prominent Timer Strip */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#F8FAFC] to-[#EFF6FF] border-b border-[#ECEFF4] flex items-center justify-between gap-3">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#64748B]">
              Payable Amount
            </p>
            <p className="text-2xl font-extrabold text-[#071940] tabular-nums tracking-tight mt-0.5">
              {formatINR(amount)}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] shadow-2xs">
              <Clock className="w-4 h-4 shrink-0" />
              <span className="text-base font-extrabold tabular-nums tracking-tight leading-none">
                {String(Math.floor(countdown / 60)).padStart(2, "0")}:
                {String(countdown % 60).padStart(2, "0")}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EAF9F0] border border-[#BBF7D0] text-[#15803D] text-[10px] font-bold">
              <ShieldCheck className="w-3 h-3" />
              Verified UPI
            </span>
          </div>
        </div>

        {/* 2-Step Razorpay-style Gateway Bar */}
        <div className="px-5 py-2.5 bg-[#F8FAFC] border-b border-[#ECEFF4] flex items-center justify-between text-[11px] font-semibold text-[#475569]">
          <span className="inline-flex items-center gap-1.5 text-[#071940]">
            <span className="w-4 h-4 rounded-full bg-[#0875D1] text-white text-[10px] font-bold inline-flex items-center justify-center">
              1
            </span>
            Scan or Pay via UPI
          </span>
          <span className="text-[#CBD5E1]">&bull;&bull;&bull;</span>
          <span className="inline-flex items-center gap-1.5 text-[#071940]">
            <span className="w-4 h-4 rounded-full bg-[#071940] text-white text-[10px] font-bold inline-flex items-center justify-center">
              2
            </span>
            Submit 12-Digit UTR
          </span>
        </div>

        <div className="p-5 space-y-4">
          {resultBanner && (
            <div
              className={`p-3.5 rounded-2xl border flex items-center gap-2.5 text-xs font-bold ${
                resultBanner.kind === "success"
                  ? "bg-[#EAF9F0] border-[#BBF7D0] text-[#15803D]"
                  : "bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]"
              }`}
            >
              {resultBanner.kind === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <Clock className="w-4 h-4 shrink-0" />
              )}
              <span>{resultBanner.text}</span>
            </div>
          )}

          {cashier && (
            <>
              {/* Scan QR Code Card */}
              <div className="bg-[#F8FAFC] rounded-2xl border border-[#ECEFF4] p-4 flex flex-col items-center gap-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  Scan QR with any UPI App
                </p>
                <div className="p-2.5 bg-white rounded-2xl border border-[#ECEFF4] shadow-2xs">
                  <img
                    src={cashier.qrDataUrl}
                    alt="UPI Payment QR Code"
                    className="w-44 h-44 object-contain"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={cashier.qrDataUrl}
                    download={`1xpay-qr-${order}.png`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-[#DCE6F5] hover:border-[#0875D1] text-[#071940] text-[11px] font-bold transition"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0875D1]" />
                    Save QR
                  </a>
                  <a
                    href={cashier.upiLink}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0875D1] hover:bg-[#092D70] text-white text-[11px] font-bold transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open UPI App
                  </a>
                </div>
              </div>

              {/* Pay with Paytm / PhonePe */}
              {(cashier.paytmLink || cashier.phonepeLink) && (
                <div className="grid grid-cols-2 gap-2.5">
                  {cashier.paytmLink && (
                    <a
                      href={cashier.paytmLink}
                      className="h-11 rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] hover:border-[#0875D1] hover:bg-white flex items-center justify-center gap-2 text-xs font-bold text-[#071940] transition"
                    >
                      <img src="/assets/img/upi/paytm.png" alt="Paytm" className="w-4 h-4 object-contain" />
                      Pay with Paytm
                    </a>
                  )}
                  {cashier.phonepeLink && (
                    <a
                      href={cashier.phonepeLink}
                      className="h-11 rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] hover:border-[#0875D1] hover:bg-white flex items-center justify-center gap-2 text-xs font-bold text-[#071940] transition"
                    >
                      <img src="/assets/img/upi/phonepe.png" alt="PhonePe" className="w-4 h-4 object-contain" />
                      Pay with PhonePe
                    </a>
                  )}
                </div>
              )}

              {/* Highlighted UPI ID & Remark / Reference Cards */}
              <div className="space-y-2.5">
                <div className="rounded-2xl bg-[#F0F6FF] border border-[#BFDBFE] px-3.5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#0875D1]">
                      Pay to UPI ID
                    </p>
                    <p className="text-[13.5px] font-extrabold font-mono text-[#071940] truncate mt-0.5">
                      {cashier.upi}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(cashier.upi);
                      showToast("UPI ID copied", "success");
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#BFDBFE] text-[#0875D1] hover:bg-[#0875D1] hover:text-white text-[11px] font-bold transition cursor-pointer shrink-0 shadow-2xs"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </button>
                </div>

                {cashier.remark && (
                  <div className="rounded-2xl bg-[#F8FAFC] border border-[#DCE6F5] px-3.5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        Remark / Reference No
                      </p>
                      <p className="text-[13.5px] font-extrabold font-mono text-[#071940] truncate mt-0.5">
                        {cashier.remark}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(cashier.remark!);
                        showToast("Reference copied", "success");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#DCE6F5] text-[#071940] hover:border-[#0875D1] hover:text-[#0875D1] text-[11px] font-bold transition cursor-pointer shrink-0 shadow-2xs"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {/* UTR Input at top + Full-width Submit UTR Button below */}
          <form onSubmit={handleSubmitUtr} className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-bold text-[#071940] mb-1.5">
                Enter 12-Digit UTR After Payment
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={12}
                value={utrInput}
                onChange={(e) => setUtrInput(e.target.value.replace(/\D/g, "").slice(0, 12))}
                placeholder="Enter 12-digit UTR number"
                className="w-full h-11 px-3.5 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-sm text-[#071940] font-mono focus:outline-none focus:bg-white focus:border-[#0875D1]"
              />
            </div>

            <button
              type="submit"
              disabled={submittingUtr || Boolean(resultBanner)}
              className="w-full h-12 rounded-2xl font-bold text-white text-sm wp-fintech-card hover:opacity-95 active:scale-[0.98] flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 shadow-[0_8px_20px_rgba(9,45,112,0.22)]"
            >
              <ShieldCheck className="w-4 h-4" />
              {submittingUtr ? "Submitting UTR..." : "Submit UTR"}
            </button>
          </form>

          <p className="text-center text-[10.5px] font-medium text-[#7B8492]">
            Instant activation upon confirmation &bull; PCI-DSS Protected
          </p>
        </div>
      </div>
    </div>
  );
}

export default function UserPayPage() {
  return (
    <Suspense fallback={<div className="h-72 rounded-3xl bg-slate-200 animate-pulse" />}>
      <PayCheckoutContent />
    </Suspense>
  );
}
