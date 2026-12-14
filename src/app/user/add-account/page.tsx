"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Building2,
  Landmark,
  Briefcase,
  Smartphone,
  CheckCircle2,
  ChevronDown,
  X,
  Coins,
  Upload,
} from "lucide-react";
import { OFFICIAL_UPI_APPS, getOfficialBankLogo } from "@/lib/indianBanks";
import { CRYPTO_WALLET_APPS, isCryptoAccountType, getCryptoNetworkLabel } from "@/lib/cryptoWallets";
import { BankSelectorModal } from "@/components/BankSelectorModal";

type AccountType = "SAVING" | "CURRENT" | "CORPORATE" | "UPI" | "USDT_TRC20" | "USDT_BEP20";

const TYPES: { id: AccountType; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "SAVING", label: "Savings Account", desc: "Personal savings bank account", icon: Landmark },
  { id: "CURRENT", label: "Current Account", desc: "Business current account", icon: Building2 },
  { id: "CORPORATE", label: "Corporate Account", desc: "Enterprise bank account", icon: Briefcase },
  { id: "UPI", label: "UPI ID", desc: "Verified UPI handle", icon: Smartphone },
  { id: "USDT_TRC20", label: "USDT TRC20", desc: "TRON (TRC20) wallet", icon: Coins },
  { id: "USDT_BEP20", label: "USDT BEP20", desc: "BSC (BEP20) wallet", icon: Coins },
];

