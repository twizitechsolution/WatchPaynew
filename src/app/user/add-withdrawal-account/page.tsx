"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Landmark, Smartphone, CheckCircle2, ChevronDown } from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import { OFFICIAL_UPI_APPS, getOfficialBankLogo } from "@/lib/indianBanks";
import { BankSelectorModal } from "@/components/BankSelectorModal";

export default function AddWithdrawalAccountPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [mode, setMode] = useState<"BANK" | "UPI">("BANK");
  const [bankName, setBankName] = useState("");
  const [bankLogo, setBankLogo] = useState("");
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [ifscCode, setIfscCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [holderName, setHolderName] = useState("");
  const [upiApp, setUpiApp] = useState("");
  const [upiId, setUpiId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (mode === "UPI" && !upiApp) {
      setError("Please select a UPI App.");
      return;
    }
    if (mode === "BANK" && !bankName.trim()) {
      setError("Please select your bank.");
      return;
    }
    setSubmitting(true);
    try {
      const payload =
        mode === "UPI"
          ? { type: "UPI", upiApp, upiId: upiId.trim(), holderName: holderName.trim() }
          : {
              type: "BANK",
              bankName: bankName.trim(),
              ifscCode: ifscCode.trim().toUpperCase(),
              accountNumber: accountNumber.replace(/\s+/g, ""),
              holderName: holderName.trim(),
            };

      const res = await fetch("/api/withdrawal-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Unable to save withdrawal account");
        return;
      }

      showToast(data.message || "Withdrawal account added", "success");
      router.push("/user/withdraw");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputCls =
    "w-full h-11 px-3.5 rounded-xl bg-white border border-[#ECEFF4] text-sm text-[#303B4D] placeholder-[#7B8492] focus:outline-none focus:border-[#0875D1] focus:ring-2 focus:ring-[#0875D1]/15 transition";

  return (
    <div className="space-y-4 wp-animate-in">
      {/* Unified Navy Gradient Header */}
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-11 rounded-b-[24px] text-white flex items-center gap-3">
        <Link
          href="/user/withdraw"
          className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white hover:bg-white/25 transition shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-lg font-bold tracking-tight">Add Withdrawal Account</h1>
          <p className="text-xs text-white/80 mt-0.5">
            Add a dedicated bank account or UPI ID for payouts
          </p>
        </div>
      </div>

      {/* Overlapping Mode Switcher */}
      <div className="-mt-7 relative z-10 bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_6px_20px_rgba(7,25,64,0.08)] p-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setMode("BANK");
            setError("");
          }}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
            mode === "BANK"
              ? "wp-fintech-card text-white shadow-2xs"
              : "bg-[#F5F6FA] text-[#303B4D] hover:bg-[#EAF3FF]"
          }`}
        >
          <Landmark className="w-4 h-4" />
          Bank Account
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("UPI");
            setError("");
          }}
          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
            mode === "UPI"
              ? "wp-fintech-card text-white shadow-2xs"
              : "bg-[#F5F6FA] text-[#303B4D] hover:bg-[#EAF3FF]"
          }`}
        >
          <Smartphone className="w-4 h-4" />
          UPI ID
        </button>
      </div>

      {/* Form Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] p-5 space-y-4"
      >
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-[#DC2626] font-medium">
            {error}
          </div>
        )}

        {mode === "BANK" ? (
          <>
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
                required
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder="Enter account holder name"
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
                required
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 20))}
                placeholder="Enter bank account number"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                IFSC Code *
              </label>
              <input
                type="text"
                required
                maxLength={11}
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                placeholder="e.g. SBIN0001523"
                className={`${inputCls} uppercase font-mono`}
              />
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="block text-xs font-semibold text-[#303B4D] mb-2">
                Select UPI App *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {OFFICIAL_UPI_APPS.map((app) => {
                  const active = upiApp === app.name;
                  return (
                    <button
                      key={app.name}
                      type="button"
                      onClick={() => setUpiApp(app.name)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center gap-2.5 cursor-pointer transition ${
                        active
                          ? "bg-[#EAF3FF] border-[#0875D1] text-[#071940] ring-1 ring-[#0875D1]/20"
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
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                UPI ID *
              </label>
              <input
                type="text"
                required
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. name@ybl or name@okicici"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                Account Holder Name (Optional)
              </label>
              <input
                type="text"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder="Beneficiary name"
                className={inputCls}
              />
            </div>
          </>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-11 rounded-xl wp-fintech-card text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.98] transition cursor-pointer disabled:opacity-50 shadow-sm"
        >
          <CheckCircle2 className="w-4 h-4" />
          {submitting ? "Saving Account..." : "Save Withdrawal Account"}
        </button>
      </form>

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
