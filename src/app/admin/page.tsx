"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Image as ImageIcon,
  MessageSquareText,
  ArrowDownToLine,
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
  Eye,
  EyeOff,
  Upload,
} from "lucide-react";
import { formatINR, formatShortDate } from "@/lib/format";
import { CustomSelect } from "@/components/CustomSelect";

type Tab = "overview" | "popups" | "users" | "accounts" | "tickets" | "withdrawals";

interface AdminData {
  stats: {
    totalUsers: number;
    activeUsers: number;
    pendingAccounts: number;
    totalBalancePool: number;
    totalWithdrawals: number;
    openTickets: number;
  };
  users: {
    id: number;
    uid: string;
    name: string;
    mobile: string;
    isPremium: boolean;
    accountStatus: "ACTIVE" | "STOPPED";
    isActivated: boolean;
    availableBalance: number;
    totalCommission: number;
  }[];
  accounts: {
    id: number;
    type: string;
    status: string;
    bankName: string | null;
    accountNumber: string | null;
    upiApp: string | null;
    upiId: string | null;
    user: { uid: string; name: string; mobile: string };
  }[];
  withdrawals: {
    id: number;
    amount: number;
    methodLabel: string;
    status: string;
    createdAt: string;
    user: { uid: string; name: string };
  }[];
  tickets: {
    id: number;
    category: string;
    subject: string;
    description: string;
    status: string;
    createdAt: string;
    user: { uid: string; name: string; mobile: string };
  }[];
  popups: {
    id: number;
    badge: string;
    title: string;
    message: string;
    imageUrl: string | null;
    buttonText: string;
    isActive: boolean;
    sortOrder: number;
  }[];
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);

  // Popup form
  const [badge, setBadge] = useState("SECURITY NOTICE");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [buttonText, setButtonText] = useState("Confirm & Next");
  const [usdtRate, setUsdtRate] = useState("100");
  const [savingRate, setSavingRate] = useState(false);
  const [rateMsg, setRateMsg] = useState("");

  // WatchPay Payin Gateway settings
  const [wpEnabled, setWpEnabled] = useState("0");
  const [wpBaseUrl, setWpBaseUrl] = useState("https://api.wataiglobal.com");
  const [wpMchId, setWpMchId] = useState("");
  const [wpPayinKey, setWpPayinKey] = useState("");
  const [wpPayType, setWpPayType] = useState("101");
  const [siteBaseUrl, setSiteBaseUrl] = useState("");
  const [showWpKey, setShowWpKey] = useState(false);
  const [savingWp, setSavingWp] = useState(false);
  const [wpMsg, setWpMsg] = useState("");
  const [savingPopup, setSavingPopup] = useState(false);

  async function loadAll() {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        router.push("/admin/login");
        return;
      }
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
      const settingsRes = await fetch("/api/admin/settings", { cache: "no-store" });
      if (settingsRes.ok) {
        const settingsJson = await settingsRes.json();
        if (settingsJson.success) {
          if (settingsJson.usdtRate) setUsdtRate(String(settingsJson.usdtRate));
          if (settingsJson.watchpay_enabled !== undefined) setWpEnabled(settingsJson.watchpay_enabled);
          if (settingsJson.watchpay_base_url !== undefined) setWpBaseUrl(settingsJson.watchpay_base_url);
          if (settingsJson.watchpay_mch_id !== undefined) setWpMchId(settingsJson.watchpay_mch_id);
          if (settingsJson.watchpay_payin_key !== undefined) setWpPayinKey(settingsJson.watchpay_payin_key);
          if (settingsJson.watchpay_pay_type !== undefined) setWpPayType(settingsJson.watchpay_pay_type);
          if (settingsJson.site_base_url !== undefined) setSiteBaseUrl(settingsJson.site_base_url);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSaveUsdtRate(e: React.FormEvent) {
    e.preventDefault();
    setSavingRate(true);
    setRateMsg("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usdtRate: Number(usdtRate) }),
      });
      const json = await res.json();
      if (json.success) {
        setRateMsg(`Saved: 1 USDT = ₹${json.usdtRate}`);
      } else {
        setRateMsg(json.message || "Failed to update rate");
      }
    } finally {
      setSavingRate(false);
    }
  }

  async function handleSaveWatchPaySettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingWp(true);
    setWpMsg("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          watchpay_enabled: wpEnabled,
          watchpay_base_url: wpBaseUrl,
          watchpay_mch_id: wpMchId,
          watchpay_payin_key: wpPayinKey,
          watchpay_pay_type: wpPayType,
          site_base_url: siteBaseUrl,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setWpMsg("WatchPay gateway settings saved.");
      } else {
        setWpMsg(json.message || "Failed to save WatchPay settings");
      }
    } finally {
      setSavingWp(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleCreatePopup(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSavingPopup(true);
    try {
      const res = await fetch("/api/admin/popups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          badge,
          title,
          message,
          imageUrl: imageUrl.trim() || null,
          buttonText,
          isActive: true,
          sortOrder: (data?.popups.length || 0) + 1,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setTitle("");
        setMessage("");
        setImageUrl("");
        await loadAll();
      }
    } finally {
      setSavingPopup(false);
    }
  }

  async function togglePopupActive(id: number, isActive: boolean) {
    await fetch("/api/admin/popups", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !isActive }),
    });
    await loadAll();
  }

  async function deletePopup(id: number) {
    await fetch(`/api/admin/popups?id=${id}`, { method: "DELETE" });
    await loadAll();
  }

  async function updateUser(id: number, patch: Record<string, unknown>) {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    await loadAll();
  }

  async function updateAccountStatus(id: number, status: string) {
    await fetch("/api/admin/accounts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await loadAll();
  }

  async function updateTicketStatus(id: number, status: string) {
    await fetch("/api/admin/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await loadAll();
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-[#F5F6FA] p-6">
        <div className="max-w-6xl mx-auto space-y-4 animate-pulse">
          <div className="h-14 rounded-2xl bg-slate-200" />
          <div className="grid grid-cols-3 gap-4">
            <div className="h-24 rounded-2xl bg-slate-200" />
            <div className="h-24 rounded-2xl bg-slate-200" />
            <div className="h-24 rounded-2xl bg-slate-200" />
          </div>
          <div className="h-64 rounded-2xl bg-slate-200" />
        </div>
      </div>
    );
  }

  const navItems: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "popups", label: "Login Pop-ups", icon: ImageIcon },
    { id: "users", label: "Users", icon: Users },
    { id: "accounts", label: "Accounts", icon: CreditCard },
    { id: "tickets", label: "Tickets", icon: MessageSquareText },
    { id: "withdrawals", label: "Withdrawals", icon: ArrowDownToLine },
  ];

  return (
    <div className="min-h-screen bg-[#F5F6FA] text-[#303B4D]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#ECEFF4] px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="text-lg font-extrabold tracking-tight text-[#092D70]">WATCH</span>
          <span className="text-lg font-extrabold tracking-tight text-[#12B9D5]">PAY</span>
          <span className="ml-1 px-2 py-0.5 rounded-md bg-[#EAF3FF] text-[#0875D1] text-[11px] font-bold">
            ADMIN
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="h-9 px-3.5 rounded-xl bg-[#FEF2F2] text-[#DC2626] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-red-100 transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout
        </button>
      </header>

      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-5">
        {/* Tab Bar */}
        <div className="flex flex-wrap gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`h-10 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition cursor-pointer ${
                  active
                    ? "wp-fintech-card text-white shadow-xs"
                    : "bg-white border border-[#ECEFF4] text-[#303B4D] hover:bg-[#EAF3FF]/50"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Overview KPIs */}
        {tab === "overview" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4">
                <p className="text-xs font-medium text-[#7B8492]">Total Users</p>
                <p className="text-2xl font-bold text-[#092D70] mt-1 tabular-nums">
                  {data.stats.totalUsers}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4">
                <p className="text-xs font-medium text-[#7B8492]">Active Running Users</p>
                <p className="text-2xl font-bold text-[#16A34A] mt-1 tabular-nums">
                  {data.stats.activeUsers}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4">
                <p className="text-xs font-medium text-[#7B8492]">Pending Activations</p>
                <p className="text-2xl font-bold text-[#F97316] mt-1 tabular-nums">
                  {data.stats.pendingAccounts}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4">
                <p className="text-xs font-medium text-[#7B8492]">Total Balance Pool</p>
                <p className="text-2xl font-bold text-[#092D70] mt-1 tabular-nums">
                  {formatINR(data.stats.totalBalancePool)}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4">
                <p className="text-xs font-medium text-[#7B8492]">Total Withdrawals</p>
                <p className="text-2xl font-bold text-[#0875D1] mt-1 tabular-nums">
                  {formatINR(data.stats.totalWithdrawals)}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4">
                <p className="text-xs font-medium text-[#7B8492]">Open Support Tickets</p>
                <p className="text-2xl font-bold text-[#DC2626] mt-1 tabular-nums">
                  {data.stats.openTickets}
                </p>
              </div>
            </div>

            {/* USDT to INR Exchange Rate Configuration */}
            <form
              onSubmit={handleSaveUsdtRate}
              className="bg-white rounded-2xl border border-[#ECEFF4] p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
            >
              <div>
                <h2 className="text-sm font-bold text-[#092D70]">USDT to INR Conversion Rate</h2>
                <p className="text-xs text-[#7B8492] mt-0.5">
                  All USDT TRC20 &amp; BEP20 orders and 12% commissions are calculated in INR using this rate.
                </p>
              </div>
              <div className="flex items-end gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                    1 USDT = INR (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={usdtRate}
                    onChange={(e) => setUsdtRate(e.target.value)}
                    className="w-32 h-10 px-3 rounded-xl border border-[#ECEFF4] text-sm font-bold text-[#092D70] focus:outline-none focus:border-[#0875D1]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingRate}
                  className="h-10 px-4 rounded-xl bg-[#092D70] text-white text-xs font-bold hover:bg-[#0875D1] transition cursor-pointer disabled:opacity-60"
                >
                  {savingRate ? "Saving..." : "Update Rate"}
                </button>
              </div>
              {rateMsg && (
                <p className="text-xs font-semibold text-[#16A34A]">{rateMsg}</p>
              )}
            </form>

            {/* WatchPay Payin Gateway Settings */}
            <form
              onSubmit={handleSaveWatchPaySettings}
              className="bg-white rounded-2xl border border-[#ECEFF4] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#ECEFF4]">
                <div>
                  <h2 className="text-sm font-bold text-[#092D70]">WatchPay Payin Gateway Settings</h2>
                  <p className="text-xs text-[#7B8492] mt-0.5">
                    Automated MD5 gateway verification for security deposits (manual approve/reject disabled).
                  </p>
                </div>
                <select
                  value={wpEnabled}
                  onChange={(e) => setWpEnabled(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-[#ECEFF4] bg-[#F8FAFC] text-xs font-bold text-[#092D70]"
                >
                  <option value="1">Gateway Enabled (1)</option>
                  <option value="0">Gateway Disabled (0)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                    WatchPay Base URL
                  </label>
                  <input
                    type="text"
                    value={wpBaseUrl}
                    onChange={(e) => setWpBaseUrl(e.target.value)}
                    placeholder="https://api.wataiglobal.com"
                    className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-xs font-mono focus:outline-none focus:border-[#0875D1]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                    Merchant ID (mch_id)
                  </label>
                  <input
                    type="text"
                    value={wpMchId}
                    onChange={(e) => setWpMchId(e.target.value)}
                    placeholder="Enter Merchant ID"
                    className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-xs font-mono focus:outline-none focus:border-[#0875D1]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                    Payin Secret Key
                  </label>
                  <div className="relative">
                    <input
                      type={showWpKey ? "text" : "password"}
                      value={wpPayinKey}
                      onChange={(e) => setWpPayinKey(e.target.value)}
                      placeholder="Enter Payin Key"
                      className="w-full h-10 pl-3 pr-9 rounded-xl border border-[#ECEFF4] text-xs font-mono focus:outline-none focus:border-[#0875D1]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowWpKey((s) => !s)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7B8492] cursor-pointer"
                    >
                      {showWpKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                    Pay Type (Default 101)
                  </label>
                  <input
                    type="text"
                    value={wpPayType}
                    onChange={(e) => setWpPayType(e.target.value)}
                    placeholder="101"
                    className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-xs font-mono focus:outline-none focus:border-[#0875D1]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                    Site Base URL Override (Optional HTTPS origin for notify_url &amp; page_url)
                  </label>
                  <input
                    type="text"
                    value={siteBaseUrl}
                    onChange={(e) => setSiteBaseUrl(e.target.value)}
                    placeholder="https://dairy-milks.us.cc"
                    className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-xs font-mono focus:outline-none focus:border-[#0875D1]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                {wpMsg ? (
                  <p className="text-xs font-semibold text-[#16A34A]">{wpMsg}</p>
                ) : (
                  <span className="text-[11px] text-[#7B8492]">
                    Webhook: <code>/api/watchpay/notify</code> &middot; Return: <code>/pay-return</code>
                  </span>
                )}
                <button
                  type="submit"
                  disabled={savingWp}
                  className="h-10 px-4 rounded-xl bg-[#092D70] text-white text-xs font-bold hover:bg-[#0875D1] transition cursor-pointer disabled:opacity-60"
                >
                  {savingWp ? "Saving..." : "Save Gateway Settings"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Login Pop-ups Manager (with Image Upload/URL) */}
        {tab === "popups" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleCreatePopup}
              className="lg:col-span-5 bg-white rounded-2xl border border-[#ECEFF4] p-5 space-y-3.5"
            >
              <h2 className="text-sm font-bold text-[#092D70]">Add Login Pop-up Slide</h2>
              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1">Badge</label>
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-sm focus:outline-none focus:border-[#0875D1]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Important Update"
                  className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-sm focus:outline-none focus:border-[#0875D1]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1">Message *</label>
                <textarea
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Enter pop-up notice text..."
                  className="w-full p-3 rounded-xl border border-[#ECEFF4] text-sm focus:outline-none focus:border-[#0875D1]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1">
                  Image (Upload or Paste URL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://... or upload image"
                    className="flex-1 h-10 px-3 rounded-xl border border-[#ECEFF4] text-xs focus:outline-none focus:border-[#0875D1]"
                  />
                  <label className="h-10 px-3 rounded-xl bg-[#EAF3FF] text-[#0875D1] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="mt-2 w-full max-h-32 object-cover rounded-xl border border-[#ECEFF4]"
                  />
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#303B4D] mb-1">
                  Button Label
                </label>
                <input
                  type="text"
                  value={buttonText}
                  onChange={(e) => setButtonText(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-sm focus:outline-none focus:border-[#0875D1]"
                />
              </div>
              <button
                type="submit"
                disabled={savingPopup}
                className="w-full h-11 rounded-xl wp-fintech-card text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                {savingPopup ? "Saving..." : "Create Pop-up"}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {data.popups.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl border border-[#ECEFF4] p-4 flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {p.imageUrl && (
                      <img
                        src={p.imageUrl}
                        alt={p.title}
                        className="w-16 h-16 rounded-xl object-cover border border-[#ECEFF4] shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#EAF3FF] text-[#0875D1] text-[10px] font-bold">
                          {p.badge}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            p.isActive
                              ? "bg-[#EAF9F0] text-[#16A34A]"
                              : "bg-slate-100 text-[#7B8492]"
                          }`}
                        >
                          {p.isActive ? "ACTIVE" : "HIDDEN"}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#303B4D] mt-1">{p.title}</h3>
                      <p className="text-xs text-[#7B8492] mt-0.5 line-clamp-2">{p.message}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePopupActive(p.id, p.isActive)}
                      title={p.isActive ? "Hide pop-up" : "Show pop-up"}
                      className="w-9 h-9 rounded-xl bg-[#F5F6FA] text-[#303B4D] hover:bg-[#EAF3FF] flex items-center justify-center cursor-pointer"
                    >
                      {p.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePopup(p.id)}
                      title="Delete pop-up"
                      className="w-9 h-9 rounded-xl bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Users Management */}
        {tab === "users" && (
          <div className="bg-white rounded-2xl border border-[#ECEFF4] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6FA] border-b border-[#ECEFF4] text-[#7B8492] uppercase">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">UID</th>
                    <th className="py-3 px-4">Balance</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">VIP</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFF4]">
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#303B4D]">{u.name}</p>
                        <p className="text-[#7B8492]">{u.mobile}</p>
                      </td>
                      <td className="py-3 px-4 font-mono">{u.uid}</td>
                      <td className="py-3 px-4 font-bold text-[#092D70] tabular-nums">
                        {formatINR(u.availableBalance)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            u.accountStatus === "ACTIVE"
                              ? "bg-[#EAF9F0] text-[#16A34A]"
                              : "bg-slate-100 text-[#7B8492]"
                          }`}
                        >
                          {u.accountStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {u.isPremium ? (
                          <span className="px-2 py-0.5 rounded-md bg-[#FFF2E7] text-[#F97316] font-bold">
                            VIP 1
                          </span>
                        ) : (
                          "Standard"
                        )}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateUser(u.id, {
                              accountStatus: u.accountStatus === "ACTIVE" ? "STOPPED" : "ACTIVE",
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#EAF3FF] text-[#0875D1] font-semibold cursor-pointer"
                        >
                          Toggle Run
                        </button>
                        <button
                          type="button"
                          onClick={() => updateUser(u.id, { isPremium: !u.isPremium })}
                          className="px-2.5 py-1 rounded-lg bg-[#FFF2E7] text-[#F97316] font-semibold cursor-pointer"
                        >
                          Toggle VIP
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Linked Accounts Management */}
        {tab === "accounts" && (
          <div className="bg-white rounded-2xl border border-[#ECEFF4] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F6FA] border-b border-[#ECEFF4] text-[#7B8492] uppercase">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Details</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFF4]">
                  {data.accounts.map((acc) => (
                    <tr key={acc.id}>
                      <td className="py-3 px-4 font-semibold">{acc.user.name}</td>
                      <td className="py-3 px-4">{acc.type}</td>
                      <td className="py-3 px-4">
                        {acc.upiId || `${acc.bankName || ""} • ${acc.accountNumber || ""}`}
                      </td>
                      <td className="py-3 px-4 font-semibold">{acc.status}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            updateAccountStatus(
                              acc.id,
                              acc.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"
                            )
                          }
                          className="px-3 py-1 rounded-lg bg-[#EAF9F0] text-[#16A34A] font-semibold cursor-pointer"
                        >
                          {acc.status === "ACTIVE" ? "Deactivate" : "Approve / Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Support Tickets */}
        {tab === "tickets" && (
          <div className="space-y-3">
            {data.tickets.map((t) => (
              <div
                key={t.id}
                className="bg-white rounded-2xl border border-[#ECEFF4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#EAF3FF] text-[#0875D1] text-[10px] font-bold">
                      {t.category}
                    </span>
                    <span className="text-[11px] text-[#7B8492]">
                      {t.user.name} ({t.user.uid})
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#303B4D] mt-1">{t.subject}</p>
                  <p className="text-xs text-[#7B8492] mt-0.5">{t.description}</p>
                </div>
                <div className="w-40 shrink-0">
                  <CustomSelect
                    value={t.status}
                    onChange={(val) => updateTicketStatus(t.id, val)}
                    options={[
                      { value: "OPEN", label: "OPEN" },
                      { value: "IN_PROGRESS", label: "IN_PROGRESS" },
                      { value: "RESOLVED", label: "RESOLVED" },
                      { value: "CLOSED", label: "CLOSED" },
                    ]}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Withdrawals */}
        {tab === "withdrawals" && (
          <div className="bg-white rounded-2xl border border-[#ECEFF4] divide-y divide-[#ECEFF4]">
            {data.withdrawals.map((w) => (
              <div key={w.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-[#303B4D]">
                    {w.user.name} ({w.user.uid})
                  </p>
                  <p className="text-[#7B8492] mt-0.5">
                    {w.methodLabel} &middot; {formatShortDate(w.createdAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#092D70] tabular-nums">{formatINR(w.amount)}</p>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#16A34A]">
                    <CheckCircle2 className="w-3 h-3" />
                    {w.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
