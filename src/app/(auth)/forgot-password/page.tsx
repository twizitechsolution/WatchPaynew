"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Phone, Lock, ShieldCheck, ArrowLeft } from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import {
  AuthHeader,
  AuthHeroBanner,
  AuthBankingFooter,
} from "@/components/AuthBankingChrome";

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
    <div className="wp-mobile-frame bg-[#F5F6FA] min-h-screen flex flex-col pb-6">
      <AuthHeader badgeLabel="Account Recovery" />

      <AuthHeroBanner
        iconSrc="/assets/img/icons/shortcut-vip.jpg"
        iconAlt="Reset Password"
        eyebrow="Security Verification"
        title="Reset Password"
        subtitle="Verify your registered mobile number via OTP"
      />

      <div className="px-4 -mt-7 relative z-10">
        <div className="bg-white rounded-[20px] border border-[#ECEFF4] shadow-[0_8px_24px_rgba(7,25,64,0.06)] p-5">
          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-[#DC2626] font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                Registered Mobile Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#7B8492] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  name="mobile"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="10-digit mobile number"
                  required
                  maxLength={10}
                  disabled={otpSent}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F5F6FA] border border-[#ECEFF4] text-[#303B4D] placeholder-[#7B8492] text-sm font-medium focus:outline-none focus:bg-white focus:border-[#0875D1]"
                />
              </div>
            </div>

            {otpSent && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">OTP</label>
                  <div className="relative">
                    <ShieldCheck className="w-4 h-4 text-[#16A34A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      name="otp"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="Enter 6-digit OTP"
                      required
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#EAF9F0] border border-emerald-300 text-[#303B4D] text-sm font-semibold focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#7B8492] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      name="newPassword"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      required
                      minLength={6}
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F5F6FA] border border-[#ECEFF4] text-[#303B4D] text-sm font-medium focus:outline-none focus:bg-white focus:border-[#0875D1]"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl font-semibold text-white text-[14px] bg-gradient-to-r from-[#071940] to-[#0875D1] hover:opacity-95 active:scale-[0.98] transition cursor-pointer disabled:opacity-60 shadow-sm"
            >
              {loading ? "Processing..." : otpSent ? "Reset Password" : "Send OTP"}
            </button>
          </form>

          <div className="mt-5 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs text-[#0875D1] hover:underline font-bold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </Link>
          </div>
        </div>

        <AuthBankingFooter />
      </div>
    </div>
  );
}
