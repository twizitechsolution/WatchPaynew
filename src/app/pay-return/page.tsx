"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, XCircle, ShieldCheck } from "lucide-react";

interface OrderStatusData {
  status: "pending" | "approved" | "failed" | "rejected";
  amount: number;
  mchOrderNo: string;
  utrRef?: string | null;
}

function PayReturnContent() {
  const searchParams = useSearchParams();
  const order = searchParams.get("order") || "";

  const [data, setData] = useState<OrderStatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!order) {
      setError("Invalid or missing order reference.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    let attempts = 0;

    const checkStatus = async () => {
      try {
        const res = await fetch(`/api/watchpay/status?order=${encodeURIComponent(order)}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (cancelled) return;
        if (!json.success) {
          setError(json.message || "Unable to verify payment status.");
          setLoading(false);
          return;
        }
        setData({
          status: json.status,
          amount: json.amount,
          mchOrderNo: json.mchOrderNo,
          utrRef: json.utrRef,
        });
        setLoading(false);

        if (json.status === "pending" && attempts < 6) {
          attempts++;
          setTimeout(() => {
            if (!cancelled) void checkStatus();
          }, 2500);
        }
      } catch {
        if (!cancelled) {
          setError("Network error verifying payment.");
          setLoading(false);
        }
      }
    };

    void checkStatus();
    return () => {
      cancelled = true;
    };
  }, [order]);

  // Auto-redirect after 1.5 seconds when approved
  useEffect(() => {
    if (!data || data.status !== "approved") return;
    const timer = setTimeout(() => {
      try {
        if (window.top) {
          window.top.location.href = "/user/accounts";
        } else {
          window.location.href = "/user/accounts";
        }
      } catch {
        window.location.href = "/user/accounts";
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [data]);

  return (
    <div className="wp-mobile-frame bg-[#F5F6FA] min-h-screen flex flex-col justify-center p-4">
      <div className="bg-white rounded-3xl border border-[#ECEFF4] shadow-[0_12px_36px_rgba(7,25,64,0.08)] p-6 text-center space-y-4">
        {loading ? (
          <div className="py-8 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF3FF] text-[#0875D1] flex items-center justify-center mx-auto animate-pulse">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-[#071940]">Verifying Payment...</p>
            <p className="text-xs text-[#64748B]">Checking live confirmation with WatchPay gateway</p>
          </div>
        ) : error ? (
          <>
            <div className="w-14 h-14 rounded-2xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
              <XCircle className="w-7 h-7" />
            </div>
            <h1 className="text-lg font-bold text-[#071940]">Verification Error</h1>
            <p className="text-xs text-[#64748B]">{error}</p>
            <a
              href="/user/accounts"
              target="_top"
              className="block w-full h-11 leading-[44px] rounded-xl wp-fintech-card text-white text-sm font-semibold"
            >
              Back to My Accounts
            </a>
          </>
        ) : data?.status === "approved" ? (
          <>
            <div className="w-14 h-14 rounded-2xl bg-[#EAF9F0] text-[#16A34A] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h1 className="text-lg font-bold text-[#071940]">Payment Successful!</h1>
            <p className="text-xs text-[#64748B]">
              Security deposit of <strong>₹{data.amount.toLocaleString("en-IN")}</strong> verified. Your account is now activated.
            </p>
            <div className="rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] p-3 text-xs text-left space-y-1">
              <div className="flex justify-between">
                <span className="text-[#7B8492]">Order No</span>
                <span className="font-mono font-semibold text-[#303B4D]">{data.mchOrderNo}</span>
              </div>
              {data.utrRef && (
                <div className="flex justify-between">
                  <span className="text-[#7B8492]">UTR / Ref</span>
                  <span className="font-mono font-semibold text-[#303B4D]">{data.utrRef}</span>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <a
                href="/user/transactions"
                target="_top"
                className="h-11 rounded-xl border border-[#ECEFF4] bg-[#F5F6FA] text-[#303B4D] text-xs font-bold flex items-center justify-center"
              >
                View Transaction History
              </a>
              <a
                href="/user/accounts"
                target="_top"
                className="h-11 rounded-xl wp-fintech-card text-white text-xs font-bold flex items-center justify-center"
              >
                My Accounts
              </a>
            </div>
          </>
        ) : data?.status === "pending" ? (
          <>
            <div className="w-14 h-14 rounded-2xl bg-[#FFF7E6] text-[#D97706] flex items-center justify-center mx-auto">
              <Clock className="w-7 h-7" />
            </div>
            <h1 className="text-lg font-bold text-[#071940]">Verification Pending</h1>
            <p className="text-xs text-[#64748B] leading-relaxed">
              We have not received bank confirmation yet. Wrong or fake UTR submissions will automatically fail and will not be credited.
            </p>
            <a
              href="/user/transactions"
              target="_top"
              className="block w-full h-11 leading-[44px] rounded-xl wp-fintech-card text-white text-sm font-semibold"
            >
              View Transaction History
            </a>
          </>
        ) : (
          <>
            <div className="w-14 h-14 rounded-2xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
              <XCircle className="w-7 h-7" />
            </div>
            <h1 className="text-lg font-bold text-[#071940]">Payment Failed</h1>
            <p className="text-xs text-[#64748B]">
              This payment could not be confirmed by WatchPay and was not credited.
            </p>
            <a
              href="/user/accounts"
              target="_top"
              className="block w-full h-11 leading-[44px] rounded-xl wp-fintech-card text-white text-sm font-semibold"
            >
              Return to My Accounts
            </a>
          </>
        )}
      </div>
    </div>
  );
}

export default function PayReturnPage() {
  return (
    <Suspense fallback={<div className="wp-mobile-frame bg-[#F5F6FA] min-h-screen" />}>
      <PayReturnContent />
    </Suspense>
  );
}
