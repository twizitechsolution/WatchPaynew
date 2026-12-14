"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { getOfficialBankLogo, getOfficialUpiLogo } from "@/lib/indianBanks";
import { getCryptoWalletLogo } from "@/lib/cryptoWallets";

export interface LiveCreditItem {
  tx_type?: "CREDIT" | "DEBIT";
  account_id: number;
  account_type: string;
  is_crypto?: boolean;
  usdt_amount?: number;
  usdt_rate?: number;
  wallet_app?: string | null;
  wallet_address?: string | null;
  network?: string | null;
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

const DEFAULT_BANK_UPI_APPS = [
  "PhonePe",
  "Google Pay",
  "Paytm",
  "Amazon Pay",
  "CRED",
] as const;

function formatUpiDisplayName(upiApp?: string | null): string {
  const app = (upiApp || "").trim();
  if (!app) return "Paytm";
  const lower = app.toLowerCase();
  if (lower.includes("phonepe")) return "PhonePe";
  if (lower.includes("google") || lower.includes("gpay")) return "Google Pay";
  if (lower.includes("navi")) return "Navi";
  if (lower.includes("bhim")) return "BHIM";
  if (lower.includes("amazon")) return "Amazon Pay";
  if (lower.includes("cred")) return "CRED";
  if (lower.includes("super")) return "Super.money";
  if (lower.includes("whatsapp")) return "WhatsApp Pay";
  if (lower.includes("paytm")) return "Paytm";
  return app;
}

function resolveAssociatedUpiApp(credit: LiveCreditItem): string {
  if (credit.upi_app && credit.upi_app.trim()) {
    return formatUpiDisplayName(credit.upi_app);
  }
  const idx = Math.abs(Number(credit.account_id) || 0) % DEFAULT_BANK_UPI_APPS.length;
  return DEFAULT_BANK_UPI_APPS[idx];
}

export function LiveOrderEngine({
  initialStatus,
  externalOnly = false,
}: {
  initialStatus: string;
  externalOnly?: boolean;
}) {
  const [isRunning, setIsRunning] = useState(!externalOnly && initialStatus === "ACTIVE");
  const [popup, setPopup] = useState<ActivePopup | null>(null);

  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handoffTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settlementTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const smsAudioRef = useRef<HTMLAudioElement | null>(null);
  const paytmAudioRef = useRef<HTMLAudioElement | null>(null);
  const usdtAudioRef = useRef<HTMLAudioElement | null>(null);
  const unlockedRef = useRef(false);
  const sequenceVersionRef = useRef(0);

  // Preload & unlock Truecaller, Paytm, and Binance/USDT notification sounds
  useEffect(() => {
    const smsAudio = new Audio("/assets/audio/truecaller-notification.mp3");
    smsAudio.preload = "auto";
    smsAudio.volume = 0.85;
    smsAudioRef.current = smsAudio;

    const paytmAudio = new Audio("/assets/audio/paytm-notification.mp3");
    paytmAudio.preload = "auto";
    paytmAudio.volume = 0.85;
    paytmAudioRef.current = paytmAudio;

    const usdtAudio = new Audio("/assets/audio/usdt-notification.mp3");
    usdtAudio.preload = "auto";
    usdtAudio.volume = 0.75;
    usdtAudioRef.current = usdtAudio;

    const unlock = () => {
      if (unlockedRef.current) return;
      unlockedRef.current = true;
      [smsAudio, paytmAudio, usdtAudio].forEach((a) => {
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

    const events = ["pointerdown", "touchstart", "keydown", "wheel", "click"] as const;
    events.forEach((ev) => document.addEventListener(ev, unlock, { passive: true }));
    return () => {
      events.forEach((ev) => document.removeEventListener(ev, unlock));
    };
  }, []);

  function playUpiAppChime(upiApp?: string | null): boolean {
    const app = (upiApp || "").toLowerCase();
    if (!app || app.includes("paytm")) return false;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      const ctx = new AudioCtx();

      // Distinct multi-note signatures per UPI app
      const profiles: Record<string, { freqs: number[]; dur: number; type: OscillatorType }> = {
        google: { freqs: [880, 1174.66, 1396.91], dur: 0.11, type: "sine" }, // GPay bright tri-chime
        phonepe: { freqs: [659.25, 987.77], dur: 0.14, type: "triangle" }, // PhonePe purple dual-chime
        navi: { freqs: [783.99, 1046.5], dur: 0.12, type: "sine" },
        bhim: { freqs: [523.25, 659.25, 783.99], dur: 0.1, type: "triangle" },
        amazon: { freqs: [587.33, 880], dur: 0.13, type: "sine" },
        cred: { freqs: [392.0, 587.33, 783.99], dur: 0.11, type: "sine" },
        super: { freqs: [932.33, 1244.51], dur: 0.11, type: "triangle" },
        whatsapp: { freqs: [698.46, 932.33], dur: 0.09, type: "sine" },
      };

      const matchedKey =
        Object.keys(profiles).find((k) => app.includes(k)) || "google";
      const profile = profiles[matchedKey];

      let t = ctx.currentTime;
      profile.freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = profile.type;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.22, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + profile.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + profile.dur + 0.02);
        t += profile.dur * 0.82;
      });
      return true;
    } catch {
      return false;
    }
  }

