"use client";

import React from "react";
import { getOfficialBankLogo, getOfficialUpiLogo } from "@/lib/indianBanks";
import {
  getCryptoWalletLogo,
  getCryptoShortType,
  isCryptoAccountType,
} from "@/lib/cryptoWallets";

export interface AtmCardAccount {
  id: number;
  type: "SAVING" | "CURRENT" | "CORPORATE" | "UPI" | "USDT_TRC20" | "USDT_BEP20" | string;
  status: "PENDING_ACTIVATION" | "INACTIVE" | "ACTIVE" | string;
  holderName?: string | null;
  bankName?: string | null;
  accountNumber?: string | null;
  ifscCode?: string | null;
  upiApp?: string | null;
  upiId?: string | null;
  walletApp?: string | null;
  walletAddress?: string | null;
  network?: string | null;
}

export function getAtmCardLogo(acc: {
  type: string;
  bankName?: string | null;
  ifscCode?: string | null;
  upiApp?: string | null;
  walletApp?: string | null;
}): string {
  if (isCryptoAccountType(acc.type)) {
    return getCryptoWalletLogo(acc.walletApp);
  }
  if (acc.type === "UPI") {
    return getOfficialUpiLogo(acc.upiApp);
  }
  return getOfficialBankLogo(acc.bankName, acc.ifscCode);
}

function formatCardDigits(accountNumber?: string | null): string {
  const clean = (accountNumber || "").replace(/\s+/g, "");
  const last4 = clean.length >= 4 ? clean.slice(-4) : "0000";
  return `••••  ••••  ••••  ${last4}`;
}

export function BankAtmCard({
  account,
  fallbackHolder = "WatchPay Member",
  compact = false,
  className = "",
}: {
  account: AtmCardAccount;
  fallbackHolder?: string;
  compact?: boolean;
  className?: string;
}) {
  const isActive = account.status === "ACTIVE";
  const isPending = account.status === "PENDING_ACTIVATION";
  const isUpi = account.type === "UPI";
  const isCrypto = isCryptoAccountType(account.type);
  const bgImg = isActive ? "/assets/img/cards/atm-navy.jpg" : "/assets/img/cards/atm-obsidian.jpg";
  const title = isCrypto
    ? account.walletApp || "USDT Wallet"
    : isUpi
      ? account.upiApp || "UPI Account"
      : account.bankName || "Bank Account";
  const holder = (account.holderName || fallbackHolder).toUpperCase();

  return (
    <div
      className={`relative overflow-hidden rounded-[20px] text-white select-none shadow-[0_10px_26px_rgba(9,45,112,0.22)] border border-white/15 ${
        compact ? "p-4 min-h-[180px]" : "p-5 min-h-[196px]"
      } flex flex-col justify-between ${className}`}
    >
      {/* Metallic AI-Generated Card Surface */}
      <img
        src={bgImg}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none ${
          isActive
            ? "bg-gradient-to-br from-[#071940]/45 via-transparent to-[#040D24]/60"
            : "bg-gradient-to-br from-slate-900/55 via-slate-900/25 to-black/65"
        }`}
      />

      {/* Top Row: Bank Logo, Name & Status Pill */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center shrink-0 shadow-xs">
            <img
              src={getAtmCardLogo(account)}
              alt={title}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-bold tracking-wide uppercase truncate drop-shadow-xs">
              {title}
            </p>
            <p className="text-[9px] font-semibold tracking-widest uppercase text-white/70">
              {isCrypto
                ? getCryptoShortType(account.type)
                : isUpi
                  ? "Verified UPI Linked"
                  : `${account.type} Bank Card`}
            </p>
          </div>
        </div>

        <span
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide inline-flex items-center gap-1.5 shrink-0 border ${
            isActive
              ? "bg-[#16A34A]/90 border-emerald-300/40 text-white"
              : isPending
              ? "bg-amber-500/90 border-amber-300/40 text-white"
              : "bg-white/15 border-white/25 text-white/90"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isActive ? "bg-white animate-pulse" : isPending ? "bg-amber-100" : "bg-slate-300"
            }`}
          />
          {isActive ? "Active" : isPending ? "Pending" : "Inactive"}
        </span>
      </div>

      {/* Middle Row: EMV Chip + Contactless NFC + Card Number */}
      <div className="relative z-10 space-y-2.5 my-2">
        <div className="flex items-center justify-between">
          {/* Realistic Metallic EMV Chip */}
          <svg
            width="36"
            height="26"
            viewBox="0 0 36 26"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-xs"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="emvGold" x1="0" y1="0" x2="36" y2="26" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="50%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#FEF3C7" />
              </linearGradient>
            </defs>
            <rect width="36" height="26" rx="5" fill="url(#emvGold)" />
            <path
              d="M12 0V26M24 0V26M0 9H12M24 9H36M0 17H12M24 17H36M12 13H24"
              stroke="#78350F"
              strokeOpacity="0.45"
              strokeWidth="1.1"
            />
          </svg>

          {/* Contactless NFC Waves */}
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="text-white/75"
            aria-hidden="true"
          >
            <path d="M8.5 16.5a5 5 0 0 1 0-9" />
            <path d="M12 19a9 9 0 0 1 0-14" />
            <path d="M15.5 21.5a13 13 0 0 1 0-19" />
          </svg>
        </div>

        <p className="font-mono text-[15px] sm:text-base font-bold tracking-[0.14em] text-white drop-shadow-xs truncate">
          {isCrypto
            ? formatCardDigits(account.walletAddress)
            : isUpi
              ? account.upiId || "verified@upi"
              : formatCardDigits(account.accountNumber)}
        </p>
      </div>

      {/* Bottom Row: Card Holder, IFSC/Type, Network Mark */}
      <div className="relative z-10 flex items-end justify-between gap-2 pt-2 border-t border-white/15">
        <div className="min-w-0">
          <p className="text-[8px] font-semibold uppercase tracking-widest text-white/65">
            {isCrypto ? "Wallet App" : "Account Holder"}
          </p>
          <p className="text-[11px] font-bold tracking-wide truncate mt-0.5">
            {isCrypto ? (account.walletApp || "USDT WALLET").toUpperCase() : holder}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="text-[8px] font-semibold uppercase tracking-widest text-white/65">
            {isCrypto ? "Network" : account.ifscCode ? "IFSC Code" : "Channel"}
          </p>
          <p className="text-[11px] font-bold font-mono tracking-wider mt-0.5">
            {isCrypto
              ? account.type === "USDT_TRC20"
                ? "TRC20"
                : "BEP20"
              : account.ifscCode || (isUpi ? account.upiApp || "UPI" : account.type)}
          </p>
        </div>

        <div className="shrink-0 pl-1">
          <span className="inline-block px-2 py-0.5 rounded bg-white/15 border border-white/20 text-[9px] font-extrabold italic tracking-wider uppercase">
            {isCrypto ? "USDT" : isUpi ? "UPI" : "Bank"}
          </span>
        </div>
      </div>
    </div>
  );
}
