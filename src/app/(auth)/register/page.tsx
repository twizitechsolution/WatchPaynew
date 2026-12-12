"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { User, Phone, Lock, Eye, EyeOff, Gift, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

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
    <div className="wp-mobile-frame bg-[#F5F6FA] min-h-screen flex flex-col">
      {/* Top Banking Header Bar */}
      <header className="h-14 bg-white px-4 flex items-center justify-between border-b border-[#ECEFF4] shrink-0">
        <div className="flex items-center gap-1">
          <span className="text-[18px] font-extrabold tracking-tight text-[#071940]">WATCH</span>
          <span className="text-[18px] font-extrabold tracking-tight text-[#0875D1]">PAY</span>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-[#EAF9F0] text-[#16A34A] text-[10px] font-bold inline-flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          256-Bit SSL
        </span>
      </header>

      {/* Metallic Navy Banking Hero Banner */}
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
            src="/assets/img/icons/action-add.jpg"
            alt="Create Account"
            className="w-12 h-12 rounded-2xl object-cover border border-white/25 shadow-sm shrink-0"
          />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-blue-100/80">
              Partner Onboarding
            </p>
            <h1 className="text-xl font-bold tracking-tight mt-0.5">Create Your Account</h1>
            <p className="text-xs text-white/80 mt-0.5">
              Start receiving verified bank &amp; UPI settlements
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
              className="w-full h-11 rounded-xl font-bold text-white text-sm wp-fintech-card hover:opacity-95 active:scale-[0.98] transition cursor-pointer disabled:opacity-60 shadow-sm"
            >
              {loading ? "Processing..." : otpStep ? "Verify & Create Account" : "Continue"}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#7B8492]">
            Already have an account?{" "}
            <Link href="/login" className="text-[#0875D1] hover:underline font-bold">
              Sign In
            </Link>
          </p>
        </div>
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
