"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  PlusCircle,
  Clock,
  CheckCircle2,
  ChevronDown,
  ShieldCheck,
  ArrowLeft,
  Send,
} from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { useToast } from "@/components/ToastProvider";
import { CustomSelect } from "@/components/CustomSelect";

interface Ticket {
  id: number;
  category: string;
  uidRef: string | null;
  transactionRef: string | null;
  subject: string;
  description: string;
  status: string;
  createdAt: string;
}

const FAQS = [
  {
    q: "Security Deposit",
    a: "To activate a pending account, open My Accounts → Security Deposit or contact Telegram Support @Watchpaypannel.",
  },
  {
    q: "How long do withdrawals take?",
    a: "Approved withdrawals (minimum ₹200.00) are processed to your verified bank account.",
  },
];

export default function OnlineSupportPage() {
  const { showToast } = useToast();
  const [view, setView] = useState<"home" | "create" | "active" | "history">("home");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [faqOpen, setFaqOpen] = useState<number | null>(null);

  const [category, setCategory] = useState("Account Issue");
  const [uidRef, setUidRef] = useState("");
  const [transactionRef, setTransactionRef] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadTickets() {
    const res = await fetch("/api/support/tickets", { cache: "no-store" });
    const data = await res.json();
    if (data.success) setTickets(data.tickets);
  }

  useEffect(() => {
    loadTickets();
  }, []);

  const activeTickets = tickets.filter((t) => t.status === "OPEN" || t.status === "IN_PROGRESS");
  const historyTickets = tickets.filter((t) => t.status === "RESOLVED" || t.status === "CLOSED");

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          uidRef: uidRef.trim() || undefined,
          transactionRef: transactionRef.trim() || undefined,
          subject: subject.trim(),
          description: description.trim(),
          attachmentUrl: attachmentName || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || "Failed to create ticket", "error");
        return;
      }
      setTickets((prev) => [data.ticket, ...prev]);
      setSubject("");
      setDescription("");
      setTransactionRef("");
      setAttachmentName("");
      showToast("Support ticket created.", "success");
      setView("active");
    } finally {
      setSubmitting(false);
    }
  }

  const inputCls =
    "w-full h-10 px-3.5 rounded-lg bg-white border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]";

  return (
    <div className="space-y-4 wp-animate-in">
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-6 rounded-b-[24px] text-white flex items-center gap-3">
        <Link
          href="/user/support"
          className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white hover:bg-white/25 transition shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-lg font-bold tracking-tight">Online Customer Support</h1>
          <p className="text-xs text-white/80">Submit and track support tickets</p>
        </div>
      </div>

      {/* 3 Action Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => setView("create")}
          className={`wp-card p-3 text-left cursor-pointer transition ${
            view === "create" ? "border-[#1D4ED8] bg-[#EFF6FF]/40" : ""
          }`}
        >
          <PlusCircle className="w-5 h-5 text-[#1D4ED8] mb-1.5" />
          <p className="font-semibold text-[#0F172A] text-[11px] leading-tight">Create New Ticket</p>
        </button>

        <button
          type="button"
          onClick={() => setView("active")}
          className={`wp-card p-3 text-left cursor-pointer transition ${
            view === "active" ? "border-[#1D4ED8] bg-[#EFF6FF]/40" : ""
          }`}
        >
          <Clock className="w-5 h-5 text-[#B45309] mb-1.5" />
          <p className="font-semibold text-[#0F172A] text-xs">
            Active ({activeTickets.length})
          </p>
        </button>

        <button
          type="button"
          onClick={() => setView("history")}
          className={`wp-card p-3 text-left cursor-pointer transition ${
            view === "history" ? "border-[#1D4ED8] bg-[#EFF6FF]/40" : ""
          }`}
        >
          <CheckCircle2 className="w-5 h-5 text-[#047857] mb-1.5" />
          <p className="font-semibold text-[#0F172A] text-xs">
            History ({historyTickets.length})
          </p>
        </button>
      </div>

      {view === "create" && (
        <form onSubmit={handleCreateTicket} className="wp-card p-4 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">Create New Support Ticket</h2>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">
              Problem Category *
            </label>
            <CustomSelect
              value={category}
              onChange={setCategory}
              options={[
                { value: "Account Issue", label: "Account Issue" },
                { value: "Payment Issue", label: "Payment Issue" },
                { value: "Profile / UID Issue", label: "Profile / UID Issue" },
                { value: "Document / Upload Issue", label: "Document / Upload Issue" },
                { value: "Technical Issue", label: "Technical Issue" },
                { value: "Other", label: "Other" },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                UID (optional)
              </label>
              <input
                type="text"
                name="uid"
                value={uidRef}
                onChange={(e) => setUidRef(e.target.value)}
                placeholder="e.g. KDQWP"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                Transaction ID (optional)
              </label>
              <input
                type="text"
                name="transaction_ref"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                placeholder="WP-TXN-..."
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">Subject *</label>
            <input
              type="text"
              name="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              placeholder="Brief summary of your issue"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">
              Describe your problem *
            </label>
            <textarea
              name="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              placeholder="Provide details..."
              className="w-full p-3 rounded-lg bg-white border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">
              Screenshot (JPG/PNG/WEBP max 5 MB)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setAttachmentName(e.target.files?.[0]?.name || "")}
              className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] text-xs text-[#475569]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl wp-fintech-card hover:opacity-95 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {submitting ? "Submitting..." : "Submit Ticket"}
          </button>
        </form>
      )}

      {(view === "active" || view === "history") && (
        <div className="wp-card p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {view === "active" ? "My Active Tickets" : "Ticket History"}
          </h2>
          {(view === "active" ? activeTickets : historyTickets).length === 0 ? (
            <p className="text-xs text-[#64748B] py-6 text-center">No tickets found.</p>
          ) : (
            <div className="space-y-2.5">
              {(view === "active" ? activeTickets : historyTickets).map((t) => (
                <div
                  key={t.id}
                  className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[#0F172A] text-xs">
                      #{t.id} &mdash; {t.subject}
                    </p>
                    <span className="px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8] text-[10px] font-semibold">
                      {t.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569]">{t.description}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {t.category} &bull; {formatDateTime(t.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* FAQs */}
      <div className="ent-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#0F172A]">Quick Help / FAQs</h2>
          <button
            type="button"
            onClick={() => setView("create")}
            className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
          >
            New Ticket &rarr;
          </button>
        </div>

        <div className="space-y-2">
          {FAQS.map((f, i) => (
            <div key={f.q} className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setFaqOpen(faqOpen === i ? null : i)}
                className="w-full px-4 py-3 text-left text-xs font-semibold text-[#0F172A] flex items-center justify-between cursor-pointer"
              >
                <span>{f.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#64748B] transition-transform ${
                    faqOpen === i ? "rotate-180" : ""
                  }`}
                />
              </button>
              {faqOpen === i && (
                <div className="px-4 pb-3 text-xs text-[#475569] border-t border-[#E2E8F0] pt-2">
                  {f.a}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-[#047857] font-medium">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          Your support requests are private and handled securely.
        </div>
      </div>
    </div>
  );
}