export default function AddAccountPage() {
  const [step, setStep] = useState(1);
  const [selectedType, setSelectedType] = useState<AccountType | null>(null);

  const [holderName, setHolderName] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankLogo, setBankLogo] = useState("");
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [accountNumber, setAccountNumber] = useState("");
  const [confirmAccountNumber, setConfirmAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [branchName, setBranchName] = useState("");
  const [registeredMobile, setRegisteredMobile] = useState("");
  const [upiId, setUpiId] = useState("");
  const [upiApp, setUpiApp] = useState("");
  const [walletApp, setWalletApp] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [walletQrUrl, setWalletQrUrl] = useState("");
  const [accountPin, setAccountPin] = useState("");

  const [upiModalOpen, setUpiModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [rates, setRates] = useState<Record<string, number>>({
    SAVING: 12,
    CURRENT: 13,
    CORPORATE: 15,
    UPI: 12,
    USDT_TRC20: 14,
    USDT_BEP20: 14,
  });

  useEffect(() => {
    fetch("/api/commission-rates", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.rates) setRates(d.rates);
      })
      .catch(() => {});
  }, []);

  function handleStep2Next(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!/^\d{10}$/.test(registeredMobile)) {
      setError("Registered mobile number must be 10 digits.");
      return;
    }
    if (!/^\d{4,6}$/.test(accountPin)) {
      setError("Account PIN must be 4-6 digits.");
      return;
    }

    if (selectedType === "UPI") {
      if (!upiApp) {
        setError("Please select a UPI App.");
        return;
      }
      if (!holderName.trim()) {
        setError("Account Holder Name is required.");
        return;
      }
      if (!upiId.includes("@")) {
        setError("Please enter a valid UPI ID (e.g. name@upi).");
        return;
      }
    } else if (selectedType === "USDT_TRC20") {
      if (!walletApp.trim()) {
        setError("Please enter or select your Wallet App Name.");
        return;
      }
      if (!/^T[A-Za-z0-9]{25,40}$/.test(walletAddress.trim())) {
        setError("TRON (TRC-20) address must start with 'T' (34 characters).");
        return;
      }
    } else if (selectedType === "USDT_BEP20") {
      if (!walletApp.trim()) {
        setError("Please enter or select your Wallet App Name.");
        return;
      }
      if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress.trim())) {
        setError("BSC (BEP-20) address must start with '0x' (42 characters).");
        return;
      }
    } else {
      if (!bankName.trim()) {
        setError("Please select your bank.");
        return;
      }
      if (!holderName.trim()) {
        setError("Account Holder Name is required.");
        return;
      }
      if (accountNumber.length < 6 || accountNumber !== confirmAccountNumber) {
        setError("Account numbers must match and be at least 6 digits.");
        return;
      }
      if (!/^[A-Za-z0-9]{11}$/.test(ifscCode.trim())) {
        setError("IFSC Code must be 11 alphanumeric characters.");
        return;
      }
    }

    setStep(3);
  }

  function handleQrUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("QR Code image must be under 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setWalletQrUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleFinalSubmit() {
    if (!selectedType) return;
    setSubmitting(true);
    setError("");
    const isCrypto = isCryptoAccountType(selectedType);
    const isBank = selectedType !== "UPI" && !isCrypto;
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: selectedType,
          holderName: isBank || selectedType === "UPI" ? holderName.trim() : undefined,
          bankName: isBank ? bankName.trim() : undefined,
          accountNumber: isBank ? accountNumber.trim() : undefined,
          confirmAccountNumber: isBank ? confirmAccountNumber.trim() : undefined,
          ifscCode: isBank ? ifscCode.trim().toUpperCase() : undefined,
          branchName: isBank ? branchName.trim() : undefined,
          registeredMobile: registeredMobile.trim(),
          upiApp: selectedType === "UPI" ? upiApp : undefined,
          upiId: selectedType === "UPI" ? upiId.trim() : undefined,
          walletApp: isCrypto ? walletApp.trim() : undefined,
          walletAddress: isCrypto ? walletAddress.trim() : undefined,
          walletQrUrl: isCrypto && walletQrUrl ? walletQrUrl : undefined,
          accountPin: accountPin.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Failed to add account");
        setSubmitting(false);
        return;
      }
      setCreatedId(data.account.id);
      setStep(4);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputCls =
    "w-full h-11 px-3.5 rounded-xl bg-white border border-[#ECEFF4] text-sm text-[#303B4D] placeholder-[#7B8492] focus:outline-none focus:border-[#0875D1] focus:ring-2 focus:ring-[#0875D1]/15 transition";

  const typeColors: Record<AccountType, string> = {
    SAVING: "bg-[#EAF3FF] text-[#0875D1]",
    CURRENT: "bg-[#F4ECFF] text-[#8B5CF6]",
    CORPORATE: "bg-[#FFF2E7] text-[#F97316]",
    UPI: "bg-[#EAF9F0] text-[#16A34A]",
    USDT_TRC20: "bg-[#E6F7F1] text-[#0F9F76]",
    USDT_BEP20: "bg-[#FFF7E6] text-[#D97706]",
  };

  return (
    <div className="space-y-4 wp-animate-in">
      {/* Unified Navy Gradient Header (No back arrow) */}
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-11 rounded-b-[24px] text-white flex items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Add Account</h1>
          <p className="text-xs text-white/80 mt-0.5">Link a bank account or UPI ID</p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/25 text-[10px] font-bold tracking-wide shrink-0">
          256-Bit Verified
        </span>
      </div>

      {/* Overlapping 4-Step Stepper Card */}
      <div className="-mt-7 relative z-10 bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_6px_20px_rgba(7,25,64,0.08)] p-2.5 grid grid-cols-4 gap-1.5">
        {["1 Type", "2 Details", "3 Submit", "4 Done"].map((label, idx) => {
          const active = step >= idx + 1;
          return (
            <div
              key={label}
              className={`py-2 px-1.5 rounded-xl text-center text-[11px] font-bold transition ${
                active
                  ? "wp-fintech-card text-white shadow-2xs"
                  : "bg-[#F5F6FA] text-[#7B8492]"
              }`}
            >
              {label}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-[#DC2626] font-medium">
          {error}
        </div>
      )}

      {step === 1 && (
        <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_4px_16px_rgba(7,25,64,0.05)] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#303B4D]">Select Account Type</h2>
            <span className="text-[11px] font-semibold text-[#0875D1]">Step 1 of 4</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {TYPES.map((t) => {
              const Icon = t.icon;
              const isSelected = selectedType === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedType(t.id)}
                  className={`relative p-4 rounded-2xl border text-left transition active:scale-[0.98] cursor-pointer ${
                    isSelected
                      ? "bg-[#EAF3FF]/70 border-[#0875D1] ring-2 ring-[#0875D1]/20 shadow-xs"
                      : "bg-white border-[#ECEFF4] hover:border-[#CBD5E1]"
                  }`}
                >
                  {isSelected && (
                    <span className="absolute bottom-3 right-3 w-5 h-5 rounded-full bg-[#0875D1] text-white flex items-center justify-center shadow-xs">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-[#EAF9F0] border border-emerald-200 text-[#15803D] text-[10px] font-extrabold tabular-nums">
                    {rates[t.id] ?? 12}% Comm
                  </span>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 shadow-xs ${typeColors[t.id]}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <p className="font-bold text-[#071940] text-xs">{t.label}</p>
                  <p className="text-[11px] text-[#7B8492] mt-0.5 leading-snug pr-4">{t.desc}</p>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!selectedType}
            onClick={() => setStep(2)}
            className="w-full h-11 rounded-xl font-semibold text-white text-sm wp-fintech-card hover:opacity-95 disabled:opacity-40 active:scale-[0.98] transition cursor-pointer shadow-sm"
          >
            Continue
          </button>
        </div>
      )}

      {step === 2 && selectedType && (
        <form onSubmit={handleStep2Next} className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_4px_16px_rgba(7,25,64,0.05)] p-5 space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#ECEFF4]">
            <div>
              <h2 className="text-sm font-bold text-[#303B4D]">
                {selectedType === "UPI"
                  ? "UPI Account Details"
                  : isCryptoAccountType(selectedType)
                    ? `Enter ${selectedType === "USDT_TRC20" ? "USDT TRC20" : "USDT BEP20"} Wallet Details`
                    : "Bank Account Details"}
              </h2>
              <p className="text-[11px] text-[#7B8492]">Step 2 of 4 &middot; Enter verified details</p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3FF] text-[#0875D1] text-[10px] font-bold">
              {selectedType}
            </span>
          </div>

          {selectedType === "UPI" ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                  UPI App *
                </label>
                <button
                  type="button"
                  onClick={() => setUpiModalOpen(true)}
                  className={`${inputCls} text-left flex items-center justify-between cursor-pointer`}
                >
                  {upiApp ? (
                    <span className="flex items-center gap-2.5">
                      <img
                        src={
                          OFFICIAL_UPI_APPS.find((a) => a.name === upiApp)?.logo ||
                          "/assets/img/upi/upi.png"
                        }
                        alt={upiApp}
                        className="w-6 h-6 rounded-md object-contain bg-white"
                      />
                      <span className="font-semibold text-[#303B4D]">{upiApp}</span>
                    </span>
                  ) : (
                    <span className="text-[#7B8492]">Select UPI App</span>
                  )}
                  <span className="text-xs font-bold text-[#0875D1]">
                    {upiApp ? "Change" : "Select"}
                  </span>
                </button>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                  Account Holder Name *
                </label>
                <input
                  type="text"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder="Enter banking name"
                  required
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                  UPI ID *
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. name@upi"
                  required
                  className={inputCls}
                />
              </div>
            </div>
          ) : isCryptoAccountType(selectedType) ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                  Wallet App Name *
                </label>
                <input
                  type="text"
                  value={walletApp}
                  onChange={(e) => setWalletApp(e.target.value)}
                  placeholder="e.g. Binance, Trust Wallet, OKX, MetaMask"
                  required
                  className={inputCls}
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {CRYPTO_WALLET_APPS.map((w) => {
                    const active = walletApp.toLowerCase() === w.name.toLowerCase();
                    return (
                      <button
                        key={w.name}
                        type="button"
                        onClick={() => setWalletApp(w.name)}
                        className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
                          active
                            ? "bg-[#EAF3FF] border-[#0875D1] text-[#0875D1]"
                            : "bg-[#F8FAFC] border-[#ECEFF4] text-[#303B4D] hover:bg-slate-100"
                        }`}
                      >
                        <img src={w.logo} alt={w.name} className="w-4 h-4 rounded object-contain" />
                        {w.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                  {selectedType === "USDT_TRC20"
                    ? "USDT TRC20 Wallet Address *"
                    : "USDT BEP20 Wallet Address *"}
                </label>
                <input
                  type="text"
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value.trim())}
                  placeholder={selectedType === "USDT_TRC20" ? "T..." : "0x..."}
                  required
                  className={`${inputCls} font-mono text-xs`}
                />
                <p className="text-[11px] text-[#7B8492] mt-1">
                  {selectedType === "USDT_TRC20"
                    ? "TRON (TRC-20) address starting with 'T' (34 characters)"
                    : "BSC (BEP-20) address starting with '0x' (42 characters)"}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                  Wallet QR Code Image
                </label>
                <label className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#EAF3FF]/40 p-4 cursor-pointer transition text-center">
                  {walletQrUrl ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={walletQrUrl}
                        alt="Wallet QR"
                        className="w-16 h-16 rounded-xl object-cover border border-[#ECEFF4]"
                      />
                      <div className="text-left">
                        <p className="text-xs font-bold text-[#0875D1]">QR Code Uploaded</p>
                        <p className="text-[11px] text-[#7B8492]">Tap to replace image</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-5 h-5 text-[#0875D1] mb-1.5" />
                      <p className="text-xs font-bold text-[#303B4D]">Upload Wallet QR Code Image</p>
                      <p className="text-[11px] text-[#7B8492] mt-0.5">JPG, PNG, or WebP (max 5 MB)</p>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleQrUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                  Select Bank *
                </label>
                <button
                  type="button"
                  onClick={() => setBankModalOpen(true)}
                  className={`${inputCls} text-left flex items-center justify-between gap-2 cursor-pointer`}
                >
                  {bankName ? (
                    <span className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={bankLogo || getOfficialBankLogo(bankName, ifscCode)}
                        alt={bankName}
                        className="w-6 h-6 rounded-md object-contain bg-white border border-[#ECEFF4] p-0.5 shrink-0"
                      />
                      <span className="font-semibold text-[#303B4D] truncate">{bankName}</span>
                    </span>
                  ) : (
                    <span className="text-[#7B8492]">Choose your bank</span>
                  )}
                  <ChevronDown className="w-4 h-4 text-[#7B8492] shrink-0" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                  Account Holder Name *
                </label>
                <input
                  type="text"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder="Enter full name as per bank"
                  required
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                  Account Number *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter bank account number"
                  required
                  className={`${inputCls} font-mono`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                  Confirm Account Number *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={confirmAccountNumber}
                  onChange={(e) => setConfirmAccountNumber(e.target.value.replace(/\D/g, ""))}
                  placeholder="Re-enter bank account number"
                  required
                  className={`${inputCls} font-mono`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                    IFSC Code *
                  </label>
                  <input
                    type="text"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase().slice(0, 11))}
                    placeholder="SBIN0001523"
                    required
                    className={`${inputCls} font-mono uppercase`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                    Branch (Optional)
                  </label>
                  <input
                    type="text"
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    placeholder="City / Branch"
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                  UPI ID (Optional)
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. name@ybl"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-[#ECEFF4] space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                Registered Mobile Number *
              </label>
              <input
                type="tel"
                value={registeredMobile}
                onChange={(e) => setRegisteredMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="10-digit mobile number"
                required
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                Account PIN (Required) *
              </label>
              <input
                type="password"
                value={accountPin}
                onChange={(e) => setAccountPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="4-6 digit PIN"
                required
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="flex-1 h-10 rounded-lg border border-[#CBD5E1] bg-white text-[#475569] font-medium text-sm cursor-pointer"
            >
              Back
            </button>
            <button
              type="submit"
              className="flex-1 h-11 rounded-xl wp-fintech-card hover:opacity-95 text-white font-semibold text-sm active:scale-[0.98] transition cursor-pointer"
            >
              Continue
            </button>
          </div>
        </form>
      )}

      {step === 3 && selectedType && (
        <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_4px_16px_rgba(7,25,64,0.05)] p-5 space-y-5">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#ECEFF4]">
            <div>
              <h2 className="text-sm font-bold text-[#303B4D]">Review &amp; Submit</h2>
              <p className="text-[11px] text-[#7B8492]">Step 3 of 4 &middot; Verify details</p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3FF] text-[#0875D1] text-[10px] font-bold">
              {selectedType}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#F5F6FA] border border-[#ECEFF4] space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#7B8492]">Account Type</span>
              <strong className="text-[#303B4D]">{selectedType}</strong>
            </div>
            {selectedType === "UPI" ? (
              <>
                <div className="flex justify-between">
                  <span className="text-[#7B8492]">Account Holder</span>
                  <strong className="text-[#303B4D]">{holderName}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7B8492]">UPI App</span>
                  <strong className="text-[#303B4D]">{upiApp}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7B8492]">UPI ID</span>
                  <strong className="text-[#303B4D] font-mono">{upiId}</strong>
                </div>
              </>
            ) : isCryptoAccountType(selectedType) ? (
              <>
                <div className="flex justify-between">
                  <span className="text-[#7B8492]">Wallet App Name</span>
                  <strong className="text-[#303B4D]">{walletApp}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7B8492]">Network</span>
                  <strong className="text-[#303B4D]">{getCryptoNetworkLabel(selectedType)}</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#7B8492] shrink-0">Wallet Address</span>
                  <strong className="text-[#303B4D] font-mono break-all text-right">
                    {walletAddress}
                  </strong>
                </div>
                {walletQrUrl && (
                  <div className="flex justify-between items-center pt-1">
                    <span className="text-[#7B8492]">Wallet QR Code</span>
                    <img
                      src={walletQrUrl}
                      alt="Wallet QR Code"
                      className="w-14 h-14 rounded-lg object-cover border border-[#ECEFF4]"
                    />
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-[#7B8492]">Account Holder</span>
                  <strong className="text-[#303B4D]">{holderName}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7B8492]">Bank Name</span>
                  <strong className="text-[#303B4D]">{bankName}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7B8492]">Account Number</span>
                  <strong className="text-[#303B4D] font-mono">{accountNumber}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7B8492]">IFSC Code</span>
                  <strong className="text-[#303B4D] font-mono">{ifscCode}</strong>
                </div>
              </>
            )}
            <div className="flex justify-between">
              <span className="text-[#7B8492]">Registered Mobile</span>
              <strong className="text-[#303B4D] font-mono">{registeredMobile}</strong>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="flex-1 h-11 rounded-xl border border-[#ECEFF4] bg-[#F5F6FA] text-[#303B4D] font-semibold text-sm cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleFinalSubmit}
              className="flex-1 h-11 rounded-xl wp-fintech-card hover:opacity-95 text-white font-semibold text-sm cursor-pointer disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Account"}
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="bg-white rounded-3xl border border-[#ECEFF4] shadow-[0_6px_22px_rgba(7,25,64,0.06)] overflow-hidden">
          <div className="p-6 bg-[#EAF9F0]/60 border-b border-[#ECEFF4] text-center space-y-2.5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#16A34A] text-white flex items-center justify-center shadow-sm">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-base font-bold text-[#071940]">Account Added Successfully!</h2>
            <p className="text-xs text-[#7B8492] max-w-[280px] mx-auto leading-relaxed">
              Your {selectedType} account has been linked and is ready for security deposit activation.
            </p>
          </div>

          <div className="p-5 space-y-4">
            <div className="p-3.5 rounded-2xl bg-[#F5F6FA] border border-[#ECEFF4] flex items-center justify-between text-xs">
              <span className="text-[#7B8492] font-medium">Account Status</span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFF9DF] text-[#D97706] font-bold text-[11px]">
                Pending Activation
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {createdId && (
                <Link
                  href={`/user/activate-account?account_id=${createdId}`}
                  className="h-11 px-5 rounded-xl wp-fintech-card text-white text-xs font-bold inline-flex items-center justify-center shadow-xs active:scale-[0.98] transition"
                >
                  Activate Now
                </Link>
              )}
              <Link
                href="/user/accounts"
                className="h-11 px-5 rounded-xl border border-[#ECEFF4] bg-[#F5F6FA] text-[#303B4D] text-xs font-bold inline-flex items-center justify-center hover:bg-[#EAF3FF] transition"
              >
                Go to My Accounts
              </Link>
            </div>
          </div>
        </div>
      )}

      {upiModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9997] bg-slate-900/25 flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white border border-[#ECEFF4] p-5 space-y-4 shadow-[0_12px_36px_rgba(9,45,112,0.14)]">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#ECEFF4]">
                <h3 className="font-bold text-[#303B4D] text-sm">Select UPI App</h3>
                <button
                  type="button"
                  onClick={() => setUpiModalOpen(false)}
                  className="text-[#7B8492] hover:text-[#303B4D] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 max-h-[60vh] overflow-y-auto">
                {OFFICIAL_UPI_APPS.map((app) => (
                  <button
                    key={app.name}
                    type="button"
                    onClick={() => {
                      setUpiApp(app.name);
                      setUpiModalOpen(false);
                    }}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center gap-2.5 cursor-pointer transition ${
                      upiApp === app.name
                        ? "bg-[#EAF3FF] border-[#0875D1] text-[#071940]"
                        : "bg-white border-[#ECEFF4] text-[#303B4D] hover:border-[#CBD5E1]"
                    }`}
                  >
                    <img
                      src={app.logo}
                      alt={app.name}
                      className="w-6 h-6 rounded-md object-contain shrink-0 bg-white"
                    />
                    <span className="truncate">{app.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}

      <BankSelectorModal
        open={bankModalOpen}
        selectedBankName={bankName}
        onSelect={(bank) => {
          setBankName(bank.name);
          setBankLogo(bank.logo);
        }}
        onClose={() => setBankModalOpen(false)}
      />
    </div>
  );
}
