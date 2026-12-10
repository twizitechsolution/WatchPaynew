"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Phone, Lock, ShieldCheck, ArrowLeft } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile: mobile.trim(),
          otp: otpSent ? otp.trim() : undefined,
          newPassword: otpSent ? newPassword : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Request failed");
        setLoading(false);
        return;
      }

      if (data.otpRequired) {
        setOtpSent(true);
        showToast(data.message, "info");
        setLoading(false);
        return;
      }

      showToast("Password reset successful.", "success");
      router.push("/login");
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="wp-mobile-frame bg-[#F5F6FA] min-h-screen flex flex-col justify-center px-5 py-8">
      <div className="space-y-5 wp-animate-in">
        <div className="wp-fintech-card rounded-[22px] p-5 text-white">
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center font-bold text-lg">
              W
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">WatchPay</h1>
              <p className="text-xs text-blue-100/80">Reset your password</p>
            </div>
          </div>
        </div>

        <div className="wp-card p-5">

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-[#B91C1C] font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">
              Registered Mobile Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                name="mobile"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="10-digit mobile number"
                required
                maxLength={10}
                disabled={otpSent}
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-[#CBD5E1] text-[#0F172A] placeholder-[#94A3B8] text-sm focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          {otpSent && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5">OTP</label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 text-[#047857] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    name="otp"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    required
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-[#0F172A] text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    name="newPassword"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    required
                    minLength={6}
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-[#CBD5E1] text-[#0F172A] text-sm focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl font-semibold text-white text-sm wp-fintech-card hover:opacity-95 active:scale-[0.98] transition cursor-pointer disabled:opacity-60 shadow-sm"
          >
            {loading ? "Processing..." : otpSent ? "Reset Password" : "Send OTP"}
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-[#1D4ED8] hover:underline font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </Link>
        </div>
        </div>
      </div>
    </div>
  );
}
