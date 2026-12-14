"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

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
  title,
  subtitle,
  badgeLabel = "256-Bit SSL",
}: {
  iconSrc?: string;
  iconAlt?: string;
  eyebrow?: string;
  title: string;
  subtitle: string;
  badgeLabel?: string;
}) {
  return (
    <div
      className="px-5 pt-5 pb-12 text-white relative overflow-hidden rounded-b-[28px]"
      style={{
        backgroundImage:
          "linear-gradient(145deg, rgba(7,25,64,0.95), rgba(8,117,209,0.86)), url('/assets/img/cards/atm-navy.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Clean Executive Brand Header */}
      <div className="flex items-center justify-between mb-6 gap-3">
        <img
          src="/assets/img/1xpay-logo.png"
          alt="1XPay"
          className="h-7 w-auto object-contain shrink-0"
        />
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-blue-100 text-[10px] font-semibold tracking-wide">
          <ShieldCheck className="w-3 h-3 text-[#38BDF8]" />
          {badgeLabel}
        </span>
      </div>

      {/* Clean Investment / Settlement Headline */}
      <div className="space-y-1">
        <h1 className="text-[22px] font-bold tracking-tight leading-snug text-white">
          {title}
        </h1>
        <p className="text-[12.5px] text-blue-100/80 leading-relaxed">
          {subtitle}
        </p>
      </div>

      {/* Institutional Trading-Style Metrics Strip */}
      <div className="mt-5 rounded-2xl bg-white/[0.08] border border-white/15 backdrop-blur-sm px-3 py-3 grid grid-cols-3 divide-x divide-white/15 text-center">
        <div className="px-1">
          <p className="text-[15px] font-extrabold text-white tracking-tight tabular-nums leading-none">
            12–15%
          </p>
          <p className="text-[10px] font-medium text-blue-100/75 mt-1.5">
            Commission
          </p>
        </div>
        <div className="px-1">
          <p className="text-[15px] font-extrabold text-[#4ADE80] tracking-tight tabular-nums leading-none">
            24/7
          </p>
          <p className="text-[10px] font-medium text-blue-100/75 mt-1.5">
            Auto Payouts
          </p>
        </div>
        <div className="px-1">
          <p className="text-[15px] font-extrabold text-[#7DD3FC] tracking-tight leading-none">
            Instant
          </p>
          <p className="text-[10px] font-medium text-blue-100/75 mt-1.5">
            UPI &middot; IMPS &middot; USDT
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
            <img
              src="/assets/img/icons/shortcut-vip.jpg"
              alt="256-Bit TLS"
              className="w-9 h-9 rounded-xl object-cover shadow-sm border border-[#E2E8F0] mb-1.5"
            />
            <p className="text-[11px] font-bold text-[#071940] leading-tight">256-Bit TLS</p>
            <p className="text-[10px] text-[#64748B] mt-0.5 leading-tight">Bank-grade SSL</p>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] border-t-2 border-t-[#16A34A] p-2.5 flex flex-col items-center text-center">
            <img
              src="/assets/img/icons/shortcut-team.jpg"
              alt="Verified KYC"
              className="w-9 h-9 rounded-xl object-cover shadow-sm border border-[#E2E8F0] mb-1.5"
            />
            <p className="text-[11px] font-bold text-[#071940] leading-tight">Verified</p>
            <p className="text-[10px] text-[#64748B] mt-0.5 leading-tight">Instant bank sync</p>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] border-t-2 border-t-[#7C3AED] p-2.5 flex flex-col items-center text-center">
            <img
              src="/assets/img/icons/action-withdraw.jpg"
              alt="24/7 Vault"
              className="w-9 h-9 rounded-xl object-cover shadow-sm border border-[#E2E8F0] mb-1.5"
            />
            <p className="text-[11px] font-bold text-[#071940] leading-tight">24/7 Vault</p>
            <p className="text-[10px] text-[#64748B] mt-0.5 leading-tight">Protected payouts</p>
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-[#7B8492] pb-2">
        1XPay Settlement Network &middot; Regulated &amp; Encrypted
      </p>
    </div>
  );
}
