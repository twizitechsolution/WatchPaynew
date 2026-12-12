"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  MessageSquareText,
  Phone,
  Zap,
  Lock,
  Settings,
} from "lucide-react";

type SwitchKey =
  | "forwardSms"
  | "autoStartup"
  | "batteryOptimization"
  | "hideRecent"
  | "cactusKeepAlive";

interface SmsConfig {
  mobile: string;
  forwardSms: boolean;
  autoStartup: boolean;
  batteryOptimization: boolean;
  hideRecent: boolean;
  cactusKeepAlive: boolean;
}

const PERMISSION_PROMPTS: Record<
  SwitchKey,
  {
    prompt: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  forwardSms: {
    prompt: "Allow WatchPay to read and send SMS messages?",
    icon: MessageSquareText,
  },
  autoStartup: {
    prompt: "Allow WatchPay to Auto Start in background?",
    icon: Phone,
  },
  batteryOptimization: {
    prompt: "Allow app to run continuously without battery limit?",
    icon: Zap,
  },
  hideRecent: {
    prompt: "Allow app to hide from recent apps?",
    icon: Lock,
  },
  cactusKeepAlive: {
    prompt: "Allow silent background music service?",
    icon: Settings,
  },
};

export default function SmsForwarderPage() {
  const [config, setConfig] = useState<SmsConfig>({
    mobile: "",
    forwardSms: false,
    autoStartup: false,
    batteryOptimization: false,
    hideRecent: false,
    cactusKeepAlive: false,
  });
  const [loading, setLoading] = useState(true);
  const [pendingKey, setPendingKey] = useState<SwitchKey | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetch("/api/sms-forwarder", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.config) {
          setConfig({
            mobile: d.config.mobile || "",
            forwardSms: Boolean(d.config.forwardSms),
            autoStartup: Boolean(d.config.autoStartup),
            batteryOptimization: Boolean(d.config.batteryOptimization),
            hideRecent: Boolean(d.config.hideRecent),
            cactusKeepAlive: Boolean(d.config.cactusKeepAlive),
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const isOnline =
    config.forwardSms &&
    config.autoStartup &&
    config.batteryOptimization &&
    config.hideRecent &&
    config.cactusKeepAlive;

  async function saveUpdate(patch: Partial<SmsConfig>) {
    const next = { ...config, ...patch };
    setConfig(next);
    await fetch("/api/sms-forwarder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).catch(() => {});
  }

  function handleToggle(key: SwitchKey) {
    if (config[key]) {
      // Turning OFF directly
      saveUpdate({ [key]: false });
    } else {
      // Turning ON shows permission dialog
      setPendingKey(key);
    }
  }

  function handleAllow() {
    if (!pendingKey) return;
    const key = pendingKey;
    setPendingKey(null);
    saveUpdate({ [key]: true });
  }

  function handleDeny() {
    setPendingKey(null);
  }

  function ToggleSwitch({
    checked,
    onClick,
    label,
  }: {
    checked: boolean;
    onClick: () => void;
    label: string;
  }) {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onClick}
        className={`w-12 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
          checked ? "bg-[#0875D1]" : "bg-[#CBD5E1]"
        }`}
      >
        <div
          className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
            checked ? "translate-x-6" : "translate-x-0"
          }`}
        />
      </button>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-20 rounded-2xl bg-slate-200" />
        <div className="h-32 rounded-2xl bg-slate-200" />
        <div className="h-64 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  const promptMeta = pendingKey ? PERMISSION_PROMPTS[pendingKey] : null;
  const PromptIcon = promptMeta?.icon;

  return (
    <div className="space-y-4 wp-animate-in">
      {/* Unified Navy Gradient Header with Live Status */}
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-5 pb-11 rounded-b-[24px] text-white flex items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight">SMS Forwarder</h1>
          <p className="text-xs text-white/80 mt-0.5">Real-time Bank SMS &amp; UPI Sync</p>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-wide text-white inline-flex items-center gap-1.5 shrink-0 border ${
            isOnline
              ? "bg-[#16A34A] border-emerald-300/40"
              : "bg-[#EF4444] border-red-300/40"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          {isOnline ? "ONLINE" : "OFFLINE"}
        </span>
      </div>

      {/* Overlapping Bank Details Section */}
      <div className="-mt-7 relative z-10 bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_6px_20px_rgba(7,25,64,0.08)] p-4 space-y-2.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#0875D1]">
          Bank Details
        </p>
        <div>
          <h2 className="text-sm font-bold text-[#303B4D]">Bank Register Mobile Number</h2>
          <p className="text-xs text-[#7B8492] mt-0.5">
            Please enter your 10-digit registered mobile number.
          </p>
        </div>
        <div className="flex items-center rounded-xl border border-[#ECEFF4] bg-white overflow-hidden focus-within:border-[#0875D1]">
          <span className="px-3.5 py-3 bg-[#EAF3FF] text-sm font-bold text-[#071940] border-r border-[#ECEFF4]">
            +91
          </span>
          <input
            type="tel"
            maxLength={10}
            value={config.mobile}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/\D/g, "").slice(0, 10);
              setConfig((prev) => ({ ...prev, mobile: cleaned }));
            }}
            onBlur={() => saveUpdate({ mobile: config.mobile })}
            placeholder="8989898989"
            className="flex-1 h-11 px-3.5 text-sm font-semibold text-[#303B4D] focus:outline-none tabular-nums"
          />
        </div>
      </div>

      {/* Forwarding Function */}
      <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] overflow-hidden">
        <div className="px-4 py-2.5 bg-[#F5F6FA] border-b border-[#ECEFF4]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#7B8492]">
            Forwarding Function
          </p>
        </div>
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#EAF3FF] text-[#0875D1] flex items-center justify-center shrink-0">
              <MessageSquareText className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#303B4D]">Forward Sms</p>
              <p className="text-xs text-[#7B8492] mt-0.5">
                Main switch, requires permissions to read and send SMS messages.
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={config.forwardSms}
            onClick={() => handleToggle("forwardSms")}
            label="Forward Sms"
          />
        </div>
      </div>

      {/* Keep Alive Settings */}
      <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] overflow-hidden">
        <div className="px-4 py-2.5 bg-[#F5F6FA] border-b border-[#ECEFF4]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#7B8492]">
            Keep Alive Settings
          </p>
        </div>
        <div className="divide-y divide-[#ECEFF4]">
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#EAF9F0] text-[#16A34A] flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#303B4D]">Auto Startup</p>
                <p className="text-xs text-[#7B8492] mt-0.5">
                  Allow Apps to Self-Start for background running.
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={config.autoStartup}
              onClick={() => handleToggle("autoStartup")}
              label="Auto Startup"
            />
          </div>

          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#FFF2E7] text-[#F97316] flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#303B4D]">Battery Optimization</p>
                <p className="text-xs text-[#7B8492] mt-0.5">
                  Ignore battery limits for continuous background running.
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={config.batteryOptimization}
              onClick={() => handleToggle("batteryOptimization")}
              label="Battery Optimization"
            />
          </div>

          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#F4ECFF] text-[#7C3AED] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#303B4D]">Hide from recent Apps</p>
                <p className="text-xs text-[#7B8492] mt-0.5">
                  Hide SmsForwarder from recent task list.
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={config.hideRecent}
              onClick={() => handleToggle("hideRecent")}
              label="Hide from recent Apps"
            />
          </div>

          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#FFF9DF] text-[#D97706] flex items-center justify-center shrink-0">
                <Settings className="w-5 h-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#303B4D]">Enable Cactus Keep Alive</p>
                <p className="text-xs text-[#7B8492] mt-0.5">
                  Silent process for JobScheduler and background service
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={config.cactusKeepAlive}
              onClick={() => handleToggle("cactusKeepAlive")}
              label="Enable Cactus Keep Alive"
            />
          </div>
        </div>
      </div>

      {/* Native Permission Dialog (Portal centered, no blur) */}
      {mounted &&
        pendingKey &&
        promptMeta &&
        PromptIcon &&
        createPortal(
          <div className="fixed inset-0 z-[9998] bg-slate-900/25 flex items-center justify-center p-4">
            <div className="w-full max-w-[330px] rounded-2xl bg-white border border-[#ECEFF4] shadow-[0_12px_36px_rgba(9,45,112,0.16)] overflow-hidden text-center">
              <div className="px-6 pt-6 pb-5">
                <div className="w-11 h-11 mx-auto mb-3 rounded-xl bg-[#E8FAFC] text-[#12B9D5] flex items-center justify-center">
                  <PromptIcon className="w-6 h-6" />
                </div>
                <p className="text-[15px] font-semibold text-[#303B4D] leading-snug">
                  {promptMeta.prompt}
                </p>
              </div>
              <div className="border-t border-[#ECEFF4] divide-y divide-[#ECEFF4]">
                <button
                  type="button"
                  onClick={handleAllow}
                  className="w-full py-3.5 text-sm font-semibold text-[#12B9D5] hover:bg-[#F5F6FA] transition cursor-pointer"
                >
                  Allow
                </button>
                <button
                  type="button"
                  onClick={handleDeny}
                  className="w-full py-3.5 text-sm font-semibold text-[#DC2626] hover:bg-red-50/50 transition cursor-pointer"
                >
                  Don&apos;t allow
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
