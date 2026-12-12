"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, CheckCircle2, Lock } from "lucide-react";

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

export function AuthHeader({ badgeLabel = "256-Bit SSL" }: { badgeLabel?: string }) {
  return (
    <header className="h-14 bg-white border-b border-[#ECEFF4] px-4 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1">
          <span className="text-[18px] font-black tracking-tight text-[#071940]">WATCH</span>
          <span className="text-[18px] font-black tracking-tight text-[#0875D1]">PAY</span>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAF9F0] text-[#15803D] text-[10px] font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
          LIVE
        </span>
      </div>
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EAF3FF] text-[#0875D1] text-[11px] font-semibold">
        <ShieldCheck className="w-3.5 h-3.5" />
        {badgeLabel}
      </span>
    </header>
  );
}

export function AuthHeroBanner({
  iconSrc,
  iconAlt,
  eyebrow,
  title,
  subtitle,
}: {
  iconSrc: string;
  iconAlt: string;
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div
      className="px-4 pt-5 pb-12 text-white relative overflow-hidden rounded-b-[26px]"
      style={{
        backgroundImage:
          "linear-gradient(135deg, rgba(7,25,64,0.88), rgba(8,117,209,0.78)), url('/assets/img/cards/atm-navy.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="flex items-center gap-3.5">
        <img
          src={iconSrc}
          alt={iconAlt}
          className="w-12 h-12 rounded-2xl object-cover shadow-md border border-white/25 shrink-0"
        />
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-blue-200">
            {eyebrow}
          </p>
          <h1 className="text-[20px] font-bold tracking-tight leading-tight mt-0.5">{title}</h1>
          <p className="text-[12px] text-blue-100/85 mt-0.5">{subtitle}</p>
        </div>
      </div>

      {/* Banking & Trading Metrics Strip */}
      <div className="mt-4 rounded-xl bg-white/10 border border-white/15 backdrop-blur-[2px] px-3 py-2 grid grid-cols-3 divide-x divide-white/15 text-center">
        <div>
          <p className="text-[13px] font-bold text-white leading-tight">12%</p>
          <p className="text-[10px] text-blue-100/80 mt-0.5">Commission</p>
        </div>
        <div>
          <p className="text-[13px] font-bold text-emerald-300 leading-tight">24/7</p>
          <p className="text-[10px] text-blue-100/80 mt-0.5">Live Payouts</p>
        </div>
        <div>
          <p className="text-[13px] font-bold text-white leading-tight">Instant</p>
          <p className="text-[10px] text-blue-100/80 mt-0.5">UPI &amp; IMPS</p>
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
      <div className="bg-white rounded-[18px] border border-[#ECEFF4] shadow-[0_4px_14px_rgba(7,25,64,0.04)] p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#303B4D]">
            Supported Banking &amp; UPI
          </p>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EAF3FF] text-[#0875D1]">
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
      <div className="bg-white rounded-[18px] border border-[#ECEFF4] shadow-[0_4px_14px_rgba(7,25,64,0.04)] p-3.5">
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] p-2.5 flex flex-col items-center text-center">
            <div className="w-8 h-8 rounded-lg bg-[#EAF3FF] flex items-center justify-center mb-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0875D1]" />
            </div>
            <p className="text-[11px] font-bold text-[#071940] leading-tight">256-Bit TLS</p>
            <p className="text-[10px] text-[#64748B] mt-0.5 leading-tight">Bank-grade SSL</p>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] p-2.5 flex flex-col items-center text-center">
            <div className="w-8 h-8 rounded-lg bg-[#EAF9F0] flex items-center justify-center mb-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            </div>
            <p className="text-[11px] font-bold text-[#071940] leading-tight">Verified</p>
            <p className="text-[10px] text-[#64748B] mt-0.5 leading-tight">Instant bank sync</p>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] p-2.5 flex flex-col items-center text-center">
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
