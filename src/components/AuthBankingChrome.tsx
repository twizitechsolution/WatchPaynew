"use client";

import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  TrendingUp,
  Activity,
  Zap,
} from "lucide-react";

const BANKING_PARTNERS = [
  { name: "SBI", logo: "/assets/img/banks/sbi.png" },
  { name: "HDFC", logo: "/assets/img/banks/hdfc.png" },
  { name: "ICICI", logo: "/assets/img/banks/icici.png" },
  { name: "Axis", logo: "/assets/img/banks/axis.png" },
  { name: "GPay", logo: "/assets/img/upi/gpay.png" },
  { name: "PhonePe", logo: "/assets/img/upi/phonepe.png" },
  { name: "Paytm", logo: "/assets/img/upi/paytm.png" },
  { name: "BHIM", logo: "/assets/img/upi/bhim.png" },
];

export function AuthHeroBanner({
  iconSrc,
  iconAlt,
  eyebrow,
  title,
  subtitle,
  badgeLabel = "256-Bit SSL",
}: {
  iconSrc: string;
  iconAlt: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  badgeLabel?: string;
}) {
  return (
    <div
      className="px-4 pt-5 pb-12 text-white relative overflow-hidden rounded-b-[30px]"
      style={{
        backgroundImage:
          "linear-gradient(145deg, rgba(7,25,64,0.92), rgba(8,117,209,0.82)), url('/assets/img/cards/atm-navy.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Top Integrated Brand & Status Strip (replaces white header) */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 tracking-tight">
            <span className="text-[16px] font-black text-white">WATCH</span>
            <span className="text-[16px] font-black text-[#38BDF8]">PAY</span>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 text-[10px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            LIVE
          </span>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-blue-100 text-[10px] font-semibold">
          <ShieldCheck className="w-3 h-3 text-[#38BDF8]" />
          {badgeLabel}
        </span>
      </div>

      {/* Main Hero Title */}
      <div className="flex items-center gap-3.5">
        <img
          src={iconSrc}
          alt={iconAlt}
          className="w-12 h-12 rounded-2xl object-cover shadow-lg border border-white/25 shrink-0"
        />
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#7DD3FC]">
            {eyebrow}
          </p>
          <h1 className="text-[21px] font-bold tracking-tight leading-tight mt-0.5">{title}</h1>
          <p className="text-[12px] text-blue-100/85 mt-0.5">{subtitle}</p>
        </div>
      </div>

      {/* Designed Banking & Trading Feature Cards */}
      <div className="mt-5 grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm p-2.5 flex flex-col items-center text-center shadow-inner">
          <div className="w-7 h-7 rounded-lg bg-amber-400/20 border border-amber-300/30 flex items-center justify-center mb-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-amber-300" />
          </div>
          <p className="text-[14px] font-extrabold text-white leading-none">12%</p>
          <p className="text-[9px] font-semibold uppercase tracking-wider text-blue-100/80 mt-1">
            Commission
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm p-2.5 flex flex-col items-center text-center shadow-inner">
          <div className="w-7 h-7 rounded-lg bg-emerald-400/20 border border-emerald-300/30 flex items-center justify-center mb-1.5">
            <Activity className="w-3.5 h-3.5 text-emerald-300" />
          </div>
          <p className="text-[14px] font-extrabold text-emerald-300 leading-none">24/7</p>
          <p className="text-[9px] font-semibold uppercase tracking-wider text-blue-100/80 mt-1">
            Live Payouts
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm p-2.5 flex flex-col items-center text-center shadow-inner">
          <div className="w-7 h-7 rounded-lg bg-sky-400/20 border border-sky-300/30 flex items-center justify-center mb-1.5">
            <Zap className="w-3.5 h-3.5 text-sky-300" />
          </div>
          <p className="text-[14px] font-extrabold text-white leading-none">Instant</p>
          <p className="text-[9px] font-semibold uppercase tracking-wider text-blue-100/80 mt-1">
            UPI &amp; IMPS
          </p>
        </div>
      </div>
    </div>
  );
}

export function AuthSegmentedTabs({ active }: { active: "login" | "register" }) {
  return (
    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] mb-4">
      <Link
        href="/login"
        className={`h-9 rounded-lg text-[12px] font-bold flex items-center justify-center transition ${
          active === "login"
            ? "bg-gradient-to-r from-[#071940] to-[#0875D1] text-white shadow-sm"
            : "text-[#64748B] hover:text-[#071940]"
        }`}
      >
        Sign In
      </Link>
      <Link
        href="/register"
        className={`h-9 rounded-lg text-[12px] font-bold flex items-center justify-center transition ${
          active === "register"
            ? "bg-gradient-to-r from-[#071940] to-[#0875D1] text-white shadow-sm"
            : "text-[#64748B] hover:text-[#071940]"
        }`}
      >
        Create Account
      </Link>
    </div>
  );
}

export function AuthBankingFooter() {
  return (
    <div className="space-y-3.5 mt-4">
      {/* Supported Banking & UPI Partners */}
      <div className="bg-white rounded-[18px] border border-[#ECEFF4] shadow-[0_4px_16px_rgba(7,25,64,0.04)] p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#071940]">
              Supported Banking &amp; UPI
            </p>
            <p className="text-[10px] text-[#7B8492] mt-0.5">
              Verified settlement &amp; payout channels
            </p>
          </div>
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#EAF3FF] text-[#0875D1]">
            NPCI &amp; IMPS
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {BANKING_PARTNERS.map((partner) => (
            <div
              key={partner.name}
              className="rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] py-2 px-1.5 flex flex-col items-center justify-center gap-1"
            >
              <img
                src={partner.logo}
                alt={partner.name}
                className="w-6 h-6 object-contain rounded"
              />
              <span className="text-[10px] font-semibold text-[#475569] leading-none">
                {partner.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Bank-Grade Security & Settlement Architecture */}
      <div className="bg-white rounded-[18px] border border-[#ECEFF4] shadow-[0_4px_16px_rgba(7,25,64,0.04)] p-3.5">
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] border-t-2 border-t-[#0875D1] p-2.5 flex flex-col items-center text-center">
            <div className="w-8 h-8 rounded-lg bg-[#EAF3FF] flex items-center justify-center mb-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0875D1]" />
            </div>
            <p className="text-[11px] font-bold text-[#071940] leading-tight">256-Bit TLS</p>
            <p className="text-[10px] text-[#64748B] mt-0.5 leading-tight">Bank-grade SSL</p>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] border-t-2 border-t-[#16A34A] p-2.5 flex flex-col items-center text-center">
            <div className="w-8 h-8 rounded-lg bg-[#EAF9F0] flex items-center justify-center mb-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            </div>
            <p className="text-[11px] font-bold text-[#071940] leading-tight">Verified</p>
            <p className="text-[10px] text-[#64748B] mt-0.5 leading-tight">Instant bank sync</p>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] border-t-2 border-t-[#7C3AED] p-2.5 flex flex-col items-center text-center">
            <div className="w-8 h-8 rounded-lg bg-[#F4ECFF] flex items-center justify-center mb-1.5">
              <Lock className="w-4 h-4 text-[#7C3AED]" />
            </div>
            <p className="text-[11px] font-bold text-[#071940] leading-tight">24/7 Vault</p>
            <p className="text-[10px] text-[#64748B] mt-0.5 leading-tight">Protected payouts</p>
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-[#7B8492] pb-2">
        Merchant Settlement Network &middot; Regulated &amp; Encrypted
      </p>
    </div>
  );
}
