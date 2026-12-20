"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Send,
  MessageSquareText,
  Megaphone,
  Layers,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
} from "lucide-react";

interface SupportLinks {
  telegram_support_url: string;
  online_support_url: string;
  official_channel_url: string;
  work_panel_channel_url: string;
  work_proof_channel_url: string;
}

const DEFAULT_LINKS: SupportLinks = {
  telegram_support_url: "https://t.me/1XPaypannel",
  online_support_url: "/user/online-support",
  official_channel_url: "https://t.me/+9pQXe_qqZL84YWU9",
  work_panel_channel_url: "https://t.me/1XPaypannel",
  work_proof_channel_url: "https://t.me/+3J8Lp3VOzVA4ZGE1",
};

function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

export default function SupportPage() {
  const [links, setLinks] = useState<SupportLinks>(DEFAULT_LINKS);

  useEffect(() => {
    fetch("/api/support-links", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.links) {
          setLinks((prev) => ({
            telegram_support_url: d.links.telegram_support_url || prev.telegram_support_url,
            online_support_url: d.links.online_support_url || prev.online_support_url,
            official_channel_url: d.links.official_channel_url || prev.official_channel_url,
            work_panel_channel_url: d.links.work_panel_channel_url || prev.work_panel_channel_url,
            work_proof_channel_url: d.links.work_proof_channel_url || prev.work_proof_channel_url,
          }));
        }
      })
      .catch(() => {});
  }, []);

  const channels = [
    {
      title: "Telegram Customer Support",
      desc: "Direct 1-on-1 assistance from our support specialists.",
      href: links.telegram_support_url,
      icon: Send,
    },
    {
      title: "Online Customer Support",
      desc: "Submit support tickets and track active case resolutions.",
      href: links.online_support_url,
      icon: MessageSquareText,
    },
    {
      title: "1XPay Official Channel",
      desc: "Platform announcements, updates, and operational notices.",
      href: links.official_channel_url,
      icon: Megaphone,
    },
    {
      title: "1XPay Work Panel Channel",
      desc: "Live work panel instructions, rates, and updates.",
      href: links.work_panel_channel_url,
      icon: Layers,
    },
    {
      title: "1XPay Work Proof Channel",
      desc: "Verified settlement logs and payout confirmations.",
      href: links.work_proof_channel_url,
      icon: CheckCircle2,
    },
  ];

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
        {channels.map((c) => {
          const Icon = c.icon;
          const external = isExternalUrl(c.href);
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
              {external ? (
                <ExternalLink className="w-4 h-4 text-[#64748B] shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              )}
            </div>
          );

          return external ? (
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
