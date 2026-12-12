"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sparkles, Check } from "lucide-react";

export interface LiveCreditItem {
  account_id: number;
  account_type: string;
  bank_name: string;
  account_number: string | null;
  last4: string;
  upi_id: string | null;
  upi_app: string | null;
  sender_name: string;
  amount: number;
  commission: number;
}

export interface LiveOrderPayload {
  available_balance: number;
  today_commission: number;
  today_volume: number;
  total_commission: number;
  total_withdraw: number;
  recentTransactions?: unknown[];
  unreadCount?: number;
  credits: LiveCreditItem[];
}

interface ActivePopup {
  id: number;
  variant: "sms" | "paytm";
  credit: LiveCreditItem;
  timeStr: string;
  dateTimeStr: string;
}

function getBankLogoUrl(bankName: string): string {
  const lower = bankName.toLowerCase();
  if (lower.includes("sbi") || lower.includes("state bank")) {
    return "/assets/img/banks/sbi.png";
  }
  if (lower.includes("standard chartered")) {
    return "/assets/img/banks/standard-chartered.svg";
  }
  if (lower.includes("bank of india") || lower.includes("boi")) {
    return "/assets/img/banks/bank-of-india.svg";
  }
  if (lower.includes("hdfc")) {
    return "/assets/img/banks/hdfc.svg";
  }
  if (lower.includes("icici")) {
    return "/assets/img/banks/icici.svg";
  }
  if (lower.includes("axis")) {
    return "/assets/img/banks/axis.svg";
  }
  return "/assets/img/banks/default-bank.svg";
}

function getUpiAppLogo(upiApp?: string | null): { src: string; alt: string } {
  const app = (upiApp || "").toLowerCase();
  if (app.includes("phonepe")) return { src: "/assets/img/upi/phonepe.svg", alt: "PhonePe" };
  if (app.includes("google") || app.includes("gpay")) return { src: "/assets/img/upi/gpay.svg", alt: "Google Pay" };
  if (app.includes("navi")) return { src: "/assets/img/upi/navi.svg", alt: "Navi" };
  if (app.includes("bhim")) return { src: "/assets/img/upi/bhim.svg", alt: "BHIM" };
  if (app.includes("amazon")) return { src: "/assets/img/upi/amazonpay.svg", alt: "Amazon Pay" };
  if (app.includes("cred")) return { src: "/assets/img/upi/cred.svg", alt: "CRED" };
  if (app.includes("super")) return { src: "/assets/img/upi/supermoney.svg", alt: "Super.money" };
  if (app.includes("whatsapp")) return { src: "/assets/img/upi/whatsapp.svg", alt: "WhatsApp Pay" };
  if (app.includes("paytm")) return { src: "/assets/img/banks/paytm-mark.jpg", alt: "Paytm" };
  return { src: "/assets/img/banks/paytm-mark.jpg", alt: "Paytm" };
}

