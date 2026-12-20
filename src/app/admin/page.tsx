"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  Settings,
  ReceiptText,
  ShieldCheck,
  Search,
  Pencil,
  RefreshCw,
  Menu,
  X,
  Download,
  Zap,
  Clock,
  Percent,
  Gift,
  Link2,
  Coins,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { formatINR, formatShortDate } from "@/lib/format";
import { CustomSelect } from "@/components/CustomSelect";

type Tab =
  | "overview"
  | "users"
  | "accounts"
  | "deposits"
  | "transactions"
  | "withdrawals"
  | "api"
  | "rates"
  | "amounts"
  | "bonuses"
  | "links"
  | "tickets"
  | "popups";

interface AdminUser {
  id: number;
  uid: string;
  name: string;
  mobile: string;
  plainPassword?: string | null;
  isPremium: boolean;
  accountStatus: "ACTIVE" | "STOPPED";
  isActivated: boolean;
  availableBalance: number;
  todayCommission: number;
  todayVolume: number;
  totalCommission: number;
  totalWithdraw: number;
  bonusDiscount: number;
  createdAt: string;
}

interface AdminAccount {
  id: number;
  type: string;
  status: string;
  holderName: string | null;
  bankName: string | null;
  accountNumber: string | null;
  ifscCode: string | null;
  branchName: string | null;
  registeredMobile: string;
  upiApp: string | null;
  upiId: string | null;
  walletApp: string | null;
  walletAddress: string | null;
  walletQrUrl: string | null;
  network: string | null;
  securityDepositAmount: number;
  createdAt: string;
  user: { uid: string; name: string; mobile: string };
}

interface AdminDeposit {
  id: number;
  amount: number;
  gateway: string;
  mchOrderNo: string;
  gatewayOrderNo: string | null;
  utrRef: string | null;
  status: string;
  adminNote: string | null;
  createdAt: string;
  processedAt: string | null;
  user: { uid: string; name: string; mobile: string };
  linkedAccount: {
    type: string;
    bankName: string | null;
    upiApp: string | null;
    walletApp: string | null;
  } | null;
}

interface AdminTransaction {
  id: number;
  type: string;
  title: string;
  amount: number;
  direction: string;
  status: string;
  referenceId: string;
  createdAt: string;
  user: { uid: string; name: string; mobile: string };
}

