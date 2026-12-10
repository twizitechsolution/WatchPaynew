"use client";

import React from "react";
import Link from "next/link";
import { Send, MessageSquareText, Megaphone, CheckCircle2, ExternalLink, ChevronRight } from "lucide-react";

const CHANNELS = [
  {
    title: "Telegram Customer Support",
    desc: "Direct 1-on-1 assistance from our support specialists.",
    href: "https://t.me/Watchpaypannel",
    external: true,
    icon: Send,
  },
  {
    title: "Online Customer Support",
    desc: "Submit support tickets and track active case resolutions.",
    href: "/user/online-support",
    external: false,
    icon: MessageSquareText,
  },
  {
    title: "WATCHPAY Official Channel",
    desc: "Platform announcements, updates, and operational notices.",
    href: "https://t.me/+9pQXe_qqZL84YWU9",
    external: true,
    icon: Megaphone,
  },
  {
    title: "WATCHPAY Work Proof Channel",
    desc: "Verified settlement logs and payout confirmations.",
    href: "https://t.me/+3J8Lp3VOzVA4ZGE1",
    external: true,
    icon: CheckCircle2,
  },
];

export default function SupportPage() {
  return (
    <div className="space-y-4 wp-animate-in">
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-6 rounded-b-[24px] text-white">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
          Help Center
        </p>
        <h1 className="text-lg font-bold mt-0.5">Customer Support</h1>
        <p className="text-xs text-white/80 mt-1">
          Reach our support team via Telegram or submit an online support ticket.
        </p>
      </div>

      <div className="space-y-3">
        {CHANNELS.map((c) => {
          const Icon = c.icon;
          const content = (
            <div className="wp-card p-4 flex items-center justify-between gap-3 active:scale-[0.99] transition">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#EAF3FF] text-[#0875D1] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A]">{c.title}</h2>
                  <p className="text-xs text-[#64748B] mt-0.5">{c.desc}</p>
                </div>
              </div>
              {c.external ? (
                <ExternalLink className="w-4 h-4 text-[#64748B] shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              )}
            </div>
          );

          return c.external ? (
            <a key={c.title} href={c.href} target="_blank" rel="noopener noreferrer" className="block">
              {content}
            </a>
          ) : (
            <Link key={c.title} href={c.href} className="block">
              {content}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
