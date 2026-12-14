"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Phone, Lock, Eye, EyeOff } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: mobile.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Invalid credentials");
        setLoading(false);
        return;
      }

      const meRes = await fetch("/api/auth/me", { cache: "no-store" });
      const me = await meRes.json();
      if (!me.success || me.user?.role !== "ADMIN") {
        await fetch("/api/auth/logout", { method: "POST" });
        setError("Access denied. Administrator privileges required.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F6FA] flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] bg-white rounded-3xl border border-[#ECEFF4] shadow-[0_12px_36px_rgba(9,45,112,0.08)] overflow-hidden">
        <div className="wp-fintech-card p-6 text-white">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <img
                src="/assets/img/1xpay-logo.png?v=2"
                alt="1XPay"
                className="h-7 w-auto object-contain mb-0.5 shrink-0"
              />
              <h1 className="sr-only">1XPay Admin</h1>
              <p className="text-xs text-blue-100/80">Operations &amp; Management Portal</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-[#DC2626] font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
              Admin Mobile ID
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#7B8492] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="Enter 10-digit admin ID"
                required
                maxLength={10}
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-[#ECEFF4] text-sm text-[#303B4D] focus:outline-none focus:border-[#0875D1]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#7B8492] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                required
                className="w-full h-11 pl-10 pr-10 rounded-xl bg-white border border-[#ECEFF4] text-sm text-[#303B4D] focus:outline-none focus:border-[#0875D1]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7B8492] hover:text-[#303B4D] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl wp-fintech-card text-white text-sm font-semibold hover:opacity-95 active:scale-[0.98] transition cursor-pointer disabled:opacity-60"
          >
            {loading ? "Signing In..." : "Sign In to Admin Panel"}
          </button>
        </form>
      </div>
    </div>
  );
}
