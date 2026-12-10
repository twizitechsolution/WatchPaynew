"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Building2,
  Smartphone,
  Info,
  Play,
  Square,
  ShieldCheck,
  Plus,
  X,
} from "lucide-react";
import { maskAccountNumber } from "@/lib/format";
import { useToast } from "@/components/ToastProvider";

interface LinkedAccount {
  id: number;
  type: "SAVING" | "CURRENT" | "CORPORATE" | "UPI";
  status: "PENDING_ACTIVATION" | "INACTIVE" | "ACTIVE";
  holderName: string | null;
  bankName: string | null;
  accountNumber: string | null;
  ifscCode: string | null;
  branchName: string | null;
  registeredMobile: string;
  upiApp: string | null;
  upiId: string | null;
}

export default function MyAccountsPage() {
  const { showToast } = useToast();
  const [accounts, setAccounts] = useState<LinkedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalAccount, setModalAccount] = useState<LinkedAccount | null>(null);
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
    const res = await fetch(`/api/accounts/${id}`, { cache: "no-store" });
    const data = await res.json();
    if (data.success) {
      setModalAccount(data.account);
    }
  }

  function statusBadge(status: LinkedAccount["status"]) {
    if (status === "ACTIVE") {
      return (
        <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-[#047857] border border-emerald-200">
          Active
        </span>
      );
    }
    if (status === "PENDING_ACTIVATION") {
      return (
        <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-amber-50 text-[#B45309] border border-amber-200">
          Pending Activation
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-[#475569] border border-[#E2E8F0]">
        Inactive
      </span>
    );
  }

  function getCardLogo(acc: LinkedAccount) {
    if (acc.type === "UPI") {
      const app = (acc.upiApp || "").toLowerCase();
      if (app.includes("google") || app.includes("gpay")) return "/assets/img/upi/gpay.svg";
      if (app.includes("phonepe")) return "/assets/img/upi/phonepe.svg";
      if (app.includes("paytm")) return "/assets/img/banks/paytm-mark.jpg";
      if (app.includes("navi")) return "/assets/img/upi/navi.svg";
      if (app.includes("bhim")) return "/assets/img/upi/bhim.svg";
      if (app.includes("amazon")) return "/assets/img/upi/amazonpay.svg";
      if (app.includes("cred")) return "/assets/img/upi/cred.svg";
      if (app.includes("super")) return "/assets/img/upi/supermoney.svg";
      if (app.includes("whatsapp")) return "/assets/img/upi/whatsapp.svg";
      return "/assets/img/upi/upi-default.svg";
    }
    const lower = (acc.bankName || "").toLowerCase();
    if (lower.includes("sbi") || lower.includes("state bank")) return "/assets/img/banks/sbi.png";
    if (lower.includes("standard chartered")) return "/assets/img/banks/standard-chartered.svg";
    if (lower.includes("bank of india") || lower.includes("boi")) return "/assets/img/banks/bank-of-india.svg";
    if (lower.includes("hdfc")) return "/assets/img/banks/hdfc.svg";
    if (lower.includes("icici")) return "/assets/img/banks/icici.svg";
    if (lower.includes("axis")) return "/assets/img/banks/axis.svg";
    return "/assets/img/banks/default-bank.svg";
  }

  return (
    <div className="space-y-5">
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
        <div className="space-y-3.5">
          {accounts.map((acc) => (
            <div key={acc.id} className="wp-card p-4 flex flex-col justify-between gap-3.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-3">
                    {getCardLogo(acc) ? (
                      <img
                        src={getCardLogo(acc)!}
                        alt={acc.bankName || acc.type}
                        className="w-9 h-9 rounded-lg bg-white p-1 object-contain border border-[#E2E8F0]"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-[#F1F5F9] text-[#475569] flex items-center justify-center">
                        {acc.type === "UPI" ? (
                          <Smartphone className="w-4 h-4" />
                        ) : (
                          <Building2 className="w-4 h-4" />
                        )}
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-[#0F172A] text-sm capitalize">
                        {acc.type === "UPI" ? "UPI Account" : `${acc.type.toLowerCase()} Account`}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {acc.bankName || acc.upiApp || "Linked"}
                      </p>
                    </div>
                  </div>
                  {statusBadge(acc.status)}
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5 text-xs">
                  {acc.holderName && (
                    <p className="flex justify-between">
                      <span className="text-[#64748B]">Name</span>
                      <span className="font-medium text-[#0F172A]">{acc.holderName}</span>
                    </p>
                  )}
                  {acc.accountNumber && (
                    <p className="flex justify-between">
                      <span className="text-[#64748B]">Account No</span>
                      <span className="font-mono font-medium text-[#0F172A]">
                        {maskAccountNumber(acc.accountNumber)}
                      </span>
                    </p>
                  )}
                  {acc.upiId && (
                    <p className="flex justify-between">
                      <span className="text-[#64748B]">UPI ID</span>
                      <span className="font-medium text-[#0F172A]">{acc.upiId}</span>
                    </p>
                  )}
                  {acc.ifscCode && (
                    <p className="flex justify-between">
                      <span className="text-[#64748B]">IFSC</span>
                      <span className="font-mono font-medium text-[#0F172A]">{acc.ifscCode}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-[#F1F5F9]">
                {acc.status === "PENDING_ACTIVATION" ? (
                  <Link
                    href={`/user/activate-account?account_id=${acc.id}`}
                    className="flex-1 h-10 px-3 rounded-xl bg-amber-50 border border-amber-200 text-[#B45309] hover:bg-amber-100 text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Security Deposit
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={togglingId === acc.id}
                    onClick={() => handleToggle(acc.id)}
                    className={`flex-1 h-10 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] transition cursor-pointer ${
                      acc.status === "ACTIVE"
                        ? "border border-red-200 bg-red-50 text-[#B91C1C] hover:bg-red-100"
                        : "wp-fintech-card text-white hover:opacity-95"
                    }`}
                  >
                    {acc.status === "ACTIVE" ? (
                      <>
                        <Square className="w-3 h-3 fill-current" />
                        Stop Account
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        Run Account
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openAccountInfo(acc.id)}
                  className="h-10 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC] text-xs font-semibold flex items-center gap-1.5 active:scale-[0.98] transition cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5 text-[#64748B]" />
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
                  onClick={() => setModalAccount(null)}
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
                  <div className="flex justify-between py-1.5">
                    <span className="text-[#7B8492]">UPI ID</span>
                    <span className="font-semibold text-[#303B4D]">{modalAccount.upiId}</span>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
