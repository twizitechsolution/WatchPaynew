"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { User, Phone, Lock, Eye, EyeOff, Gift, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import {
  AuthHeader,
  AuthHeroBanner,
  AuthSegmentedTabs,
  AuthBankingFooter,
} from "@/components/AuthBankingChrome";

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [refCode, setRefCode] = useState(searchParams.get("ref") || "");
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          mobile: mobile.trim(),
          password,
          ref: refCode.trim() || undefined,
          otp: otpStep ? otp.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Registration failed");
        setLoading(false);
        return;
      }

      if (data.otpRequired) {
        setOtpStep(true);
        showToast(data.message, "info");
        setLoading(false);
        return;
      }

      router.push("/user");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="wp-mobile-frame bg-[#F5F6FA] min-h-screen flex flex-col pb-6">
      <AuthHeader badgeLabel="256-Bit SSL" />

      <AuthHeroBanner
        iconSrc="/assets/img/icons/action-add.jpg"
        iconAlt="Create Account"
        eyebrow="Partner Onboarding"
        title="Create Your Account"
        subtitle="Start receiving verified bank & UPI settlements"
      />

      <div className="px-4 -mt-7 relative z-10">
        <div className="bg-white rounded-[20px] border border-[#ECEFF4] shadow-[0_8px_24px_rgba(7,25,64,0.06)] p-5">
          <AuthSegmentedTabs active="register" />
          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-[#DC2626] font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#303B4D] mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#7B8492] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter full name"
                  required
                  disabled={otpStep}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F5F6FA] border border-[#ECEFF4] text-[#303B4D] placeholder-[#7B8492] text-sm font-medium focus:outline-none focus:bg-white focus:border-[#0875D1]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#303B4D] mb-1">Mobile Number</label>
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
                  disabled={otpStep}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F5F6FA] border border-[#ECEFF4] text-[#303B4D] placeholder-[#7B8492] text-sm font-medium focus:outline-none focus:bg-white focus:border-[#0875D1]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#303B4D] mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7B8492] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  required
                  minLength={6}
                  disabled={otpStep}
                  className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#F5F6FA] border border-[#ECEFF4] text-[#303B4D] placeholder-[#7B8492] text-sm font-medium focus:outline-none focus:bg-white focus:border-[#0875D1]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7B8492] p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#303B4D] mb-1">
                Referral Code (Optional)
              </label>
              <div className="relative">
                <Gift className="w-4 h-4 text-[#7B8492] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="ref"
                  value={refCode}
                  onChange={(e) => setRefCode(e.target.value.toUpperCase())}
                  placeholder="Enter referral code"
                  disabled={otpStep}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F5F6FA] border border-[#ECEFF4] text-[#303B4D] placeholder-[#7B8492] text-sm font-medium focus:outline-none focus:bg-white focus:border-[#0875D1]"
                />
              </div>
            </div>

            {otpStep && (
              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1">OTP</label>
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
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl font-semibold text-white text-[14px] bg-gradient-to-r from-[#071940] to-[#0875D1] hover:opacity-95 active:scale-[0.98] transition cursor-pointer disabled:opacity-60 shadow-sm"
            >
              {loading ? "Processing..." : otpStep ? "Verify & Create Account" : "Continue"}
            </button>
          </form>
        </div>

        <AuthBankingFooter />
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="wp-mobile-frame bg-[#F6F8FB] min-h-screen" />}>
      <RegisterFormContent />
    </Suspense>
  );
}
