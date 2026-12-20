"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Info,
  Play,
  Square,
  ShieldCheck,
  Plus,
  X,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import { BankAtmCard } from "@/components/BankAtmCard";

interface LinkedAccount {
  id: number;
  type: "SAVING" | "CURRENT" | "CORPORATE" | "UPI" | "USDT_TRC20" | "USDT_BEP20";
  status: "PENDING_ACTIVATION" | "RUNNING_FEE_PENDING" | "INACTIVE" | "ACTIVE";
  holderName: string | null;
  bankName: string | null;
  accountNumber: string | null;
  ifscCode: string | null;
  branchName: string | null;
  registeredMobile: string;
  upiApp: string | null;
  upiId: string | null;
  walletApp?: string | null;
  walletAddress?: string | null;
  walletQrUrl?: string | null;
  network?: string | null;
  securityDepositAmount?: number;
  runningFeeAmount?: number;
  isRunningFeePaid?: boolean;
}

export default function MyAccountsPage() {
  const { showToast } = useToast();
  const [accounts, setAccounts] = useState<LinkedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalAccount, setModalAccount] = useState<LinkedAccount | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  async function loadAccounts() {
    try {
      const res = await fetch("/api/accounts", { cache: "no-store" });
      const data = await res.json();
      if (data.success) setAccounts(data.accounts);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAccounts();
  }, []);

  async function handleToggle(id: number) {
    setTogglingId(id);
    try {
      const res = await fetch(`/api/accounts/${id}/toggle`, { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || "Unable to update account", "error");
        return;
      }
      setAccounts((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: data.status } : a))
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function openAccountInfo(id: number) {
    setConfirmDelete(false);
    const res = await fetch(`/api/accounts/${id}`, { cache: "no-store" });
    const data = await res.json();
    if (data.success) {
      setModalAccount(data.account);
    }
  }

  async function handleDeleteAccount(id: number) {
    setDeleting(true);
    try {
      const res = await fetch(`/api/accounts/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || "Unable to delete account", "error");
        return;
      }
      setAccounts((prev) => prev.filter((a) => a.id !== id));
      setModalAccount(null);
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4 wp-animate-in">
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-6 rounded-b-[24px] text-white flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight">My Accounts</h1>
          <p className="text-xs text-white/80 mt-0.5">Manage your linked bank &amp; UPI accounts</p>
        </div>
        <Link
          href="/user/add-account"
          className="h-9 px-3.5 rounded-xl bg-white/15 border border-white/25 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 transition"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3.5 animate-pulse">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : accounts.length === 0 ? (
        <div className="wp-card p-8 text-center">
          <p className="text-[#0F172A] font-semibold text-sm">No linked accounts found.</p>
          <Link
            href="/user/add-account"
            className="inline-flex items-center gap-1.5 mt-4 h-10 px-4 rounded-xl wp-fintech-card text-white text-xs font-semibold"
          >
            Link Your First Account
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {accounts.map((acc) => (
            <div
              key={acc.id}
              className="bg-white rounded-[22px] border border-[#ECEFF4] shadow-[0_4px_16px_rgba(9,45,112,0.06)] p-3 space-y-3"
            >
              <BankAtmCard account={acc} />

              <div className="flex items-center gap-2 px-1 pb-0.5">
                {acc.status === "PENDING_ACTIVATION" ? (
                  <Link
                    href={`/user/activate-account?account_id=${acc.id}`}
                    className="flex-1 h-10 px-3 rounded-xl bg-[#FFF9DF] border border-amber-200 text-[#B45309] hover:bg-amber-100 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Security Deposit
                  </Link>
                ) : acc.status === "RUNNING_FEE_PENDING" ? (
                  <Link
                    href={`/user/activate-account?account_id=${acc.id}&purpose=running_fee`}
                    className="flex-1 h-10 px-3 rounded-xl bg-[#EAF3FF] border border-[#BFDBFE] text-[#0875D1] hover:bg-blue-100 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Pay Running Fees
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={togglingId === acc.id}
                    onClick={() => handleToggle(acc.id)}
                    className={`flex-1 h-10 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition cursor-pointer ${
                      acc.status === "ACTIVE"
                        ? "border border-red-200 bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100"
                        : "wp-fintech-card text-white hover:opacity-95"
                    }`}
                  >
                    {acc.status === "ACTIVE" ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        Stop Account
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Run Account
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openAccountInfo(acc.id)}
                  className="h-10 px-3.5 rounded-xl border border-[#ECEFF4] bg-[#F5F6FA] text-[#303B4D] hover:bg-[#EAF3FF] hover:text-[#0875D1] text-xs font-bold flex items-center gap-1.5 active:scale-[0.98] transition cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5" />
                  Account Info
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalAccount &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9997] bg-slate-900/20 flex items-center justify-center p-4">
            <div className="w-full max-w-[380px] rounded-3xl bg-white border border-[#ECEFF4] shadow-[0_12px_36px_rgba(9,45,112,0.14)] overflow-hidden">
              <div className="px-5 py-4 wp-fintech-card text-white flex items-center justify-between">
                <h3 className="text-base font-bold">Account Details</h3>
                <button
                  type="button"
                  onClick={() => {
                    setModalAccount(null);
                    setConfirmDelete(false);
                  }}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-2.5 text-sm">
                <div className="flex justify-between py-1.5 border-b border-[#ECEFF4]">
                  <span className="text-[#7B8492]">Type</span>
                  <span className="font-semibold text-[#303B4D]">{modalAccount.type}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#ECEFF4]">
                  <span className="text-[#7B8492]">Status</span>
                  <span className="font-semibold text-[#303B4D]">{modalAccount.status}</span>
                </div>
                {modalAccount.holderName && (
                  <div className="flex justify-between py-1.5 border-b border-[#ECEFF4]">
                    <span className="text-[#7B8492]">Name</span>
                    <span className="font-semibold text-[#303B4D]">{modalAccount.holderName}</span>
                  </div>
                )}
                {modalAccount.bankName && (
                  <div className="flex justify-between py-1.5 border-b border-[#ECEFF4]">
                    <span className="text-[#7B8492]">Bank</span>
                    <span className="font-semibold text-[#303B4D]">{modalAccount.bankName}</span>
                  </div>
                )}
                {modalAccount.accountNumber && (
                  <div className="flex justify-between py-1.5 border-b border-[#ECEFF4]">
                    <span className="text-[#7B8492]">Account No</span>
                    <span className="font-mono font-semibold text-[#303B4D]">
                      {modalAccount.accountNumber}
                    </span>
                  </div>
                )}
                {modalAccount.ifscCode && (
                  <div className="flex justify-between py-1.5 border-b border-[#ECEFF4]">
                    <span className="text-[#7B8492]">IFSC</span>
                    <span className="font-mono font-semibold text-[#303B4D]">
                      {modalAccount.ifscCode}
                    </span>
                  </div>
                )}
                <div className="flex justify-between py-1.5 border-b border-[#ECEFF4]">
                  <span className="text-[#7B8492]">Mobile</span>
                  <span className="font-semibold text-[#303B4D]">
                    {modalAccount.registeredMobile}
                  </span>
                </div>
                {modalAccount.upiId && (
                  <div className="flex justify-between py-1.5 border-b border-[#ECEFF4]">
                    <span className="text-[#7B8492]">UPI ID</span>
                    <span className="font-semibold text-[#303B4D]">{modalAccount.upiId}</span>
                  </div>
                )}
                {modalAccount.walletApp && (
                  <div className="flex justify-between py-1.5 border-b border-[#ECEFF4]">
                    <span className="text-[#7B8492]">Wallet App</span>
                    <span className="font-semibold text-[#303B4D]">{modalAccount.walletApp}</span>
                  </div>
                )}
                {modalAccount.network && (
                  <div className="flex justify-between py-1.5 border-b border-[#ECEFF4]">
                    <span className="text-[#7B8492]">Network</span>
                    <span className="font-semibold text-[#303B4D]">{modalAccount.network}</span>
                  </div>
                )}
                {modalAccount.walletAddress && (
                  <div className="flex justify-between gap-3 py-1.5 border-b border-[#ECEFF4]">
                    <span className="text-[#7B8492] shrink-0">Wallet Address</span>
                    <span className="font-mono font-semibold text-[#303B4D] text-xs break-all text-right">
                      {modalAccount.walletAddress}
                    </span>
                  </div>
                )}
                {modalAccount.walletQrUrl && (
                  <div className="flex justify-between items-center py-1.5 border-b border-[#ECEFF4]">
                    <span className="text-[#7B8492]">Wallet QR</span>
                    <img
                      src={modalAccount.walletQrUrl}
                      alt="Wallet QR Code"
                      className="w-16 h-16 rounded-lg object-cover border border-[#ECEFF4]"
                    />
                  </div>
                )}

                <div className="pt-3">
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="w-full h-10 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Account
                    </button>
                  ) : (
                    <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 space-y-2.5 text-center">
                      <div className="flex items-center justify-center gap-1.5 text-[#DC2626] font-bold text-xs">
                        <AlertTriangle className="w-4 h-4" />
                        <span>Are you sure you want to delete this account?</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          disabled={deleting}
                          className="h-9 rounded-xl border border-[#E2E8F0] bg-white text-[#303B4D] text-xs font-bold cursor-pointer hover:bg-slate-50 transition"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAccount(modalAccount.id)}
                          disabled={deleting}
                          className="h-9 rounded-xl bg-[#DC2626] text-white text-xs font-bold cursor-pointer hover:bg-red-700 transition disabled:opacity-60"
                        >
                          {deleting ? "Deleting..." : "Confirm Delete"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
