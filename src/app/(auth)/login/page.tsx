"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Phone, Lock, Eye, EyeOff, MessageSquare, X, ShieldCheck, CheckCircle2 } from "lucide-react";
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
    <div className="wp-mobile-frame bg-[#F5F6FA] min-h-screen flex flex-col justify-between pb-8">
      <div>
        {/* Crisp White Top Header matching Home Page */}
        <header className="bg-white border-b border-[#ECEFF4] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-[18px] font-black tracking-tight text-[#071940]">WATCH</span>
            <span className="text-[18px] font-black tracking-tight text-[#0875D1]">PAY</span>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EAF3FF] text-[#0875D1] text-[11px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            256-Bit SSL
          </span>
        </header>

        {/* Metallic Navy Banking Hero Banner */}
        <div
          className="px-5 pt-6 pb-12 text-white relative overflow-hidden"
          style={{
            backgroundImage:
              "linear-gradient(135deg, rgba(7,25,64,0.88), rgba(8,117,209,0.78)), url('/assets/img/cards/atm-navy.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/img/icons/shortcut-vip.jpg"
              alt="WatchPay Secure Vault"
              className="w-12 h-12 rounded-2xl object-cover shadow-md border border-white/25 shrink-0"
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
                Merchant Banking Portal
              </p>
              <h1 className="text-[20px] font-bold tracking-tight leading-tight mt-0.5">
                Welcome Back
              </h1>
              <p className="text-[12px] text-blue-100/85 mt-0.5">
                Sign in to manage linked cards &amp; settlements
              </p>
            </div>
          </div>
        </div>

        {/* Overlapping White Form Card */}
        <div className="px-4 -mt-6 relative z-10 space-y-4">
          <div className="bg-white rounded-[20px] border border-[#ECEFF4] shadow-[0_8px_24px_rgba(7,25,64,0.06)] p-5">
            {error && (
              <div className="mb-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-[12px] text-[#B91C1C] font-medium">
                {error}
              </div>
            )}

            <form id="loginForm" onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold text-[#303B4D] mb-1.5">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#7B8492] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    name="mobile"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="Enter 10-digit mobile"
                    required
                    maxLength={10}
                    autoComplete="tel"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-[#071940] placeholder-[#94A3B8] text-[13px] font-medium focus:outline-none focus:bg-white focus:border-[#0875D1] focus:ring-2 focus:ring-blue-600/15 transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[12px] font-semibold text-[#303B4D]">
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-[12px] font-semibold text-[#0875D1] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#7B8492] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="loginPassword"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    required
                    autoComplete="current-password"
                    className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-[#071940] placeholder-[#94A3B8] text-[13px] font-medium focus:outline-none focus:bg-white focus:border-[#0875D1] focus:ring-2 focus:ring-blue-600/15 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7B8492] hover:text-[#071940] p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                id="loginSubmit"
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl font-semibold text-white text-[14px] bg-gradient-to-r from-[#071940] to-[#0875D1] hover:opacity-95 active:scale-[0.98] transition flex items-center justify-center disabled:opacity-60 cursor-pointer shadow-sm"
              >
                {loading ? "Signing In..." : "Sign In"}
              </button>
            </form>

            <p className="mt-5 text-center text-[12px] text-[#7B8492]">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="text-[#0875D1] hover:underline font-semibold">
                Create Account
              </Link>
            </p>
          </div>

          {/* Banking Trust Badges */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-white rounded-xl border border-[#ECEFF4] p-2.5 flex flex-col items-center text-center">
              <ShieldCheck className="w-4 h-4 text-[#0875D1] mb-1" />
              <span className="text-[11px] font-semibold text-[#303B4D]">Encrypted</span>
            </div>
            <div className="bg-white rounded-xl border border-[#ECEFF4] p-2.5 flex flex-col items-center text-center">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] mb-1" />
              <span className="text-[11px] font-semibold text-[#303B4D]">Verified</span>
            </div>
            <div className="bg-white rounded-xl border border-[#ECEFF4] p-2.5 flex flex-col items-center text-center">
              <Lock className="w-4 h-4 text-[#071940] mb-1" />
              <span className="text-[11px] font-semibold text-[#303B4D]">24/7 Safe</span>
            </div>
          </div>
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
