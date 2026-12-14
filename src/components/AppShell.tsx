"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  User as UserIcon,
  Bell,
  Plus,
  Home,
  BarChart3,
  CreditCard,
  Headset,
} from "lucide-react";
import { LiveOrderEngine, LiveOrderPayload } from "./LiveOrderEngine";

interface ShellUser {
  id: number;
  uid: string;
  name: string;
  mobile: string;
  role: string;
  accountStatus: string;
  unreadNotifications: number;
}

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [unread, setUnread] = useState(user.unreadNotifications);

  useEffect(() => {
    setUnread(user.unreadNotifications);
  }, [user.unreadNotifications]);

  useEffect(() => {
    const onLiveOrder = (e: Event) => {
      const detail = (e as CustomEvent<LiveOrderPayload>).detail;
      if (typeof detail?.unreadCount === "number") {
        setUnread(detail.unreadCount);
      } else {
        setUnread((u) => u + 1);
      }
    };
    window.addEventListener("wp:live-order", onLiveOrder);
    return () => window.removeEventListener("wp:live-order", onLiveOrder);
  }, []);

  const showTopHeader = pathname === "/user";

  return (
    <div className="wp-mobile-frame relative flex flex-col">
      <LiveOrderEngine initialStatus={user.accountStatus} />

      {/* Top App Bar (Clean White Header matching Reference) */}
      {showTopHeader && (
        <header className="sticky top-0 z-40 h-14 bg-white px-4 flex items-center justify-between border-b border-[#ECEFF4]">
          <Link href="/user" className="inline-flex items-center no-underline shrink-0">
            <span className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#071940] to-[#092D70] inline-flex items-center shadow-xs shrink-0">
              <img
                src="/assets/img/1xpay-logo.png?v=2"
                alt="1XPay"
                className="h-7 w-auto object-contain shrink-0"
              />
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/user/support"
              aria-label="Customer Support"
              className="w-9 h-9 rounded-full bg-[#F5F6FA] border border-[#ECEFF4] flex items-center justify-center text-[#303B4D] hover:bg-[#EAF3FF] hover:text-[#0875D1] active:scale-95 transition"
            >
              <Headset className="w-4 h-4" />
            </Link>

            <Link
              href="/user/notifications"
              aria-label="Notifications"
              className="relative w-9 h-9 rounded-full bg-[#F5F6FA] border border-[#ECEFF4] flex items-center justify-center text-[#303B4D] hover:bg-[#EAF3FF] hover:text-[#0875D1] active:scale-95 transition"
            >
              <Bell className="w-4 h-4" />
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#0875D1] text-white text-[9px] font-bold flex items-center justify-center">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
          </div>
        </header>
      )}

      {/* Main Mobile Content */}
      <main className="flex-1 px-4 pt-4 pb-28 overflow-x-hidden wp-animate-in">
        {children}
      </main>

      {/* Fixed Native Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full sm:max-w-[440px] z-50 bg-white border-t border-[#ECEFF4] pt-1.5 pb-[max(10px,env(safe-area-inset-bottom))] px-2 shadow-[0_-4px_16px_rgba(9,45,112,0.05)]"
      >
        <div className="grid grid-cols-5 items-center">
          <Link
            href="/user"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold transition active:scale-95 ${
              pathname === "/user" ? "text-[#071940]" : "text-[#7B8492]"
            }`}
          >
            <span
              className={`px-3 py-1 rounded-full transition ${
                pathname === "/user" ? "bg-[#EAF3FF] text-[#0875D1]" : ""
              }`}
            >
              <Home className="w-4.5 h-4.5" />
            </span>
            <span>Home</span>
          </Link>

          <Link
            href="/user/transactions"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold transition active:scale-95 ${
              pathname.startsWith("/user/transactions") || pathname.startsWith("/user/debit-history")
                ? "text-[#071940]"
                : "text-[#7B8492]"
            }`}
          >
            <span
              className={`px-3 py-1 rounded-full transition ${
                pathname.startsWith("/user/transactions") || pathname.startsWith("/user/debit-history")
                  ? "bg-[#EAF3FF] text-[#0875D1]"
                  : ""
              }`}
            >
              <BarChart3 className="w-4.5 h-4.5" />
            </span>
            <span>Stats</span>
          </Link>

          <div className="flex items-center justify-center">
            <Link
              href="/user/add-account"
              aria-label="Add Account"
              className="-mt-7 flex items-center justify-center active:scale-95 transition"
            >
              <div className="w-13 h-13 rounded-full wp-fintech-card text-white border-4 border-[#F5F6FA] shadow-[0_6px_18px_rgba(7,25,64,0.32)] flex items-center justify-center">
                <Plus className="w-6 h-6" />
              </div>
            </Link>
          </div>

          <Link
            href="/user/accounts"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold transition active:scale-95 ${
              pathname.startsWith("/user/accounts") || pathname.startsWith("/user/activate-account")
                ? "text-[#071940]"
                : "text-[#7B8492]"
            }`}
          >
            <span
              className={`px-3 py-1 rounded-full transition ${
                pathname.startsWith("/user/accounts") || pathname.startsWith("/user/activate-account")
                  ? "bg-[#EAF3FF] text-[#0875D1]"
                  : ""
              }`}
            >
              <CreditCard className="w-4.5 h-4.5" />
            </span>
            <span>Accounts</span>
          </Link>

          <Link
            href="/user/profile"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold transition active:scale-95 ${
              pathname.startsWith("/user/profile") ? "text-[#071940]" : "text-[#7B8492]"
            }`}
          >
            <span
              className={`px-3 py-1 rounded-full transition ${
                pathname.startsWith("/user/profile") ? "bg-[#EAF3FF] text-[#0875D1]" : ""
              }`}
            >
              <UserIcon className="w-4.5 h-4.5" />
            </span>
            <span>Profile</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