interface AdminData {
  stats: {
    totalUsers: number;
    activeUsers: number;
    totalAccounts: number;
    activeAccounts: number;
    pendingAccounts: number;
    totalBalancePool: number;
    totalCommissionPaid: number;
    totalWithdrawals: number;
    totalDepositsApproved: number;
    pendingDepositsCount: number;
    openTickets: number;
  };
  chartSeries: { day: string; credit: number; deposit: number; withdrawal: number }[];
  users: AdminUser[];
  accounts: AdminAccount[];
  deposits: AdminDeposit[];
  transactions: AdminTransaction[];
  withdrawals: {
    id: number;
    amount: number;
    methodLabel: string;
    status: string;
    rejectReason?: string | null;
    createdAt: string;
    user: { uid: string; name: string; mobile: string };
    withdrawalAccount?: {
      type: string;
      holderName: string | null;
      bankName: string | null;
      accountNumber: string | null;
      ifscCode: string | null;
      upiApp: string | null;
      upiId: string | null;
    } | null;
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

const NAV_GROUPS: {
  label: string;
  items: { id: Tab; title: string; icon: React.ComponentType<{ className?: string }> }[];
}[] = [
  {
    label: "Operations",
    items: [
      { id: "overview", title: "Overview & Reports", icon: LayoutDashboard },
      { id: "users", title: "Users Management", icon: Users },
      { id: "accounts", title: "Bank & Crypto Cards", icon: CreditCard },
    ],
  },
  {
    label: "Financials",
    items: [
      { id: "deposits", title: "Deposits & Gateway", icon: ShieldCheck },
      { id: "transactions", title: "Transactions Ledger", icon: ReceiptText },
      { id: "withdrawals", title: "Withdrawals", icon: ArrowDownToLine },
    ],
  },
  {
    label: "System & Config",
    items: [
      { id: "api", title: "API & Gateway", icon: Settings },
      { id: "rates", title: "Commission Rates", icon: Percent },
      { id: "amounts", title: "Amount Setup", icon: Coins },
      { id: "bonuses", title: "Bonus Codes", icon: Gift },
      { id: "links", title: "Support Links", icon: Link2 },
      { id: "tickets", title: "Support Tickets", icon: MessageSquareText },
      { id: "popups", title: "Login Pop-ups", icon: ImageIcon },
    ],
  },
];

const PAGE_SIZE = 20;

function PaginationBar({
  total,
  page,
  onPageChange,
}: {
  total: number;
  page: number;
  onPageChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = total === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(total, safePage * PAGE_SIZE);

  return (
    <div className="px-4 py-3 border-t border-[#ECEFF4] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2 text-xs">
      <span className="text-[#7B8492] font-medium">
        Showing <strong className="text-[#071940]">{startIdx}</strong>–
        <strong className="text-[#071940]">{endIdx}</strong> of{" "}
        <strong className="text-[#071940]">{total}</strong> records (20/page)
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white text-[#303B4D] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev
        </button>
        <span className="px-2.5 text-[#071940] font-bold tabular-nums">
          Page {safePage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white text-[#303B4D] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [userSearch, setUserSearch] = useState("");
  const [userFilter, setUserFilter] = useState<"ALL" | "ACTIVE" | "STOPPED">("ALL");
  const [accountSearch, setAccountSearch] = useState("");
  const [accountTypeFilter, setAccountTypeFilter] = useState("ALL");
  const [depositSearch, setDepositSearch] = useState("");
  const [depositStatusFilter, setDepositStatusFilter] = useState("ALL");
  const [txSearch, setTxSearch] = useState("");
  const [txTypeFilter, setTxTypeFilter] = useState("ALL");
  const [withdrawalSearch, setWithdrawalSearch] = useState("");
  const [withdrawalStatusFilter, setWithdrawalStatusFilter] = useState("ALL");
  const [bonusSearch, setBonusSearch] = useState("");
  const [bonusStatusFilter, setBonusStatusFilter] = useState<"ALL" | "ACTIVE" | "DISABLED">("ALL");
  const [ticketSearch, setTicketSearch] = useState("");
  const [ticketStatusFilter, setTicketStatusFilter] = useState("ALL");

  // Pagination (20 items per page)
  const [usersPage, setUsersPage] = useState(1);
  const [accountsPage, setAccountsPage] = useState(1);
  const [depositsPage, setDepositsPage] = useState(1);
  const [txPage, setTxPage] = useState(1);
  const [withdrawalsPage, setWithdrawalsPage] = useState(1);
  const [bonusesPage, setBonusesPage] = useState(1);
  const [ticketsPage, setTicketsPage] = useState(1);

  // Edit User Modal
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editName, setEditName] = useState("");
  const [editMobile, setEditMobile] = useState("");
  const [editBalance, setEditBalance] = useState("0");
  const [editTodayComm, setEditTodayComm] = useState("0");
  const [editTotalComm, setEditTotalComm] = useState("0");
  const [editBonusDiscount, setEditBonusDiscount] = useState("0");
  const [editAccountStatus, setEditAccountStatus] = useState<"ACTIVE" | "STOPPED">("STOPPED");
  const [editIsActivated, setEditIsActivated] = useState(false);
  const [editIsPremium, setEditIsPremium] = useState(true);
  const [editNewPassword, setEditNewPassword] = useState("");
  const [savingUser, setSavingUser] = useState(false);

  // Add New User Modal
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [newUid, setNewUid] = useState("");
  const [newName, setNewName] = useState("");
  const [newMobile, setNewMobile] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newBalance, setNewBalance] = useState("0");
  const [newActivated, setNewActivated] = useState(false);
  const [addUserErr, setAddUserErr] = useState("");
  const [addingUser, setAddingUser] = useState(false);

  // Inspect Account Modal
  const [inspectAccount, setInspectAccount] = useState<AdminAccount | null>(null);

  // Popup form
  const [badge, setBadge] = useState("SECURITY NOTICE");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [buttonText, setButtonText] = useState("Confirm & Next");
  const [savingPopup, setSavingPopup] = useState(false);

  // Settings & Gateway
  const [usdtRate, setUsdtRate] = useState("100");
  const [savingRate, setSavingRate] = useState(false);
  const [rateMsg, setRateMsg] = useState("");

  const [wpEnabled, setWpEnabled] = useState("0");
  const [wpBaseUrl, setWpBaseUrl] = useState("https://watchpay.cc");
  const [wpApiKey, setWpApiKey] = useState("");
  const [wpApiSecret, setWpApiSecret] = useState("");
  const [siteBaseUrl, setSiteBaseUrl] = useState("https://1xpay.cc");
  const [showWpKey, setShowWpKey] = useState(false);
  const [savingWp, setSavingWp] = useState(false);
  const [wpMsg, setWpMsg] = useState("");
  const [testingWp, setTestingWp] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [expiringOrders, setExpiringOrders] = useState(false);
  const [expireMsg, setExpireMsg] = useState("");
  const [commRates, setCommRates] = useState<Record<string, string>>({
    SAVING: "12",
    CURRENT: "13",
    CORPORATE: "15",
    UPI: "12",
    USDT_TRC20: "14",
    USDT_BEP20: "14",
  });
  const [savingCommRates, setSavingCommRates] = useState(false);
  const [commRatesMsg, setCommRatesMsg] = useState("");
  const [depositAmounts, setDepositAmounts] = useState<Record<string, string>>({
    SAVING: "2000",
    CURRENT: "2000",
    CORPORATE: "2000",
    UPI: "2000",
    USDT_TRC20: "2000",
    USDT_BEP20: "2000",
  });
  const [runningFees, setRunningFees] = useState<Record<string, string>>({
    SAVING: "500",
    CURRENT: "500",
    CORPORATE: "1000",
    UPI: "500",
    USDT_TRC20: "500",
    USDT_BEP20: "500",
  });
  const [savingAmounts, setSavingAmounts] = useState(false);
  const [amountsMsg, setAmountsMsg] = useState("");
  const [supportLinks, setSupportLinks] = useState<Record<string, string>>({
    telegram_support_url: "https://t.me/1XPaypannel",
    online_support_url: "/user/online-support",
    official_channel_url: "https://t.me/+9pQXe_qqZL84YWU9",
    work_panel_channel_url: "https://t.me/1XPaypannel",
    work_proof_channel_url: "https://t.me/+3J8Lp3VOzVA4ZGE1",
  });
  const [savingLinks, setSavingLinks] = useState(false);
  const [linksMsg, setLinksMsg] = useState("");
  const [bonusCodes, setBonusCodes] = useState<
    {
      id: number;
      code: string;
      discountAmount: number;
      maxUses: number;
      usedCount: number;
      isActive: boolean;
      expiresAt: string | null;
      createdAt: string;
    }[]
  >([]);
  const [newBonusCode, setNewBonusCode] = useState("");
  const [newBonusDiscount, setNewBonusDiscount] = useState("500");
  const [newBonusMaxUses, setNewBonusMaxUses] = useState("100");
  const [creatingBonus, setCreatingBonus] = useState(false);
  const [bonusMsg, setBonusMsg] = useState("");
  const [rejectWithdrawTarget, setRejectWithdrawTarget] = useState<number | null>(null);
  const [rejectWithdrawReason, setRejectWithdrawReason] = useState("");

  async function loadAll(showSpinner = false) {
    if (showSpinner) setRefreshing(true);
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
          if (settingsJson.rates) {
            setCommRates({
              SAVING: String(settingsJson.rates.SAVING ?? 12),
              CURRENT: String(settingsJson.rates.CURRENT ?? 13),
              CORPORATE: String(settingsJson.rates.CORPORATE ?? 15),
              UPI: String(settingsJson.rates.UPI ?? 12),
              USDT_TRC20: String(settingsJson.rates.USDT_TRC20 ?? 14),
              USDT_BEP20: String(settingsJson.rates.USDT_BEP20 ?? 14),
            });
          }
          if (settingsJson.deposits) {
            setDepositAmounts({
              SAVING: String(settingsJson.deposits.SAVING ?? 2000),
              CURRENT: String(settingsJson.deposits.CURRENT ?? 2000),
              CORPORATE: String(settingsJson.deposits.CORPORATE ?? 2000),
              UPI: String(settingsJson.deposits.UPI ?? 2000),
              USDT_TRC20: String(settingsJson.deposits.USDT_TRC20 ?? 2000),
              USDT_BEP20: String(settingsJson.deposits.USDT_BEP20 ?? 2000),
            });
          }
          if (settingsJson.runningFees) {
            setRunningFees({
              SAVING: String(settingsJson.runningFees.SAVING ?? 500),
              CURRENT: String(settingsJson.runningFees.CURRENT ?? 500),
              CORPORATE: String(settingsJson.runningFees.CORPORATE ?? 1000),
              UPI: String(settingsJson.runningFees.UPI ?? 500),
              USDT_TRC20: String(settingsJson.runningFees.USDT_TRC20 ?? 500),
              USDT_BEP20: String(settingsJson.runningFees.USDT_BEP20 ?? 500),
            });
          }
          if (settingsJson.supportLinks) {
            setSupportLinks({
              telegram_support_url: settingsJson.supportLinks.telegram_support_url || "",
              online_support_url: settingsJson.supportLinks.online_support_url || "",
              official_channel_url: settingsJson.supportLinks.official_channel_url || "",
              work_panel_channel_url: settingsJson.supportLinks.work_panel_channel_url || "",
              work_proof_channel_url: settingsJson.supportLinks.work_proof_channel_url || "",
            });
          }
          if (settingsJson.watchpay_enabled !== undefined) setWpEnabled(settingsJson.watchpay_enabled);
          if (settingsJson.watchpay_base_url !== undefined) setWpBaseUrl(settingsJson.watchpay_base_url);
          if (settingsJson.watchpay_api_key !== undefined) setWpApiKey(settingsJson.watchpay_api_key);
          if (settingsJson.watchpay_api_secret !== undefined) setWpApiSecret(settingsJson.watchpay_api_secret);
          if (settingsJson.site_base_url !== undefined) setSiteBaseUrl(settingsJson.site_base_url);
        }
      }
      const bonusRes = await fetch("/api/admin/bonus-codes", { cache: "no-store" });
      if (bonusRes.ok) {
        const bonusJson = await bonusRes.json();
        if (bonusJson.success && Array.isArray(bonusJson.codes)) {
          setBonusCodes(bonusJson.codes);
        }
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openEditUser(u: AdminUser) {
    setEditingUser(u);
    setEditName(u.name);
    setEditMobile(u.mobile);
    setEditBalance(String(u.availableBalance));
    setEditTodayComm(String(u.todayCommission));
    setEditTotalComm(String(u.totalCommission));
    setEditBonusDiscount(String(u.bonusDiscount));
    setEditAccountStatus(u.accountStatus);
    setEditIsActivated(u.isActivated);
    setEditIsPremium(u.isPremium);
    setEditNewPassword("");
  }

  async function handleSaveUser(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setSavingUser(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingUser.id,
          name: editName.trim(),
          mobile: editMobile.trim(),
          availableBalance: Number(editBalance) || 0,
          todayCommission: Number(editTodayComm) || 0,
          totalCommission: Number(editTotalComm) || 0,
          bonusDiscount: Number(editBonusDiscount) || 0,
          accountStatus: editAccountStatus,
          isActivated: editIsActivated,
          isPremium: editIsPremium,
          newPassword: editNewPassword.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setEditingUser(null);
        await loadAll();
      }
    } finally {
      setSavingUser(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setAddUserErr("");
    setAddingUser(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: newUid.trim() || undefined,
          name: newName.trim(),
          mobile: newMobile.trim(),
          password: newPassword,
          availableBalance: Number(newBalance) || 0,
          isActivated: newActivated,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setAddUserErr(json.message || "Failed to add user");
        return;
      }
      setAddUserOpen(false);
      setNewUid("");
      setNewName("");
      setNewMobile("");
      setNewPassword("");
      setNewBalance("0");
      setNewActivated(false);
      await loadAll();
    } finally {
      setAddingUser(false);
    }
  }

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
      setRateMsg(json.success ? `Saved: 1 USDT = ₹${json.usdtRate}` : json.message || "Failed");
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
          watchpay_api_key: wpApiKey,
          watchpay_api_secret: wpApiSecret,
          site_base_url: siteBaseUrl,
        }),
      });
      const json = await res.json();
      setWpMsg(json.success ? "WatchPay gateway settings saved." : json.message || "Failed to save");
    } finally {
      setSavingWp(false);
    }
  }

  async function handleTestWatchPay() {
    setTestingWp(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          watchpay_base_url: wpBaseUrl,
          watchpay_api_key: wpApiKey,
          watchpay_api_secret: wpApiSecret,
        }),
      });
      const json = await res.json();
      setTestResult(JSON.stringify(json, null, 2));
    } finally {
      setTestingWp(false);
    }
  }

  async function handleRunExpiry() {
    setExpiringOrders(true);
    setExpireMsg("");
    try {
      const res = await fetch("/api/watchpay/expire", { method: "POST" });
      const json = await res.json();
      if (json.success) {
        setExpireMsg(`Checked ${json.checked} stale orders: ${json.approved} approved, ${json.expired} expired.`);
        await loadAll();
      }
    } finally {
      setExpiringOrders(false);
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

  async function togglePopup(id: number, isActive: boolean) {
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

  async function toggleUserStatus(id: number, current: "ACTIVE" | "STOPPED") {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, accountStatus: current === "ACTIVE" ? "STOPPED" : "ACTIVE" }),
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

  async function updateWithdrawalStatus(id: number, status: string, rejectReason?: string) {
    await fetch("/api/withdrawals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, rejectReason }),
    });
    await loadAll();
  }

  async function handleDepositAction(id: number, action: "approve" | "reject") {
    await fetch("/api/admin/deposits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    await loadAll();
  }

  async function handleSaveCommissionRates(e: React.FormEvent) {
    e.preventDefault();
    setSavingCommRates(true);
    setCommRatesMsg("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rates: commRates }),
      });
      const json = await res.json();
      setCommRatesMsg(json.success ? "Commission percentages updated." : json.message || "Failed");
    } finally {
      setSavingCommRates(false);
    }
  }

  async function handleSaveAmountSetup(e: React.FormEvent) {
    e.preventDefault();
    setSavingAmounts(true);
    setAmountsMsg("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deposits: depositAmounts, runningFees }),
      });
      const json = await res.json();
      setAmountsMsg(json.success ? "Security deposit & running fees saved." : json.message || "Failed");
    } finally {
      setSavingAmounts(false);
    }
  }

  async function handleSaveSupportLinks(e: React.FormEvent) {
    e.preventDefault();
    setSavingLinks(true);
    setLinksMsg("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supportLinks }),
      });
      const json = await res.json();
      setLinksMsg(json.success ? "Support & Telegram links saved." : json.message || "Failed");
    } finally {
      setSavingLinks(false);
    }
  }

  async function handleCreateBonusCode(e: React.FormEvent) {
    e.preventDefault();
    setCreatingBonus(true);
    setBonusMsg("");
    try {
      const res = await fetch("/api/admin/bonus-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newBonusCode.trim() || undefined,
          discountAmount: Number(newBonusDiscount),
          maxUses: Number(newBonusMaxUses) || 1,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBonusMsg(json.message || "Failed to create code");
        return;
      }
      setBonusCodes((prev) => [json.bonusCode, ...prev]);
      setNewBonusCode("");
      setBonusMsg(`Created bonus code ${json.bonusCode.code}`);
    } finally {
      setCreatingBonus(false);
    }
  }

  async function handleToggleBonusCode(id: number, isActive: boolean) {
    const res = await fetch("/api/admin/bonus-codes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !isActive }),
    });
    const json = await res.json();
    if (json.success) {
      setBonusCodes((prev) =>
        prev.map((b) => (b.id === id ? { ...b, isActive: json.bonusCode.isActive } : b))
      );
    }
  }

  async function handleDeleteBonusCode(id: number) {
    const res = await fetch(`/api/admin/bonus-codes?id=${id}`, { method: "DELETE" });
    const json = await res.json();
    if (json.success) {
      setBonusCodes((prev) => prev.filter((b) => b.id !== id));
    }
  }

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = userSearch.trim().toLowerCase();
    return data.users.filter((u) => {
      if (userFilter !== "ALL" && u.accountStatus !== userFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.mobile.includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });
  }, [data, userSearch, userFilter]);

  const filteredAccounts = useMemo(() => {
    if (!data) return [];
    const q = accountSearch.trim().toLowerCase();
    return data.accounts.filter((a) => {
      if (accountTypeFilter !== "ALL" && a.type !== accountTypeFilter) return false;
      if (!q) return true;
      return (
        a.user.name.toLowerCase().includes(q) ||
        a.user.mobile.includes(q) ||
        (a.bankName || "").toLowerCase().includes(q) ||
        (a.accountNumber || "").toLowerCase().includes(q) ||
        (a.upiId || "").toLowerCase().includes(q) ||
        (a.walletApp || "").toLowerCase().includes(q) ||
        (a.walletAddress || "").toLowerCase().includes(q)
      );
    });
  }, [data, accountSearch, accountTypeFilter]);

  const filteredTransactions = useMemo(() => {
    if (!data) return [];
    const q = txSearch.trim().toLowerCase();
    return data.transactions.filter((t) => {
      if (txTypeFilter !== "ALL" && t.type !== txTypeFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.referenceId.toLowerCase().includes(q) ||
        t.user.name.toLowerCase().includes(q) ||
        t.user.mobile.includes(q)
      );
    });
  }, [data, txSearch, txTypeFilter]);

  const filteredDeposits = useMemo(() => {
    if (!data) return [];
    const q = depositSearch.trim().toLowerCase();
    return data.deposits.filter((d) => {
      if (depositStatusFilter !== "ALL" && d.status.toLowerCase() !== depositStatusFilter.toLowerCase()) return false;
      if (!q) return true;
      return (
        d.mchOrderNo.toLowerCase().includes(q) ||
        (d.utrRef || "").toLowerCase().includes(q) ||
        (d.gatewayOrderNo || "").toLowerCase().includes(q) ||
        d.user.name.toLowerCase().includes(q) ||
        d.user.mobile.includes(q) ||
        d.user.uid.toLowerCase().includes(q)
      );
    });
  }, [data, depositSearch, depositStatusFilter]);

  const filteredWithdrawals = useMemo(() => {
    if (!data) return [];
    const q = withdrawalSearch.trim().toLowerCase();
    return data.withdrawals.filter((w) => {
      if (withdrawalStatusFilter !== "ALL" && w.status !== withdrawalStatusFilter) return false;
      if (!q) return true;
      return (
        w.methodLabel.toLowerCase().includes(q) ||
        w.user.name.toLowerCase().includes(q) ||
        w.user.mobile.includes(q) ||
        w.user.uid.toLowerCase().includes(q)
      );
    });
  }, [data, withdrawalSearch, withdrawalStatusFilter]);

  const filteredBonusCodes = useMemo(() => {
    const q = bonusSearch.trim().toLowerCase();
    return bonusCodes.filter((b) => {
      if (bonusStatusFilter === "ACTIVE" && !b.isActive) return false;
      if (bonusStatusFilter === "DISABLED" && b.isActive) return false;
      if (!q) return true;
      return b.code.toLowerCase().includes(q);
    });
  }, [bonusCodes, bonusSearch, bonusStatusFilter]);

  const filteredTickets = useMemo(() => {
    if (!data) return [];
    const q = ticketSearch.trim().toLowerCase();
    return data.tickets.filter((t) => {
      if (ticketStatusFilter !== "ALL" && t.status !== ticketStatusFilter) return false;
      if (!q) return true;
      return (
        t.subject.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.user.name.toLowerCase().includes(q) ||
        t.user.mobile.includes(q)
      );
    });
  }, [data, ticketSearch, ticketStatusFilter]);

  useEffect(() => { setUsersPage(1); }, [userSearch, userFilter]);
  useEffect(() => { setAccountsPage(1); }, [accountSearch, accountTypeFilter]);
  useEffect(() => { setDepositsPage(1); }, [depositSearch, depositStatusFilter]);
  useEffect(() => { setTxPage(1); }, [txSearch, txTypeFilter]);
  useEffect(() => { setWithdrawalsPage(1); }, [withdrawalSearch, withdrawalStatusFilter]);
  useEffect(() => { setBonusesPage(1); }, [bonusSearch, bonusStatusFilter]);
  useEffect(() => { setTicketsPage(1); }, [ticketSearch, ticketStatusFilter]);

  const paginatedUsers = useMemo(
    () => filteredUsers.slice((usersPage - 1) * PAGE_SIZE, usersPage * PAGE_SIZE),
    [filteredUsers, usersPage]
  );
  const paginatedAccounts = useMemo(
    () => filteredAccounts.slice((accountsPage - 1) * PAGE_SIZE, accountsPage * PAGE_SIZE),
    [filteredAccounts, accountsPage]
  );
  const paginatedDeposits = useMemo(
    () => filteredDeposits.slice((depositsPage - 1) * PAGE_SIZE, depositsPage * PAGE_SIZE),
    [filteredDeposits, depositsPage]
  );
  const paginatedTransactions = useMemo(
    () => filteredTransactions.slice((txPage - 1) * PAGE_SIZE, txPage * PAGE_SIZE),
    [filteredTransactions, txPage]
  );
  const paginatedWithdrawals = useMemo(
    () => filteredWithdrawals.slice((withdrawalsPage - 1) * PAGE_SIZE, withdrawalsPage * PAGE_SIZE),
    [filteredWithdrawals, withdrawalsPage]
  );
  const paginatedBonusCodes = useMemo(
    () => filteredBonusCodes.slice((bonusesPage - 1) * PAGE_SIZE, bonusesPage * PAGE_SIZE),
    [filteredBonusCodes, bonusesPage]
  );
  const paginatedTickets = useMemo(
    () => filteredTickets.slice((ticketsPage - 1) * PAGE_SIZE, ticketsPage * PAGE_SIZE),
    [filteredTickets, ticketsPage]
  );

  function exportTransactionsCsv() {
    const rows = [
      ["Reference", "User", "Mobile", "Type", "Title", "Direction", "Amount", "Status", "Date"],
      ...filteredTransactions.map((t) => [
        t.referenceId,
        t.user.name,
        t.user.mobile,
        t.type,
        t.title,
        t.direction,
        String(t.amount),
        t.status,
        t.createdAt,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `1xpay-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeTitle =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === tab)?.title || "Admin Console";

  return (
    <div className="h-screen overflow-hidden bg-[#F4F6FA] text-[#303B4D] flex">
      {/* Desktop Left Sidebar (Strictly Fixed) */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-[#071940] text-white shrink-0 fixed inset-y-0 left-0 h-screen z-30 border-r border-[#0F2A5C]">
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <img
            src="/assets/img/1xpay-logo.png?v=2"
            alt="1XPay"
            className="h-7 w-auto object-contain shrink-0"
          />
          <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-bold tracking-wider uppercase text-blue-200">
            Admin
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-blue-200/50 mb-1.5">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`w-full px-3 py-2.5 rounded-xl text-[13px] font-semibold flex items-center gap-2.5 transition cursor-pointer ${
                        active
                          ? "bg-[#0875D1] text-white shadow-sm"
                          : "text-blue-100/75 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full h-10 px-3 rounded-xl bg-white/10 hover:bg-red-500/20 text-blue-100 hover:text-red-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 w-64 bg-[#071940] text-white flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <img
                src="/assets/img/1xpay-logo.png?v=2"
                alt="1XPay"
                className="h-7 w-auto object-contain shrink-0"
              />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-lg bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-blue-200/50 mb-1.5">
                    {group.label}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = tab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setTab(item.id);
                            setMobileNavOpen(false);
                          }}
                          className={`w-full px-3 py-2.5 rounded-xl text-[13px] font-semibold flex items-center gap-2.5 ${
                            active ? "bg-[#0875D1] text-white" : "text-blue-100/80"
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area (Independent Scroll Container) */}
      <div className="flex-1 lg:pl-64 h-screen flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-[#ECEFF4] px-4 lg:px-6 flex items-center justify-between shrink-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#ECEFF4] text-[#071940]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-base font-bold text-[#071940]">{activeTitle}</h1>
              <p className="text-[11px] text-[#7B8492] hidden sm:block">
                1XPay Financial Operations &amp; Gateway Control
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTab("api")}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer ${
                wpEnabled === "1"
                  ? "bg-[#EAF9F0] text-[#15803D]"
                  : "bg-[#FFF7E6] text-[#B45309]"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  wpEnabled === "1" ? "bg-[#16A34A]" : "bg-[#D97706]"
                }`}
              />
              Gateway: {wpEnabled === "1" ? "Live" : "Disabled"}
            </button>
            <button
              type="button"
              onClick={() => loadAll(true)}
              className="h-9 px-3 rounded-xl border border-[#ECEFF4] bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-[#303B4D] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-7xl w-full mx-auto space-y-6">
          {loading || !data ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div key={n} className="h-24 rounded-2xl bg-slate-200" />
              ))}
            </div>
          ) : (
            <>
              {/* OVERVIEW & REPORTS */}
              {tab === "overview" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4 shadow-xs">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B8492]">
                        Total Users
                      </p>
                      <p className="text-2xl font-bold text-[#071940] mt-1 tabular-nums">
                        {data.stats.totalUsers}
                      </p>
                      <p className="text-[11px] text-[#16A34A] font-semibold mt-1">
                        {data.stats.activeUsers} running live
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4 shadow-xs">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B8492]">
                        Linked Cards
                      </p>
                      <p className="text-2xl font-bold text-[#0875D1] mt-1 tabular-nums">
                        {data.stats.totalAccounts}
                      </p>
                      <p className="text-[11px] text-[#7B8492] mt-1">
                        {data.stats.activeAccounts} active &middot; {data.stats.pendingAccounts} pending
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4 shadow-xs">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B8492]">
                        User Balance Pool
                      </p>
                      <p className="text-2xl font-bold text-[#071940] mt-1 tabular-nums">
                        {formatINR(data.stats.totalBalancePool)}
                      </p>
                      <p className="text-[11px] text-[#7B8492] mt-1">
                        Commissions: {formatINR(data.stats.totalCommissionPaid)}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4 shadow-xs">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B8492]">
                        Deposits / Withdrawals
                      </p>
                      <p className="text-2xl font-bold text-[#16A34A] mt-1 tabular-nums">
                        {formatINR(data.stats.totalDepositsApproved)}
                      </p>
                      <p className="text-[11px] text-[#0875D1] font-semibold mt-1">
                        Withdrawals: {formatINR(data.stats.totalWithdrawals)}
                      </p>
                    </div>
                  </div>

                  {/* 7-Day Financial Report Chart */}
                  <div className="bg-white rounded-2xl border border-[#ECEFF4] p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-sm font-bold text-[#071940]">
                          7-Day Platform Financial Report
                        </h2>
                        <p className="text-xs text-[#7B8492]">
                          Daily commission credits, security deposits &amp; withdrawals (INR)
                        </p>
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#EAF3FF] text-[#0875D1]">
                        1 USDT = ₹{usdtRate}
                      </span>
                    </div>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data.chartSeries}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#ECEFF4" />
                          <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#7B8492" }} />
                          <YAxis tick={{ fontSize: 11, fill: "#7B8492" }} />
                          <Tooltip />
                          <Area
                            type="monotone"
                            dataKey="credit"
                            name="Commissions"
                            stroke="#0875D1"
                            fill="#EAF3FF"
                            strokeWidth={2}
                          />
                          <Area
                            type="monotone"
                            dataKey="deposit"
                            name="Deposits"
                            stroke="#16A34A"
                            fill="#EAF9F0"
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Quick Recent Activity Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="bg-white rounded-2xl border border-[#ECEFF4] p-5 shadow-xs">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-[#071940]">Recent Deposits</h3>
                        <button
                          type="button"
                          onClick={() => setTab("deposits")}
                          className="text-xs font-semibold text-[#0875D1] cursor-pointer"
                        >
                          View All &rarr;
                        </button>
                      </div>
                      {data.deposits.length === 0 ? (
                        <p className="text-xs text-[#7B8492] py-6 text-center">
                          No gateway deposit orders yet.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#ECEFF4]">
                          {data.deposits.slice(0, 5).map((d) => (
                            <div key={d.id} className="py-2.5 flex items-center justify-between text-xs">
                              <div>
                                <p className="font-bold text-[#071940] font-mono">{d.mchOrderNo}</p>
                                <p className="text-[#7B8492]">
                                  {d.user.name} &middot; {formatShortDate(d.createdAt)}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="font-bold text-[#071940]">{formatINR(d.amount)}</p>
                                <span
                                  className={`text-[10px] font-bold uppercase ${
                                    d.status === "approved"
                                      ? "text-[#16A34A]"
                                      : d.status === "pending"
                                        ? "text-[#D97706]"
                                        : "text-[#DC2626]"
                                  }`}
                                >
                                  {d.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white rounded-2xl border border-[#ECEFF4] p-5 shadow-xs">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-[#071940]">Recent Transactions</h3>
                        <button
                          type="button"
                          onClick={() => setTab("transactions")}
                          className="text-xs font-semibold text-[#0875D1] cursor-pointer"
                        >
                          Full Ledger &rarr;
                        </button>
                      </div>
                      <div className="divide-y divide-[#ECEFF4]">
                        {data.transactions.slice(0, 5).map((t) => (
                          <div key={t.id} className="py-2.5 flex items-center justify-between text-xs">
                            <div className="min-w-0">
                              <p className="font-semibold text-[#303B4D] truncate">{t.title}</p>
                              <p className="text-[#7B8492]">
                                {t.user.name} &middot; {formatShortDate(t.createdAt)}
                              </p>
                            </div>
                            <span
                              className={`font-bold tabular-nums shrink-0 ${
                                t.direction === "IN" ? "text-[#16A34A]" : "text-[#DC2626]"
                              }`}
                            >
                              {t.direction === "IN" ? "+" : "-"}
                              {formatINR(t.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* USERS MANAGEMENT (Full Details + Modify User Modal) */}
              {tab === "users" && (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="w-4 h-4 text-[#7B8492] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search by name, mobile, or UID..."
                        className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#ECEFF4] text-xs focus:outline-none focus:border-[#0875D1]"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {(["ALL", "ACTIVE", "STOPPED"] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setUserFilter(f)}
                          className={`px-3 h-9 rounded-xl text-xs font-bold cursor-pointer ${
                            userFilter === f
                              ? "bg-[#071940] text-white"
                              : "bg-[#F8FAFC] text-[#64748B] border border-[#ECEFF4]"
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setAddUserErr("");
                          setAddUserOpen(true);
                        }}
                        className="h-9 px-3.5 rounded-xl bg-[#0875D1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#071940] transition ml-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add User
                      </button>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#ECEFF4] overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-[#F8FAFC] text-[#7B8492] border-b border-[#ECEFF4]">
                          <tr>
                            <th className="text-left px-4 py-3 font-semibold">User</th>
                            <th className="text-left px-4 py-3 font-semibold">Mobile</th>
                            <th className="text-left px-4 py-3 font-semibold">Password</th>
                            <th className="text-right px-4 py-3 font-semibold">Balance</th>
                            <th className="text-right px-4 py-3 font-semibold">Total Comm</th>
                            <th className="text-left px-4 py-3 font-semibold">Status</th>
                            <th className="text-right px-4 py-3 font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECEFF4]">
                          {paginatedUsers.map((u) => (
                            <tr key={u.id} className="hover:bg-[#F8FAFC]">
                              <td className="px-4 py-3">
                                <div className="font-bold text-[#071940]">{u.name}</div>
                                <div className="text-[11px] font-mono text-[#7B8492]">
                                  {u.uid} {u.isActivated ? "· Activated" : "· Unverified"}
                                </div>
                              </td>
                              <td className="px-4 py-3 font-mono">{u.mobile}</td>
                              <td className="px-4 py-3 font-mono text-[#0875D1] font-semibold">
                                {u.plainPassword || "••••••"}
                              </td>
                              <td className="px-4 py-3 text-right font-bold tabular-nums text-[#071940]">
                                {formatINR(u.availableBalance)}
                              </td>
                              <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#16A34A]">
                                {formatINR(u.totalCommission)}
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => toggleUserStatus(u.id, u.accountStatus)}
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                                    u.accountStatus === "ACTIVE"
                                      ? "bg-[#EAF9F0] text-[#16A34A]"
                                      : "bg-slate-100 text-[#64748B]"
                                  }`}
                                >
                                  {u.accountStatus}
                                </button>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => openEditUser(u)}
                                  className="px-3 py-1.5 rounded-lg bg-[#EAF3FF] text-[#0875D1] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-blue-100"
                                >
                                  <Pencil className="w-3 h-3" />
                                  Edit User
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <PaginationBar
                      total={filteredUsers.length}
                      page={usersPage}
                      onPageChange={setUsersPage}
                    />
                  </div>
                </div>
              )}

              {/* BANK & CRYPTO CARDS */}
              {tab === "accounts" && (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="w-4 h-4 text-[#7B8492] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={accountSearch}
                        onChange={(e) => setAccountSearch(e.target.value)}
                        placeholder="Search by user, bank, account no, UPI, or wallet..."
                        className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#ECEFF4] text-xs focus:outline-none focus:border-[#0875D1]"
                      />
                    </div>
                    <select
                      value={accountTypeFilter}
                      onChange={(e) => setAccountTypeFilter(e.target.value)}
                      className="h-10 px-3 rounded-xl border border-[#ECEFF4] text-xs font-semibold bg-[#F8FAFC]"
                    >
                      <option value="ALL">All Types</option>
                      <option value="SAVING">Saving</option>
                      <option value="CURRENT">Current</option>
                      <option value="CORPORATE">Corporate</option>
                      <option value="UPI">UPI</option>
                      <option value="USDT_TRC20">USDT TRC20</option>
                      <option value="USDT_BEP20">USDT BEP20</option>
                    </select>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#ECEFF4] overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-[#F8FAFC] text-[#7B8492] border-b border-[#ECEFF4]">
                          <tr>
                            <th className="text-left px-4 py-3 font-semibold">Owner</th>
                            <th className="text-left px-4 py-3 font-semibold">Type</th>
                            <th className="text-left px-4 py-3 font-semibold">Bank / App</th>
                            <th className="text-left px-4 py-3 font-semibold">Account / UPI / Wallet</th>
                            <th className="text-left px-4 py-3 font-semibold">IFSC / Network</th>
                            <th className="text-left px-4 py-3 font-semibold">Status</th>
                            <th className="text-right px-4 py-3 font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECEFF4]">
                          {paginatedAccounts.map((a) => (
                            <tr key={a.id} className="hover:bg-[#F8FAFC]">
                              <td className="px-4 py-3">
                                <div className="font-bold text-[#071940]">{a.user.name}</div>
                                <div className="text-[11px] font-mono text-[#7B8492]">
                                  {a.user.mobile}
                                </div>
                              </td>
                              <td className="px-4 py-3 font-bold">{a.type}</td>
                              <td className="px-4 py-3">
                                {a.walletApp || a.upiApp || a.bankName || "-"}
                              </td>
                              <td className="px-4 py-3 font-mono max-w-[200px] truncate">
                                {a.walletAddress || a.upiId || a.accountNumber || "-"}
                              </td>
                              <td className="px-4 py-3 font-mono">
                                {a.network || a.ifscCode || "-"}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    a.status === "ACTIVE"
                                      ? "bg-[#EAF9F0] text-[#16A34A]"
                                      : a.status === "PENDING_ACTIVATION"
                                        ? "bg-[#FFF7E6] text-[#D97706]"
                                        : "bg-slate-100 text-[#64748B]"
                                  }`}
                                >
                                  {a.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setInspectAccount(a)}
                                  className="px-2.5 py-1 rounded-lg bg-[#EAF3FF] text-[#0875D1] font-bold cursor-pointer"
                                >
                                  Details
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateAccountStatus(
                                      a.id,
                                      a.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-lg border border-[#ECEFF4] font-semibold cursor-pointer"
                                >
                                  {a.status === "ACTIVE" ? "Stop" : "Activate"}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <PaginationBar
                      total={filteredAccounts.length}
                      page={accountsPage}
                      onPageChange={setAccountsPage}
                    />
                  </div>
                </div>
              )}

              {/* DEPOSITS & GATEWAY LOGS (Automated Verification Only — No Manual Approve/Reject) */}
              {tab === "deposits" && (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-[#071940]">
                        Automated WatchPay Deposits
                      </h2>
                      <p className="text-xs text-[#7B8492]">
                        Deposits are verified strictly via WatchPay MD5 webhooks &amp; server queries.
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      {expireMsg && (
                        <span className="text-xs font-semibold text-[#16A34A]">{expireMsg}</span>
                      )}
                      <button
                        type="button"
                        onClick={handleRunExpiry}
                        disabled={expiringOrders}
                        className="h-9 px-3.5 rounded-xl bg-[#071940] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {expiringOrders ? "Checking..." : "Expire >1h Pending"}
                      </button>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#ECEFF4] p-3 flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-4 h-4 text-[#7B8492] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={depositSearch}
                        onChange={(e) => setDepositSearch(e.target.value)}
                        placeholder="Search order no, UTR, user, mobile or UID..."
                        className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#ECEFF4] text-xs focus:outline-none focus:border-[#0875D1]"
                      />
                    </div>
                    <div className="w-44">
                      <CustomSelect
                        value={depositStatusFilter}
                        onChange={setDepositStatusFilter}
                        options={[
                          { value: "ALL", label: "All Statuses" },
                          { value: "pending", label: "Pending" },
                          { value: "approved", label: "Approved" },
                          { value: "failed", label: "Failed" },
                          { value: "rejected", label: "Rejected" },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#ECEFF4] overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-[#F8FAFC] text-[#7B8492] border-b border-[#ECEFF4]">
                          <tr>
                            <th className="text-left px-4 py-3 font-semibold">Order No</th>
                            <th className="text-left px-4 py-3 font-semibold">User</th>
                            <th className="text-right px-4 py-3 font-semibold">Amount</th>
                            <th className="text-left px-4 py-3 font-semibold">Gateway Ref / UTR</th>
                            <th className="text-left px-4 py-3 font-semibold">Status</th>
                            <th className="text-left px-4 py-3 font-semibold">Note</th>
                            <th className="text-left px-4 py-3 font-semibold">Date</th>
                            <th className="text-right px-4 py-3 font-semibold">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECEFF4]">
                          {paginatedDeposits.length === 0 ? (
                            <tr>
                              <td colSpan={8} className="px-4 py-8 text-center text-[#7B8492]">
                                No matching deposit orders found.
                              </td>
                            </tr>
                          ) : (
                            paginatedDeposits.map((d) => (
                              <tr key={d.id} className="hover:bg-[#F8FAFC]">
                                <td className="px-4 py-3 font-mono font-bold text-[#071940]">
                                  {d.mchOrderNo}
                                </td>
                                <td className="px-4 py-3">
                                  {d.user.name} ({d.user.mobile})
                                </td>
                                <td className="px-4 py-3 text-right font-bold tabular-nums">
                                  {formatINR(d.amount)}
                                </td>
                                <td className="px-4 py-3 font-mono text-[11px]">
                                  {d.utrRef || d.gatewayOrderNo || "-"}
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                      d.status === "approved"
                                        ? "bg-[#EAF9F0] text-[#16A34A]"
                                        : d.status === "pending"
                                          ? "bg-[#FFF7E6] text-[#D97706]"
                                          : "bg-[#FEF2F2] text-[#DC2626]"
                                    }`}
                                  >
                                    {d.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-[#64748B] max-w-[180px] truncate">
                                  {d.adminNote || "-"}
                                </td>
                                <td className="px-4 py-3 text-[#7B8492]">
                                  {formatShortDate(d.createdAt)}
                                </td>
                                <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                                  {d.status === "pending" && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleDepositAction(d.id, "approve")}
                                        className="px-2.5 py-1 rounded-lg bg-[#EAF9F0] text-[#16A34A] font-bold cursor-pointer hover:bg-emerald-100"
                                      >
                                        Approve
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDepositAction(d.id, "reject")}
                                        className="px-2.5 py-1 rounded-lg bg-red-50 text-[#DC2626] font-bold cursor-pointer hover:bg-red-100"
                                      >
                                        Reject
                                      </button>
                                    </>
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                    <PaginationBar
                      total={filteredDeposits.length}
                      page={depositsPage}
                      onPageChange={setDepositsPage}
                    />
                  </div>
                </div>
              )}

              {/* TRANSACTIONS LEDGER & CSV EXPORT */}
              {tab === "transactions" && (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-[#ECEFF4] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="w-4 h-4 text-[#7B8492] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={txSearch}
                        onChange={(e) => setTxSearch(e.target.value)}
                        placeholder="Search by reference, title, or user..."
                        className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#ECEFF4] text-xs focus:outline-none focus:border-[#0875D1]"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={txTypeFilter}
                        onChange={(e) => setTxTypeFilter(e.target.value)}
                        className="h-10 px-3 rounded-xl border border-[#ECEFF4] text-xs font-semibold bg-[#F8FAFC]"
                      >
                        <option value="ALL">All Types</option>
                        <option value="CREDIT">Credit</option>
                        <option value="DEPOSIT">Deposit</option>
                        <option value="WITHDRAWAL">Withdrawal</option>
                        <option value="COMMISSION">Commission</option>
                      </select>
                      <button
                        type="button"
                        onClick={exportTransactionsCsv}
                        className="h-10 px-3.5 rounded-xl bg-[#071940] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                      </button>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#ECEFF4] overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-[#F8FAFC] text-[#7B8492] border-b border-[#ECEFF4]">
                          <tr>
                            <th className="text-left px-4 py-3 font-semibold">Reference</th>
                            <th className="text-left px-4 py-3 font-semibold">User</th>
                            <th className="text-left px-4 py-3 font-semibold">Type</th>
                            <th className="text-left px-4 py-3 font-semibold">Title</th>
                            <th className="text-right px-4 py-3 font-semibold">Amount</th>
                            <th className="text-left px-4 py-3 font-semibold">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECEFF4]">
                          {paginatedTransactions.map((t) => (
                            <tr key={t.id} className="hover:bg-[#F8FAFC]">
                              <td className="px-4 py-3 font-mono text-[11px]">{t.referenceId}</td>
                              <td className="px-4 py-3">
                                {t.user.name} ({t.user.mobile})
                              </td>
                              <td className="px-4 py-3 font-bold">{t.type}</td>
                              <td className="px-4 py-3">{t.title}</td>
                              <td
                                className={`px-4 py-3 text-right font-bold tabular-nums ${
                                  t.direction === "IN" ? "text-[#16A34A]" : "text-[#DC2626]"
                                }`}
                              >
                                {t.direction === "IN" ? "+" : "-"}
                                {formatINR(t.amount)}
                              </td>
                              <td className="px-4 py-3 text-[#7B8492]">
                                {formatShortDate(t.createdAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <PaginationBar
                      total={filteredTransactions.length}
                      page={txPage}
                      onPageChange={setTxPage}
                    />
                  </div>
                </div>
              )}

              {/* WITHDRAWALS */}
              {tab === "withdrawals" && (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-[#ECEFF4] p-3 flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-4 h-4 text-[#7B8492] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={withdrawalSearch}
                        onChange={(e) => setWithdrawalSearch(e.target.value)}
                        placeholder="Search user, UID, mobile or method..."
                        className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#ECEFF4] text-xs focus:outline-none focus:border-[#0875D1]"
                      />
                    </div>
                    <div className="w-44">
                      <CustomSelect
                        value={withdrawalStatusFilter}
                        onChange={setWithdrawalStatusFilter}
                        options={[
                          { value: "ALL", label: "All Statuses" },
                          { value: "PENDING", label: "Pending" },
                          { value: "COMPLETED", label: "Completed" },
                          { value: "REJECTED", label: "Rejected" },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#ECEFF4] overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-[#F8FAFC] text-[#7B8492] border-b border-[#ECEFF4]">
                          <tr>
                            <th className="text-left px-4 py-3 font-semibold">User</th>
                            <th className="text-left px-4 py-3 font-semibold">Method</th>
                            <th className="text-right px-4 py-3 font-semibold">Amount</th>
                            <th className="text-left px-4 py-3 font-semibold">Status</th>
                            <th className="text-left px-4 py-3 font-semibold">Date</th>
                            <th className="text-right px-4 py-3 font-semibold">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECEFF4]">
                          {paginatedWithdrawals.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="px-4 py-8 text-center text-[#7B8492]">
                                No matching withdrawals found.
                              </td>
                            </tr>
                          ) : (
                            paginatedWithdrawals.map((w) => (
                          <tr key={w.id} className="hover:bg-[#F8FAFC]">
                            <td className="px-4 py-3 font-medium">
                              <div className="font-bold text-[#071940]">{w.user.name}</div>
                              <div className="text-[11px] font-mono text-[#7B8492]">
                                {w.user.uid} &middot; {w.user.mobile}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-[#303B4D]">{w.methodLabel}</div>
                              {w.withdrawalAccount && (
                                <div className="text-[11px] text-[#7B8492] font-mono">
                                  {w.withdrawalAccount.type === "UPI"
                                    ? `${w.withdrawalAccount.upiApp || "UPI"} · ${w.withdrawalAccount.upiId || ""}`
                                    : `${w.withdrawalAccount.holderName || ""} · ${w.withdrawalAccount.accountNumber || ""} (${w.withdrawalAccount.ifscCode || ""})`}
                                </div>
                              )}
                              {w.rejectReason && (
                                <div className="text-[10.5px] text-[#DC2626] mt-0.5">
                                  Reason: {w.rejectReason}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right font-bold tabular-nums">
                              {formatINR(w.amount)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  w.status === "COMPLETED"
                                    ? "bg-[#EAF9F0] text-[#16A34A]"
                                    : w.status === "PENDING"
                                      ? "bg-[#FFF7E6] text-[#D97706]"
                                      : "bg-red-50 text-[#DC2626]"
                                }`}
                              >
                                {w.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-[#7B8492]">
                              {formatShortDate(w.createdAt)}
                            </td>
                            <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                              {w.status === "PENDING" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => updateWithdrawalStatus(w.id, "COMPLETED")}
                                    className="px-2.5 py-1 rounded-lg bg-[#EAF9F0] text-[#16A34A] font-bold cursor-pointer hover:bg-emerald-100"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectWithdrawTarget(w.id);
                                      setRejectWithdrawReason("");
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-red-50 text-[#DC2626] font-bold cursor-pointer hover:bg-red-100"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))
                          )}
                        </tbody>
                      </table>
                    </div>
                    <PaginationBar
                      total={filteredWithdrawals.length}
                      page={withdrawalsPage}
                      onPageChange={setWithdrawalsPage}
                    />
                  </div>
                </div>
              )}

              {/* API & GATEWAY INTEGRATION + TEST CONSOLE */}
              {tab === "api" && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleSaveWatchPaySettings}
                    className="bg-white rounded-2xl border border-[#ECEFF4] p-5 space-y-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#ECEFF4]">
                      <div>
                        <h2 className="text-sm font-bold text-[#071940]">
                          WatchPay Payin Gateway Integration
                        </h2>
                        <p className="text-xs text-[#7B8492] mt-0.5">
                          Configure live WatchPay (watchpay.cc) API Key, API Secret, and test connectivity directly.
                        </p>
                      </div>
                      <select
                        value={wpEnabled}
                        onChange={(e) => setWpEnabled(e.target.value)}
                        className="h-9 px-3 rounded-xl border border-[#ECEFF4] bg-[#F8FAFC] text-xs font-bold text-[#071940]"
                      >
                        <option value="1">Gateway Enabled (1)</option>
                        <option value="0">Gateway Disabled (0)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                          WatchPay Base URL
                        </label>
                        <input
                          type="text"
                          value={wpBaseUrl}
                          onChange={(e) => setWpBaseUrl(e.target.value)}
                          placeholder="https://watchpay.cc"
                          className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-xs font-mono focus:outline-none focus:border-[#0875D1]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                          API Key (X-Api-Key)
                        </label>
                        <input
                          type="text"
                          value={wpApiKey}
                          onChange={(e) => setWpApiKey(e.target.value)}
                          placeholder="Enter X-Api-Key"
                          className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-xs font-mono focus:outline-none focus:border-[#0875D1]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                          API Secret (X-Api-Secret)
                        </label>
                        <div className="relative">
                          <input
                            type={showWpKey ? "text" : "password"}
                            value={wpApiSecret}
                            onChange={(e) => setWpApiSecret(e.target.value)}
                            placeholder="Enter X-Api-Secret"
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
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                          Site Base URL Override (HTTPS origin for notify_url &amp; redirect_url)
                        </label>
                        <input
                          type="text"
                          value={siteBaseUrl}
                          onChange={(e) => setSiteBaseUrl(e.target.value)}
                          placeholder="https://1xpay.cc"
                          className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-xs font-mono focus:outline-none focus:border-[#0875D1]"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#F8FAFC] border border-[#ECEFF4] p-3 text-[11px] space-y-1 font-mono text-[#475569]">
                      <div>
                        <strong>Webhook (notify_url):</strong>{" "}
                        {(siteBaseUrl || "https://1xpay.cc").replace(/\/+$/, "")}/api/watchpay/notify
                      </div>
                      <div>
                        <strong>Return (redirect_url):</strong>{" "}
                        {(siteBaseUrl || "https://1xpay.cc").replace(/\/+$/, "")}/pay-return
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {wpMsg ? (
                        <p className="text-xs font-semibold text-[#16A34A]">{wpMsg}</p>
                      ) : (
                        <span className="text-[11px] text-[#7B8492]">
                          SHA256 Signature: ASCII-sorted non-empty fields + &amp;key=&lt;API_SECRET&gt;
                        </span>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleTestWatchPay}
                          disabled={testingWp}
                          className="h-10 px-4 rounded-xl border border-[#0875D1] text-[#0875D1] hover:bg-[#EAF3FF] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          {testingWp ? "Testing..." : "Test Gateway Connection"}
                        </button>
                        <button
                          type="submit"
                          disabled={savingWp}
                          className="h-10 px-4 rounded-xl bg-[#071940] text-white text-xs font-bold hover:bg-[#0875D1] transition cursor-pointer disabled:opacity-60"
                        >
                          {savingWp ? "Saving..." : "Save Gateway Settings"}
                        </button>
                      </div>
                    </div>

                    {testResult && (
                      <pre className="rounded-xl bg-[#071940] text-emerald-300 p-3.5 text-[11px] font-mono overflow-x-auto">
                        {testResult}
                      </pre>
                    )}
                  </form>

                  {/* USDT to INR Rate Settings */}
                  <form
                    onSubmit={handleSaveUsdtRate}
                    className="bg-white rounded-2xl border border-[#ECEFF4] p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shadow-xs"
                  >
                    <div>
                      <h2 className="text-sm font-bold text-[#071940]">
                        USDT to INR Conversion Rate
                      </h2>
                      <p className="text-xs text-[#7B8492] mt-0.5">
                        All USDT TRC20 &amp; BEP20 orders and dynamic USDT commissions are calculated in INR using this rate.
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
                          className="w-32 h-10 px-3 rounded-xl border border-[#ECEFF4] text-sm font-bold text-[#071940] focus:outline-none focus:border-[#0875D1]"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={savingRate}
                        className="h-10 px-4 rounded-xl bg-[#071940] text-white text-xs font-bold hover:bg-[#0875D1] transition cursor-pointer disabled:opacity-60"
                      >
                        {savingRate ? "Saving..." : "Update Rate"}
                      </button>
                    </div>
                    {rateMsg && <p className="text-xs font-semibold text-[#16A34A]">{rateMsg}</p>}
                  </form>

                  {/* Account Type Commission Percentages */}
                  <form
                    onSubmit={handleSaveCommissionRates}
                    className="bg-white rounded-2xl border border-[#ECEFF4] p-5 space-y-4 shadow-xs"
                  >
                    <div className="flex items-center justify-between border-b border-[#ECEFF4] pb-3">
                      <div>
                        <h2 className="text-sm font-bold text-[#071940]">
                          Account Type Commission Rates (%)
                        </h2>
                        <p className="text-xs text-[#7B8492] mt-0.5">
                          Displayed on Select Account Type and used for live order commission calculations.
                        </p>
                      </div>
                      {commRatesMsg && (
                        <span className="text-xs font-semibold text-[#16A34A]">{commRatesMsg}</span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                      {(
                        [
                          ["SAVING", "Savings (%)"],
                          ["CURRENT", "Current (%)"],
                          ["CORPORATE", "Corporate (%)"],
                          ["UPI", "UPI (%)"],
                          ["USDT_TRC20", "USDT TRC20 (%)"],
                          ["USDT_BEP20", "USDT BEP20 (%)"],
                        ] as const
                      ).map(([key, label]) => (
                        <div key={key}>
                          <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                            {label}
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                            required
                            value={commRates[key] ?? "12"}
                            onChange={(e) =>
                              setCommRates((prev) => ({ ...prev, [key]: e.target.value }))
                            }
                            className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-sm font-bold text-[#071940]"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingCommRates}
                        className="h-10 px-4 rounded-xl bg-[#071940] text-white text-xs font-bold hover:bg-[#0875D1] transition cursor-pointer disabled:opacity-60"
                      >
                        {savingCommRates ? "Saving..." : "Save Commission Rates"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* COMMISSION RATES */}
              {tab === "rates" && (
                <form
                  onSubmit={handleSaveCommissionRates}
                  className="bg-white rounded-2xl border border-[#ECEFF4] p-5 space-y-4 shadow-xs"
                >
                  <div className="flex items-center justify-between border-b border-[#ECEFF4] pb-3">
                    <div>
                      <h2 className="text-sm font-bold text-[#071940]">
                        Account Type Commission Rates (%)
                      </h2>
                      <p className="text-xs text-[#7B8492] mt-0.5">
                        Configure commission percentages per account type. Updates apply immediately to Add Account and live order earnings.
                      </p>
                    </div>
                    {commRatesMsg && (
                      <span className="text-xs font-semibold text-[#16A34A]">{commRatesMsg}</span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {(
                      [
                        ["SAVING", "Savings (%)"],
                        ["CURRENT", "Current (%)"],
                        ["CORPORATE", "Corporate (%)"],
                        ["UPI", "UPI (%)"],
                        ["USDT_TRC20", "USDT TRC20 (%)"],
                        ["USDT_BEP20", "USDT BEP20 (%)"],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key}>
                        <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                          {label}
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          required
                          value={commRates[key] ?? "12"}
                          onChange={(e) =>
                            setCommRates((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-sm font-bold text-[#071940]"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingCommRates}
                      className="h-10 px-4 rounded-xl bg-[#071940] text-white text-xs font-bold hover:bg-[#0875D1] transition cursor-pointer disabled:opacity-60"
                    >
                      {savingCommRates ? "Saving..." : "Save Commission Rates"}
                    </button>
                  </div>
                </form>
              )}

              {/* AMOUNT SETUP (SECURITY DEPOSIT & RUNNING FEES) */}
              {tab === "amounts" && (
                <form
                  onSubmit={handleSaveAmountSetup}
                  className="bg-white rounded-2xl border border-[#ECEFF4] p-5 space-y-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEFF4] pb-3">
                    <div>
                      <h2 className="text-sm font-bold text-[#071940]">
                        Amount Setup (Security Deposit &amp; Running Fees)
                      </h2>
                      <p className="text-xs text-[#7B8492] mt-0.5">
                        Configure security deposit and running fees (₹) per account type. If running fee is ₹0, accounts skip straight to Ready to Run after security deposit.
                      </p>
                    </div>
                    {amountsMsg && (
                      <span className="text-xs font-semibold text-[#16A34A]">{amountsMsg}</span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(
                      [
                        ["SAVING", "Savings Account"],
                        ["CURRENT", "Current Account"],
                        ["CORPORATE", "Corporate Account"],
                        ["UPI", "UPI Account"],
                        ["USDT_TRC20", "USDT TRC20"],
                        ["USDT_BEP20", "USDT BEP20"],
                      ] as const
                    ).map(([key, label]) => (
                      <div
                        key={key}
                        className="rounded-2xl border border-[#ECEFF4] bg-[#F8FAFC] p-4 space-y-3"
                      >
                        <p className="text-xs font-extrabold text-[#071940]">{label}</p>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                            Security Deposit (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            required
                            value={depositAmounts[key] ?? "2000"}
                            onChange={(e) =>
                              setDepositAmounts((prev) => ({ ...prev, [key]: e.target.value }))
                            }
                            className="w-full h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm font-bold text-[#071940]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                            Running Fees (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            required
                            value={runningFees[key] ?? "500"}
                            onChange={(e) =>
                              setRunningFees((prev) => ({ ...prev, [key]: e.target.value }))
                            }
                            className="w-full h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm font-bold text-[#071940]"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingAmounts}
                      className="h-10 px-5 rounded-xl bg-[#071940] text-white text-xs font-bold hover:bg-[#0875D1] transition cursor-pointer disabled:opacity-60"
                    >
                      {savingAmounts ? "Saving..." : "Save Amount Setup"}
                    </button>
                  </div>
                </form>
              )}

              {/* BONUS CODES */}
              {tab === "bonuses" && (
                <div className="space-y-4">
                  <form
                    onSubmit={handleCreateBonusCode}
                    className="bg-white rounded-2xl border border-[#ECEFF4] p-5 space-y-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEFF4] pb-3">
                      <div>
                        <h2 className="text-sm font-bold text-[#071940]">Generate Bonus Code</h2>
                        <p className="text-xs text-[#7B8492] mt-0.5">
                          Leave code blank to auto-generate a unique random code. Discount applies to Security Deposit.
                        </p>
                      </div>
                      {bonusMsg && (
                        <span className="text-xs font-semibold text-[#0875D1]">{bonusMsg}</span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                          Code (Optional)
                        </label>
                        <input
                          type="text"
                          value={newBonusCode}
                          onChange={(e) => setNewBonusCode(e.target.value.toUpperCase())}
                          placeholder="Auto-generate"
                          className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-sm font-mono font-bold text-[#071940]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                          Discount Amount (₹)
                        </label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={newBonusDiscount}
                          onChange={(e) => setNewBonusDiscount(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-sm font-bold text-[#071940]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                          Max Uses
                        </label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={newBonusMaxUses}
                          onChange={(e) => setNewBonusMaxUses(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-sm font-bold text-[#071940]"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={creatingBonus}
                        className="h-10 px-4 rounded-xl bg-[#071940] text-white text-xs font-bold hover:bg-[#0875D1] transition cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        {creatingBonus ? "Creating..." : "Create Code"}
                      </button>
                    </div>
                  </form>

                  <div className="bg-white rounded-2xl border border-[#ECEFF4] p-3 flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-4 h-4 text-[#7B8492] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={bonusSearch}
                        onChange={(e) => setBonusSearch(e.target.value)}
                        placeholder="Search bonus code..."
                        className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#ECEFF4] text-xs focus:outline-none focus:border-[#0875D1]"
                      />
                    </div>
                    <div className="w-40">
                      <CustomSelect
                        value={bonusStatusFilter}
                        onChange={(v) => setBonusStatusFilter(v as "ALL" | "ACTIVE" | "DISABLED")}
                        options={[
                          { value: "ALL", label: "All Codes" },
                          { value: "ACTIVE", label: "Active" },
                          { value: "DISABLED", label: "Disabled" },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#ECEFF4] overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-[#F8FAFC] text-[#7B8492] border-b border-[#ECEFF4]">
                          <tr>
                            <th className="text-left px-4 py-3 font-semibold">Code</th>
                            <th className="text-left px-4 py-3 font-semibold">Discount</th>
                            <th className="text-left px-4 py-3 font-semibold">Usage</th>
                            <th className="text-left px-4 py-3 font-semibold">Status</th>
                            <th className="text-right px-4 py-3 font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECEFF4]">
                          {paginatedBonusCodes.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-4 py-8 text-center text-[#7B8492]">
                                No matching bonus codes found.
                              </td>
                            </tr>
                          ) : (
                            paginatedBonusCodes.map((b) => (
                              <tr key={b.id} className="hover:bg-[#F8FAFC]">
                                <td className="px-4 py-3 font-mono font-bold text-[#071940]">
                                  {b.code}
                                </td>
                                <td className="px-4 py-3 font-bold text-[#16A34A]">
                                  {formatINR(b.discountAmount)}
                                </td>
                                <td className="px-4 py-3 text-[#303B4D] font-semibold">
                                  {b.usedCount} / {b.maxUses}
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      b.isActive
                                        ? "bg-[#EAF9F0] text-[#15803D]"
                                        : "bg-[#FEF2F2] text-[#DC2626]"
                                    }`}
                                  >
                                    {b.isActive ? "Active" : "Disabled"}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right space-x-2">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleBonusCode(b.id, b.isActive)}
                                    className="px-2.5 py-1 rounded-lg border border-[#ECEFF4] bg-[#F8FAFC] hover:bg-[#EAF3FF] text-[#0875D1] font-semibold cursor-pointer"
                                  >
                                    {b.isActive ? "Disable" : "Enable"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteBonusCode(b.id)}
                                    className="p-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100 cursor-pointer align-middle"
                                    aria-label="Delete bonus code"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                    <PaginationBar
                      total={filteredBonusCodes.length}
                      page={bonusesPage}
                      onPageChange={setBonusesPage}
                    />
                  </div>
                </div>
              )}

              {/* SUPPORT & TELEGRAM LINKS */}
              {tab === "links" && (
                <form
                  onSubmit={handleSaveSupportLinks}
                  className="bg-white rounded-2xl border border-[#ECEFF4] p-5 space-y-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEFF4] pb-3">
                    <div>
                      <h2 className="text-sm font-bold text-[#071940]">
                        Telegram &amp; Support Links
                      </h2>
                      <p className="text-xs text-[#7B8492] mt-0.5">
                        Changes reflect immediately on the user Customer Support page.
                      </p>
                    </div>
                    {linksMsg && (
                      <span className="text-xs font-semibold text-[#16A34A]">{linksMsg}</span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(
                      [
                        ["telegram_support_url", "Telegram Customer Support URL"],
                        ["online_support_url", "Online Customer Support URL (or /user/online-support)"],
                        ["official_channel_url", "1XPay Official Channel URL"],
                        ["work_panel_channel_url", "1XPay Work Panel Channel URL"],
                        ["work_proof_channel_url", "1XPay Work Proof Channel URL"],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key}>
                        <label className="block text-[11px] font-semibold text-[#303B4D] mb-1">
                          {label}
                        </label>
                        <input
                          type="text"
                          value={supportLinks[key] ?? ""}
                          onChange={(e) =>
                            setSupportLinks((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          placeholder="https://t.me/..."
                          className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] text-xs font-medium text-[#071940] focus:outline-none focus:border-[#0875D1]"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingLinks}
                      className="h-10 px-5 rounded-xl bg-[#071940] text-white text-xs font-bold hover:bg-[#0875D1] transition cursor-pointer disabled:opacity-60"
                    >
                      {savingLinks ? "Saving..." : "Save Support Links"}
                    </button>
                  </div>
                </form>
              )}

              {/* SUPPORT TICKETS */}
              {tab === "tickets" && (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-[#ECEFF4] p-3 flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-4 h-4 text-[#7B8492] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={ticketSearch}
                        onChange={(e) => setTicketSearch(e.target.value)}
                        placeholder="Search user, mobile, category or subject..."
                        className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#ECEFF4] text-xs focus:outline-none focus:border-[#0875D1]"
                      />
                    </div>
                    <div className="w-44">
                      <CustomSelect
                        value={ticketStatusFilter}
                        onChange={setTicketStatusFilter}
                        options={[
                          { value: "ALL", label: "All Statuses" },
                          { value: "OPEN", label: "OPEN" },
                          { value: "IN_PROGRESS", label: "IN_PROGRESS" },
                          { value: "RESOLVED", label: "RESOLVED" },
                          { value: "CLOSED", label: "CLOSED" },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#ECEFF4] overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-[#F8FAFC] text-[#7B8492] border-b border-[#ECEFF4]">
                          <tr>
                            <th className="text-left px-4 py-3 font-semibold">User</th>
                            <th className="text-left px-4 py-3 font-semibold">Category</th>
                            <th className="text-left px-4 py-3 font-semibold">Subject</th>
                            <th className="text-left px-4 py-3 font-semibold">Status</th>
                            <th className="text-right px-4 py-3 font-semibold">Update</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECEFF4]">
                          {paginatedTickets.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-4 py-8 text-center text-[#7B8492]">
                                No matching support tickets found.
                              </td>
                            </tr>
                          ) : (
                            paginatedTickets.map((t) => (
                          <tr key={t.id} className="hover:bg-[#F8FAFC]">
                            <td className="px-4 py-3">
                              <div className="font-semibold">{t.user.name}</div>
                              <div className="text-[#7B8492]">{t.user.mobile}</div>
                            </td>
                            <td className="px-4 py-3">{t.category}</td>
                            <td className="px-4 py-3 max-w-[260px] truncate">{t.subject}</td>
                            <td className="px-4 py-3 font-semibold">{t.status}</td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-block min-w-[140px] text-left">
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
                            </td>
                          </tr>
                        ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  <PaginationBar
                    total={filteredTickets.length}
                    page={ticketsPage}
                    onPageChange={setTicketsPage}
                  />
                </div>
                </div>
              )}

              {/* LOGIN POPUPS */}
              {tab === "popups" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <form
                    onSubmit={handleCreatePopup}
                    className="lg:col-span-5 bg-white rounded-2xl border border-[#ECEFF4] p-5 space-y-3.5 shadow-xs"
                  >
                    <h2 className="text-sm font-bold text-[#071940]">Add Login Pop-up Slide</h2>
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
                        Banner Image (Upload or URL)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={imageUrl}
                          onChange={(e) => setImageUrl(e.target.value)}
                          placeholder="Paste image URL or upload"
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
                      className="w-full h-11 rounded-xl bg-[#071940] text-white font-semibold text-sm flex items-center justify-center gap-1.5 hover:bg-[#0875D1] transition cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {savingPopup ? "Saving..." : "Publish Pop-up"}
                    </button>
                  </form>

                  <div className="lg:col-span-7 space-y-3">
                    {data.popups.map((p) => (
                      <div
                        key={p.id}
                        className="bg-white rounded-2xl border border-[#ECEFF4] p-4 flex items-start justify-between gap-4 shadow-xs"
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
                            <span className="inline-block px-2 py-0.5 rounded-full bg-[#EAF3FF] text-[#0875D1] text-[10px] font-bold">
                              {p.badge}
                            </span>
                            <h3 className="text-sm font-bold text-[#071940] mt-1">{p.title}</h3>
                            <p className="text-xs text-[#7B8492] mt-0.5 line-clamp-2">{p.message}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => togglePopup(p.id, p.isActive)}
                            className={`p-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                              p.isActive
                                ? "bg-[#EAF9F0] border-emerald-200 text-[#16A34A]"
                                : "bg-slate-100 border-slate-200 text-[#7B8492]"
                            }`}
                          >
                            {p.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePopup(p.id)}
                            className="p-2 rounded-xl bg-red-50 border border-red-200 text-[#DC2626] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
          </div>
        </main>
      </div>

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveUser}
            className="w-full max-w-lg rounded-3xl bg-white border border-[#ECEFF4] shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#071940] text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Edit User: {editingUser.name}</h3>
                <p className="text-[11px] text-blue-200 font-mono">{editingUser.uid}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#303B4D] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#303B4D] mb-1">Mobile Number</label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={editMobile}
                  onChange={(e) => setEditMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#303B4D] mb-1">Available Balance (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editBalance}
                  onChange={(e) => setEditBalance(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#303B4D] mb-1">Total Commission (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editTotalComm}
                  onChange={(e) => setEditTotalComm(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#303B4D] mb-1">Today&apos;s Comm (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editTodayComm}
                  onChange={(e) => setEditTodayComm(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#303B4D] mb-1">Bonus Discount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editBonusDiscount}
                  onChange={(e) => setEditBonusDiscount(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#303B4D] mb-1">Account Status</label>
                <select
                  value={editAccountStatus}
                  onChange={(e) => setEditAccountStatus(e.target.value as "ACTIVE" | "STOPPED")}
                  className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4]"
                >
                  <option value="ACTIVE">ACTIVE (Running)</option>
                  <option value="STOPPED">STOPPED</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#303B4D] mb-1">
                  Reset Password (Optional)
                </label>
                <input
                  type="text"
                  value={editNewPassword}
                  onChange={(e) => setEditNewPassword(e.target.value)}
                  placeholder="Min 6 chars to change"
                  className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4]"
                />
              </div>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editIsActivated}
                  onChange={(e) => setEditIsActivated(e.target.checked)}
                />
                Account Activated
              </label>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editIsPremium}
                  onChange={(e) => setEditIsPremium(e.target.checked)}
                />
                Premium Tier
              </label>
            </div>

            <div className="px-5 py-4 bg-[#F8FAFC] border-t border-[#ECEFF4] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="h-10 px-4 rounded-xl border border-[#ECEFF4] bg-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingUser}
                className="h-10 px-4 rounded-xl bg-[#071940] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {savingUser ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add New User Modal */}
      {addUserOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateUser}
            className="w-full max-w-md rounded-3xl bg-white border border-[#ECEFF4] shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#071940] text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Add New User</h3>
                <p className="text-[11px] text-blue-200">Create a new 1XPay member account</p>
              </div>
              <button
                type="button"
                onClick={() => setAddUserOpen(false)}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              {addUserErr && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-[#DC2626] font-semibold">
                  {addUserErr}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#303B4D] mb-1">
                    User ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={newUid}
                    onChange={(e) => setNewUid(e.target.value.toUpperCase())}
                    placeholder="Auto if blank"
                    className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#303B4D] mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={newMobile}
                    onChange={(e) => setNewMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="10-digit mobile"
                    className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#303B4D] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#303B4D] mb-1">Password *</label>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#303B4D] mb-1">
                    Initial Balance (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={newBalance}
                    onChange={(e) => setNewBalance(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#ECEFF4] font-mono"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 font-semibold cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={newActivated}
                  onChange={(e) => setNewActivated(e.target.checked)}
                />
                Mark Account Activated
              </label>
            </div>

            <div className="px-5 py-4 bg-[#F8FAFC] border-t border-[#ECEFF4] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddUserOpen(false)}
                className="h-10 px-4 rounded-xl border border-[#ECEFF4] bg-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addingUser}
                className="h-10 px-4 rounded-xl bg-[#071940] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {addingUser ? "Creating..." : "Create User"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inspect Linked Account Modal */}
      {inspectAccount && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-[#ECEFF4] shadow-xl overflow-hidden">
            <div className="px-5 py-4 bg-[#071940] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Linked Card Details</h3>
              <button
                type="button"
                onClick={() => setInspectAccount(null)}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-[#ECEFF4]">
                <span className="text-[#7B8492]">Owner</span>
                <span className="font-bold">{inspectAccount.user.name} ({inspectAccount.user.mobile})</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#ECEFF4]">
                <span className="text-[#7B8492]">Type</span>
                <span className="font-bold">{inspectAccount.type}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#ECEFF4]">
                <span className="text-[#7B8492]">Status</span>
                <span className="font-bold">{inspectAccount.status}</span>
              </div>
              {inspectAccount.holderName && (
                <div className="flex justify-between py-1 border-b border-[#ECEFF4]">
                  <span className="text-[#7B8492]">Holder Name</span>
                  <span className="font-semibold">{inspectAccount.holderName}</span>
                </div>
              )}
              {inspectAccount.bankName && (
                <div className="flex justify-between py-1 border-b border-[#ECEFF4]">
                  <span className="text-[#7B8492]">Bank Name</span>
                  <span className="font-semibold">{inspectAccount.bankName}</span>
                </div>
              )}
              {inspectAccount.accountNumber && (
                <div className="flex justify-between py-1 border-b border-[#ECEFF4]">
                  <span className="text-[#7B8492]">Account No</span>
                  <span className="font-mono font-bold">{inspectAccount.accountNumber}</span>
                </div>
              )}
              {inspectAccount.ifscCode && (
                <div className="flex justify-between py-1 border-b border-[#ECEFF4]">
                  <span className="text-[#7B8492]">IFSC</span>
                  <span className="font-mono font-bold">{inspectAccount.ifscCode}</span>
                </div>
              )}
              {inspectAccount.upiId && (
                <div className="flex justify-between py-1 border-b border-[#ECEFF4]">
                  <span className="text-[#7B8492]">UPI ({inspectAccount.upiApp})</span>
                  <span className="font-mono font-bold">{inspectAccount.upiId}</span>
                </div>
              )}
              {inspectAccount.walletAddress && (
                <div className="flex justify-between gap-3 py-1 border-b border-[#ECEFF4]">
                  <span className="text-[#7B8492] shrink-0">
                    Wallet ({inspectAccount.walletApp} · {inspectAccount.network})
                  </span>
                  <span className="font-mono font-bold break-all text-right">
                    {inspectAccount.walletAddress}
                  </span>
                </div>
              )}
              {inspectAccount.walletQrUrl && (
                <div className="flex justify-between items-center py-1">
                  <span className="text-[#7B8492]">Wallet QR</span>
                  <img
                    src={inspectAccount.walletQrUrl}
                    alt="QR"
                    className="w-20 h-20 rounded-xl border border-[#ECEFF4] object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Withdrawal Reason Modal */}
      {rejectWithdrawTarget !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white border border-[#ECEFF4] shadow-xl overflow-hidden">
            <div className="px-5 py-4 bg-[#071940] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Reject Withdrawal Request</h3>
              <button
                type="button"
                onClick={() => setRejectWithdrawTarget(null)}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <label className="block font-semibold text-[#303B4D]">
                Rejection Reason (shown to user &amp; balance will be refunded)
              </label>
              <textarea
                rows={3}
                value={rejectWithdrawReason}
                onChange={(e) => setRejectWithdrawReason(e.target.value)}
                placeholder="e.g. Invalid IFSC or bank server maintenance"
                className="w-full p-3 rounded-xl border border-[#ECEFF4] focus:outline-none focus:border-[#0875D1]"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRejectWithdrawTarget(null)}
                  className="h-9 px-4 rounded-xl border border-[#ECEFF4] bg-white font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const id = rejectWithdrawTarget;
                    const reason = rejectWithdrawReason.trim() || "Rejected by Admin";
                    setRejectWithdrawTarget(null);
                    await updateWithdrawalStatus(id, "REJECTED", reason);
                  }}
                  className="h-9 px-4 rounded-xl bg-[#DC2626] text-white font-bold cursor-pointer"
                >
                  Confirm Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