export function LiveOrderEngine({ initialStatus }: { initialStatus: string }) {
  const [isRunning, setIsRunning] = useState(initialStatus === "ACTIVE");
  const [popup, setPopup] = useState<ActivePopup | null>(null);

  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handoffTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const smsAudioRef = useRef<HTMLAudioElement | null>(null);
  const paytmAudioRef = useRef<HTMLAudioElement | null>(null);
  const unlockedRef = useRef(false);
  const sequenceVersionRef = useRef(0);

  // Preload & unlock Truecaller and Paytm notification sounds
  useEffect(() => {
    const smsAudio = new Audio("/assets/audio/truecaller-notification.mp3");
    smsAudio.preload = "auto";
    smsAudio.volume = 0.85;
    smsAudioRef.current = smsAudio;

    const paytmAudio = new Audio("/assets/audio/paytm-notification.mp3");
    paytmAudio.preload = "auto";
    paytmAudio.volume = 0.85;
    paytmAudioRef.current = paytmAudio;

    const unlock = () => {
      if (unlockedRef.current) return;
      unlockedRef.current = true;
      [smsAudio, paytmAudio].forEach((a) => {
        try {
          const prevVol = a.volume;
          a.volume = 0;
          const p = a.play();
          if (p && typeof p.then === "function") {
            p.then(() => {
              a.pause();
              a.currentTime = 0;
              a.volume = prevVol;
            }).catch(() => {
              a.volume = prevVol;
            });
          }
        } catch {
          // ignore
        }
      });
    };

    const events = ["pointerdown", "touchstart", "keydown", "click"] as const;
    events.forEach((ev) => document.addEventListener(ev, unlock, { passive: true }));
    return () => {
      events.forEach((ev) => document.removeEventListener(ev, unlock));
    };
  }, []);

  function playSound(type: "sms" | "paytm") {
    const audio = type === "sms" ? smsAudioRef.current : paytmAudioRef.current;
    if (!audio) return;
    try {
      audio.currentTime = 0;
      audio.volume = 0.85;
      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    } catch {
      // ignore autoplay block
    }
  }

  useEffect(() => {
    setIsRunning(initialStatus === "ACTIVE");
  }, [initialStatus]);

  useEffect(() => {
    const onStatusChange = (e: Event) => {
      const detail = (e as CustomEvent<{ accountStatus: string }>).detail;
      if (detail?.accountStatus) {
        const active = detail.accountStatus === "ACTIVE";
        setIsRunning(active);
        // On stop: halt further polling immediately, but let any in-flight
        // notification sequence (e.g. Truecaller -> Paytm) finish naturally.
      }
    };
    window.addEventListener("wp:account-status", onStatusChange);
    return () => window.removeEventListener("wp:account-status", onStatusChange);
  }, []);

  useEffect(() => {
    if (!isRunning) {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      return;
    }

    let cancelled = false;

    const triggerOrderSequence = (credit: LiveCreditItem) => {
      const seqId = ++sequenceVersionRef.current;
      if (handoffTimerRef.current) clearTimeout(handoffTimerRef.current);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);

      const now = new Date();
      const timeStr = now
        .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })
        .toLowerCase();
      const dateStr = now.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
      const padTime = now
        .toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })
        .toLowerCase();
      const dateTimeStr = `${dateStr} at ${padTime}`;

      // 1. Show Truecaller Bank SMS Notification + play Truecaller SMS sound
      setPopup({
        id: Date.now(),
        variant: "sms",
        credit,
        timeStr,
        dateTimeStr,
      });
      playSound("sms");

      // 2. After 2.6s, dismiss Truecaller and show Paytm Notification + play Paytm sound
      handoffTimerRef.current = setTimeout(() => {
        if (sequenceVersionRef.current !== seqId) return;
        setPopup({
          id: Date.now() + 1,
          variant: "paytm",
          credit,
          timeStr,
          dateTimeStr,
        });
        playSound("paytm");

        // 3. After 3.0s, clear Paytm popup cleanly
        hideTimerRef.current = setTimeout(() => {
          if (sequenceVersionRef.current !== seqId) return;
          setPopup(null);
        }, 3000);
      }, 2600);
    };

    const tick = async () => {
      if (cancelled) return;
      try {
        const res = await fetch("/api/credit-engine", { method: "POST" });
        const data = await res.json();
        if (!cancelled && data?.success && data.active && data.credits?.length > 0) {
          window.dispatchEvent(new CustomEvent("wp:live-order", { detail: data }));
          triggerOrderSequence(data.credits[0]);
        }
      } catch {
        // ignore transient network errors
      }
      if (!cancelled) {
        // Wait for Truecaller (2.6s) + Paytm (3.0s) + brief gap (2.5s - 4.5s)
        const nextDelay = 8200 + Math.floor(Math.random() * 2000);
        pollTimerRef.current = setTimeout(tick, nextDelay);
      }
    };

    pollTimerRef.current = setTimeout(tick, 900);

    return () => {
      cancelled = true;
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    };
  }, [isRunning]);

  if (!popup) return null;

  const { credit, variant, timeStr, dateTimeStr } = popup;
  const isUpiOnly = credit.account_type === "UPI" && Boolean(credit.upi_app);
  const upiLogo = getUpiAppLogo(credit.upi_app);
  const senderDisplay = isUpiOnly ? upiLogo.alt : credit.bank_name;
  const senderLogoUrl = isUpiOnly ? upiLogo.src : getBankLogoUrl(credit.bank_name);

  if (variant === "sms") {
    return (
      <div id="smsToastContainer">
        <div className="sms-toast sms-open" role="status" aria-live="polite">
          <div className="sms-bar">
            <span className="sms-brand">
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="10.5" fill="#ffffff" />
                <path
                  d="M9.4 7.3c.3-.3.8-.3 1.1 0l1.2 1.2c.3.3.3.8 0 1.1l-.7.7c.6 1.2 1.6 2.2 2.8 2.8l.7-.7c.3-.3.8-.3 1.1 0l1.2 1.2c.3.3.3.8 0 1.1l-.8.8c-.7.7-1.8.9-2.7.5-2.6-1.1-4.8-3.3-5.9-5.9-.4-.9-.2-2 .5-2.7l.8-.8z"
                  fill="#0087FF"
                />
              </svg>
              truecaller
            </span>
            <span className="sms-bar-meta">SMS &bull; {timeStr}</span>
            <button
              type="button"
              onClick={() => setPopup(null)}
              aria-label="Dismiss"
              className="sms-close"
            >
              &times;
            </button>
          </div>

          <div className="sms-card">
            <div className="sms-body">
              <div className="sms-bank-row">
                <img
                  src={senderLogoUrl}
                  alt={senderDisplay}
                  className="sms-bank-logo"
                />
                <span className="sms-bank-name">
                  {senderDisplay}
                  <span
                    className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#0087FF] text-white ml-1.5"
                    title="Verified"
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                </span>
              </div>

              <div className="sms-credit">
                + ₹{credit.amount.toLocaleString("en-IN")}
              </div>

              <p className="sms-text">
                UPI Transfer from <b>{credit.sender_name}</b> to{" "}
                {credit.account_number ? (
                  <>
                    Account <b>{credit.last4}</b>
                  </>
                ) : (
                  <>
                    UPI <b>{credit.upi_id || credit.last4}</b>
                  </>
                )}
              </p>

              <div className="sms-ai">
                <Sparkles className="w-3.5 h-3.5 text-[#0087FF]" />
                <span>AI summary</span>
              </div>
            </div>

            <div className="sms-actions">
              <button
                type="button"
                onClick={() => setPopup(null)}
                className="sms-act"
              >
                Mark as Read
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={() => setPopup(null)}
      className="paytm-toast paytm-open"
    >
      <div className="paytm-icon">
        <img src={upiLogo.src} alt={upiLogo.alt} />
      </div>
      <div className="paytm-copy">
        <div className="paytm-title-row">
          <div className="paytm-title">
            <span className="paytm-title-text">
              Received ₹{credit.amount.toLocaleString("en-IN")} from {credit.sender_name}
            </span>
          </div>
          <span className="paytm-now">now</span>
        </div>
        <div className="paytm-sub">
          Deposited in your {senderDisplay} - {credit.last4} on {dateTimeStr}
        </div>
      </div>
      <div className="paytm-pill" />
    </div>
  );
}
