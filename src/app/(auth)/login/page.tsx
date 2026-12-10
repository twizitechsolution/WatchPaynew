"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Phone, Lock, Eye, EyeOff, MessageSquare, X } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";

export default function LoginPage() {
  const router = useRouter();

  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [chatOpen, setChatOpen] = useState(false);
  const [chatStep, setChatStep] = useState(1);
  const [chatCategory, setChatCategory] = useState("");
  const [chatUid, setChatUid] = useState("");
  const [chatIssue, setChatIssue] = useState("");
  const [chatSent, setChatSent] = useState(false);
  const [chatMessages, setChatMessages] = useState<
    { role: "user" | "admin"; text: string; time: string }[]
  >([]);
  const [chatReply, setChatReply] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!/^\d{10}$/.test(mobile.trim())) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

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
      router.push("/user");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  function handleSendWizard() {
    if (!chatIssue.trim()) return;
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setChatMessages([
      {
        role: "user",
        text: `SUPPORT REQUEST\nCategory: ${chatCategory}\nUID: ${chatUid}\nIssue: ${chatIssue}`,
        time: now,
      },
      {
        role: "admin",
        text: "Thank you for contacting WatchPay Support. An agent will review your request shortly.",
        time: now,
      },
    ]);
    setChatSent(true);
  }

  function handleChatFollowup(e: React.FormEvent) {
    e.preventDefault();
    if (!chatReply.trim()) return;
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setChatMessages((prev) => [...prev, { role: "user", text: chatReply.trim(), time: now }]);
    setChatReply("");
  }

  return (
    <div className="wp-mobile-frame bg-[#F5F6FA] min-h-screen flex flex-col justify-between px-5 py-8">
      <div className="my-auto space-y-5 wp-animate-in">
        {/* Fintech Brand Header Card */}
        <div className="wp-fintech-card rounded-[22px] p-5 text-white">
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center font-bold text-lg tracking-tight">
              W
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">WatchPay</h1>
              <p className="text-xs text-blue-100/80">Fintech Settlement &amp; Payouts</p>
            </div>
          </div>
          <p className="relative z-10 mt-4 text-sm font-medium text-white/95">
            Sign in to your account
          </p>
          <p className="relative z-10 text-xs text-blue-100/75 mt-0.5">
            Access live collections, bank accounts &amp; instant withdrawals
          </p>
        </div>

        <div className="wp-card p-5">

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-[#B91C1C] font-medium">
            {error}
          </div>
        )}

        <form id="loginForm" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">
              Mobile Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="tel"
                name="mobile"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="Enter 10-digit mobile"
                required
                maxLength={10}
                autoComplete="tel"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-[#CBD5E1] text-[#0F172A] placeholder-[#94A3B8] text-sm focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15 transition"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-[#475569]">Password</label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-[#1D4ED8] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="loginPassword"
                type={showPassword ? "text" : "password"}
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                autoComplete="current-password"
                className="w-full h-11 pl-10 pr-10 rounded-xl bg-white border border-[#CBD5E1] text-[#0F172A] placeholder-[#94A3B8] text-sm focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] p-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            id="loginSubmit"
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl font-semibold text-white text-sm wp-fintech-card hover:opacity-95 active:scale-[0.98] transition flex items-center justify-center disabled:opacity-60 cursor-pointer shadow-sm"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#64748B]">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-[#1D4ED8] hover:underline font-semibold">
            Create Account
          </Link>
        </p>
        </div>
      </div>

      {/* Support Chat Launcher */}
      <button
        id="wpChatLauncher"
        type="button"
        onClick={() => setChatOpen((o) => !o)}
        aria-label="Open Support Chat"
        className="fixed bottom-5 right-5 z-40 w-12 h-12 rounded-2xl wp-fintech-card text-white shadow-lg flex items-center justify-center hover:opacity-95 active:scale-95 transition cursor-pointer"
      >
        <MessageSquare className="w-5 h-5" />
      </button>

      {chatOpen && (
        <div className="fixed bottom-20 right-5 z-50 w-[320px] max-w-[calc(100vw-2.5rem)] rounded-xl bg-white border border-[#E2E8F0] shadow-xl overflow-hidden">
          <div className="px-4 py-3 bg-[#0F172A] text-white flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">WatchPay Support</p>
              <p className="text-[11px] text-slate-300">Help Desk</p>
            </div>
            <button type="button" onClick={() => setChatOpen(false)} className="text-slate-300 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4">
            {!chatSent ? (
              <div className="space-y-3">
                <p className="text-xs text-[#1D4ED8] font-medium">Step {chatStep} of 3</p>
                {chatStep === 1 && (
                  <>
                    <CustomSelect
                      value={chatCategory}
                      onChange={setChatCategory}
                      placeholder="Choose an issue..."
                      options={[
                        { value: "Login Issue", label: "Login Issue" },
                        { value: "Account Activation", label: "Account Activation" },
                        { value: "Withdrawal Delay", label: "Withdrawal Delay" },
                        { value: "Other", label: "Other" },
                      ]}
                    />
                    <button
                      type="button"
                      onClick={() => chatCategory && setChatStep(2)}
                      className="w-full h-9 rounded-lg bg-[#0F172A] text-white text-sm font-medium"
                    >
                      Next
                    </button>
                  </>
                )}
                {chatStep === 2 && (
                  <>
                    <input
                      type="text"
                      value={chatUid}
                      onChange={(e) => setChatUid(e.target.value)}
                      placeholder="Your UID or Mobile"
                      className="w-full h-10 px-3 rounded-lg bg-white border border-[#CBD5E1] text-sm text-[#0F172A]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setChatStep(1)}
                        className="flex-1 h-9 rounded-lg border border-[#CBD5E1] text-[#475569] text-sm font-medium"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={() => chatUid.trim() && setChatStep(3)}
                        className="flex-1 h-9 rounded-lg bg-[#0F172A] text-white text-sm font-medium"
                      >
                        Next
                      </button>
                    </div>
                  </>
                )}
                {chatStep === 3 && (
                  <>
                    <textarea
                      rows={3}
                      value={chatIssue}
                      onChange={(e) => setChatIssue(e.target.value)}
                      placeholder="Describe your issue..."
                      className="w-full p-3 rounded-lg bg-white border border-[#CBD5E1] text-sm text-[#0F172A]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setChatStep(2)}
                        className="flex-1 h-9 rounded-lg border border-[#CBD5E1] text-[#475569] text-sm font-medium"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={handleSendWizard}
                        className="flex-1 h-9 rounded-lg bg-[#047857] text-white text-sm font-medium"
                      >
                        Send
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                  {chatMessages.map((m, i) => (
                    <div
                      key={i}
                      className={`p-2.5 rounded-lg text-xs whitespace-pre-line ${
                        m.role === "user"
                          ? "bg-[#EFF6FF] text-[#0F172A] ml-4"
                          : "bg-[#F8FAFC] text-[#0F172A] mr-4 border border-[#E2E8F0]"
                      }`}
                    >
                      <div>{m.text}</div>
                      <div className="text-[10px] text-[#64748B] mt-1">
                        {m.role === "user" ? "You" : "Support"} &middot; {m.time}
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleChatFollowup} className="flex gap-2">
                  <input
                    type="text"
                    value={chatReply}
                    onChange={(e) => setChatReply(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 h-9 px-3 rounded-lg bg-white border border-[#CBD5E1] text-xs text-[#0F172A]"
                  />
                  <button
                    type="submit"
                    className="px-3 h-9 rounded-lg bg-[#0F172A] text-white text-xs font-medium"
                  >
                    Send
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
