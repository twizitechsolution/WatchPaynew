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
    <div className="wp-mobile-frame bg-[#F5F6FA] min-h-screen flex flex-col">
      {/* Top Banking Header Bar */}
      <header className="h-14 bg-white px-4 flex items-center justify-between border-b border-[#ECEFF4] shrink-0">
        <div className="flex items-center gap-1">
          <span className="text-[18px] font-extrabold tracking-tight text-[#071940]">WATCH</span>
          <span className="text-[18px] font-extrabold tracking-tight text-[#0875D1]">PAY</span>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-[#EAF3FF] text-[#0875D1] text-[10px] font-bold inline-flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          Account Recovery
        </span>
      </header>

      {/* Metallic Navy Hero Banner */}
      <div className="relative overflow-hidden wp-fintech-card px-5 pt-6 pb-14 rounded-b-[28px] text-white">
        <img
          src="/assets/img/cards/atm-navy.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#071940]/45 via-transparent to-[#040D24]/65 pointer-events-none"
        />
        <div className="relative z-10 flex items-center gap-3.5">
          <img
            src="/assets/img/icons/shortcut-vip.jpg"
            alt="Reset Password"
            className="w-12 h-12 rounded-2xl object-cover border border-white/25 shadow-sm shrink-0"
          />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-blue-100/80">
              Security Verification
            </p>
            <h1 className="text-xl font-bold tracking-tight mt-0.5">Reset Password</h1>
            <p className="text-xs text-white/80 mt-0.5">
              Verify your registered mobile number via OTP
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 -mt-8 relative z-10 pb-8">
        <div className="bg-white rounded-3xl border border-[#ECEFF4] shadow-[0_10px_30px_rgba(7,25,64,0.08)] p-5">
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
              className="w-full h-11 rounded-xl font-bold text-white text-sm wp-fintech-card hover:opacity-95 active:scale-[0.98] transition cursor-pointer disabled:opacity-60 shadow-sm"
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
      </div>
    </div>
  );
}