  function playSound(type: "sms" | "paytm" | "usdt", upiApp?: string | null) {
    if (type === "paytm" && playUpiAppChime(upiApp)) {
      return;
    }
    const audio =
      type === "sms"
        ? smsAudioRef.current
        : type === "usdt"
          ? usdtAudioRef.current
          : paytmAudioRef.current;
    if (!audio) return;
    try {
      audio.currentTime = 0;
      audio.volume = type === "usdt" ? 0.75 : 0.85;
      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    } catch {
      // ignore autoplay block
    }
  }

  useEffect(() => {
    setIsRunning(!externalOnly && initialStatus === "ACTIVE");
  }, [initialStatus, externalOnly]);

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

    if (credit.is_crypto) {
      setPopup({
        id: Date.now(),
        variant: "paytm",
        credit,
        timeStr,
        dateTimeStr,
      });
      playSound("usdt");
      hideTimerRef.current = setTimeout(() => {
        if (sequenceVersionRef.current !== seqId) return;
        setPopup(null);
      }, 5000);
      return;
    }

    setPopup({
      id: Date.now(),
      variant: "sms",
      credit,
      timeStr,
      dateTimeStr,
    });
    playSound("sms");

    handoffTimerRef.current = setTimeout(() => {
      if (sequenceVersionRef.current !== seqId) return;
      setPopup({
        id: Date.now() + 1,
        variant: "paytm",
        credit,
        timeStr,
        dateTimeStr,
      });
      playSound("paytm", resolveAssociatedUpiApp(credit));

      hideTimerRef.current = setTimeout(() => {
        if (sequenceVersionRef.current !== seqId) return;
        setPopup(null);
      }, 3000);
    }, 2600);
  };

  useEffect(() => {
    const onStatusChange = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          accountStatus: string;
          settlementDebits?: LiveCreditItem[];
        }>
      ).detail;
      if (detail?.accountStatus) {
        const active = detail.accountStatus === "ACTIVE";
        setIsRunning(active);

        if (!active && detail.settlementDebits && detail.settlementDebits.length > 0) {
          settlementTimersRef.current.forEach((t) => clearTimeout(t));
          settlementTimersRef.current = [];
          detail.settlementDebits.forEach((debitItem, idx) => {
            const timer = setTimeout(() => {
              triggerOrderSequence(debitItem);
            }, idx * 6000);
            settlementTimersRef.current.push(timer);
          });
        }
      }
    };
    window.addEventListener("wp:account-status", onStatusChange);
    return () => window.removeEventListener("wp:account-status", onStatusChange);
  }, []);

  useEffect(() => {
    const onExternalNotify = (e: Event) => {
      const detail = (e as CustomEvent<LiveCreditItem>).detail;
      if (detail) {
        triggerOrderSequence(detail);
      }
    };
    window.addEventListener("wp:trigger-notification", onExternalNotify);
    return () => window.removeEventListener("wp:trigger-notification", onExternalNotify);
  }, []);

  useEffect(() => {
    if (externalOnly || !isRunning) {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      return;
    }

    let cancelled = false;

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
  const isDebit = credit.tx_type === "DEBIT";
  const isCrypto = Boolean(credit.is_crypto);
  const isUpiOnly = !isCrypto && credit.account_type === "UPI" && Boolean(credit.upi_app);
  const associatedUpiApp = resolveAssociatedUpiApp(credit);
  const upiDisplayName = formatUpiDisplayName(credit.upi_app);
  const upiLogoUrl = getOfficialUpiLogo(associatedUpiApp);
  const cryptoLogoUrl = getCryptoWalletLogo(credit.wallet_app);
  const senderDisplay = isCrypto
    ? credit.wallet_app || "USDT Wallet"
    : isUpiOnly
      ? upiDisplayName
      : credit.bank_name;
  const senderLogoUrl = isCrypto
    ? cryptoLogoUrl
    : isUpiOnly
      ? upiLogoUrl
      : getOfficialBankLogo(credit.bank_name);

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
                <div className="min-w-0">
                  <div className="sms-bank-name">
                    {senderDisplay}
                    <span
                      className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#0087FF] text-white ml-1.5 shrink-0"
                      title="Verified Business"
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  </div>
                </div>
              </div>

              <div className="sms-credit-row">
                <span className={isDebit ? "sms-debit" : "sms-credit"}>
                  {isDebit ? "-" : "+"} ₹{credit.amount.toLocaleString("en-IN")}
                </span>
                <span className={isDebit ? "sms-debited-pill" : "sms-credited-pill"}>
                  {isDebit ? "Debited" : "Credited"}
                </span>
              </div>

              <p className="sms-text">
                {isDebit ? (
                  credit.account_number ? (
                    <>
                      UPI Transfer to <b>{credit.sender_name}</b> from{" "}
                      <b>Account {credit.last4}</b>
                    </>
                  ) : (
                    <>
                      UPI Transfer to <b>{credit.sender_name}</b> from{" "}
                      <b>{credit.upi_id || credit.last4}</b>
                    </>
                  )
                ) : credit.account_number ? (
                  <>
                    UPI Transfer from <b>{credit.sender_name}</b> to{" "}
                    <b>Account {credit.last4}</b>
                  </>
                ) : (
                  <>
                    UPI Transfer from <b>{credit.sender_name}</b> to{" "}
                    <b>{credit.upi_id || credit.last4}</b>
                  </>
                )}
              </p>

              <div className="sms-ai">
                <Sparkles className="w-3.5 h-3.5 text-[#60A5FA]" />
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

  if (isCrypto) {
    const isTrc20 =
      credit.account_type === "USDT_TRC20" ||
      (credit.network || "").toUpperCase().includes("TRC20");

    return (
      <div
        role="status"
        aria-live="polite"
        onClick={() => setPopup(null)}
        className="paytm-toast binance-toast paytm-open"
      >
        <div className="binance-icon">
          <img
            src={cryptoLogoUrl}
            alt={senderDisplay}
            className="w-11 h-11 rounded-xl object-contain"
          />
          <span
            className="binance-net-logo"
            aria-label={isTrc20 ? "TRON TRC20" : "BNB Smart Chain BEP20"}
            title={isTrc20 ? "TRON TRC20" : "BNB Smart Chain BEP20"}
          >
            {isTrc20 ? (
              <svg viewBox="0 0 32 32" className="w-full h-full">
                <circle cx="16" cy="16" r="15" fill="#FF0013" />
                <path
                  d="M9 10.5L23.5 13L15.2 23.5L9 10.5ZM9 10.5L16.2 15.6L23.5 13"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 32 32" className="w-full h-full">
                <circle cx="16" cy="16" r="15" fill="#F3BA2F" />
                <path
                  d="M16 8L19.8 11.8L13 18.6L9.2 14.8L16 8ZM21.5 13.5L25.3 17.3L21.5 21.1L17.7 17.3L21.5 13.5ZM10.5 13.5L14.3 17.3L10.5 21.1L6.7 17.3L10.5 13.5ZM16 19L19.8 22.8L16 26.6L12.2 22.8L16 19Z"
                  fill="#FFFFFF"
                />
              </svg>
            )}
          </span>
        </div>
        <div className="paytm-copy">
          <div className="paytm-title-row">
            <div className="paytm-title binance-title-wrap">
              <span className="binance-usdt-inline" aria-hidden="true">
                <svg viewBox="0 0 32 32" className="w-[18px] h-[18px]">
                  <circle cx="16" cy="16" r="15" fill="#26A17B" />
                  <path
                    d="M10 10H22V13H17.5V23H14.5V13H10V10Z"
                    fill="#FFFFFF"
                  />
                  <ellipse
                    cx="16"
                    cy="15.5"
                    rx="7"
                    ry="1.8"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.4"
                  />
                </svg>
              </span>
              <span className="paytm-title-text">
                {senderDisplay}: {isDebit ? "Sent" : "Received"} ${credit.usdt_amount ?? 0}
              </span>
            </div>
            <span className="paytm-now">now</span>
          </div>
          <div className="paytm-sub">
            {isDebit ? "Withdrawn from" : "Deposited in"} your {senderDisplay} &bull;&bull;&bull;&bull;{credit.last4} on {dateTimeStr}
          </div>
        </div>
        <div className="paytm-pill" />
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
        <img src={upiLogoUrl} alt={associatedUpiApp} />
      </div>
      <div className="paytm-copy">
        <div className="paytm-title-row">
          <div className="paytm-title">
            <span className="paytm-title-text">
              {isDebit
                ? `Sent ₹${credit.amount.toLocaleString("en-IN")} to ${credit.sender_name}`
                : `Received ₹${credit.amount.toLocaleString("en-IN")} from ${credit.sender_name}`}
            </span>
          </div>
          <span className="paytm-now">now</span>
        </div>
        <div className="paytm-sub">
          {isDebit ? "Debited from" : "Deposited in"} your {senderDisplay} - {credit.last4} on {dateTimeStr}
        </div>
      </div>
      <div className="paytm-pill" />
    </div>
  );
}
