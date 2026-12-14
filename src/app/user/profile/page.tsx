"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Copy,
  Crown,
  Edit3,
  KeyRound,
  Gift,
  Download,
  LogOut,
  ChevronRight,
  Users,
  Headphones,
  X,
  CheckCircle2,
  Landmark,
  User as UserIcon,
  MessageSquareText,
  Camera,
} from "lucide-react";
import { formatINR, maskMobile } from "@/lib/format";
import { useToast } from "@/components/ToastProvider";

interface ProfileUser {
  id: number;
  uid: string;
  name: string;
  mobile: string;
  avatarUrl?: string | null;
  isPremium: boolean;
  availableBalance: number;
  commissionWallet?: number;
  totalCommission: number;
  totalWithdraw: number;
  activeBonusCode: string | null;
  bonusDiscount: number;
  createdAt: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [activeModal, setActiveModal] = useState<
    null | "edit" | "password" | "bonus" | "videos"
  >(null);

  const [editName, setEditName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [bonusCode, setBonusCode] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please select a valid image file", "error");
      return;
    }

    setUploadingAvatar(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Read failed"));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error("Invalid image"));
          img.onload = () => {
            const size = 256;
            const canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              reject(new Error("Canvas unavailable"));
              return;
            }
            const minSide = Math.min(img.width, img.height);
            const sx = (img.width - minSide) / 2;
            const sy = (img.height - minSide) / 2;
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            resolve(canvas.toDataURL("image/jpeg", 0.84));
          };
          img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: dataUrl }),
      });
      const d = await res.json();
      if (!res.ok || !d.success) {
        showToast(d.message || "Failed to upload picture", "error");
        return;
      }
      if (user) setUser({ ...user, avatarUrl: d.avatarUrl });
      showToast("Profile picture updated", "success");
    } catch {
      showToast("Could not process image", "error");
    } finally {
      setUploadingAvatar(false);
    }
  }

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setUser(d.user);
          setEditName(d.user.name);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName.trim() }),
    });
    const d = await res.json();
    if (!res.ok || !d.success) {
      showToast(d.message || "Update failed", "error");
      return;
    }
    if (user) setUser({ ...user, name: d.name });
    setActiveModal(null);
    showToast(d.message, "success");
    router.refresh();
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "change_password",
        currentPassword,
        newPassword,
        confirmPassword,
      }),
    });
    const d = await res.json();
    if (!res.ok || !d.success) {
      showToast(d.message || "Failed to update password", "error");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setActiveModal(null);
    showToast(d.message, "success");
  }

  async function handleApplyBonus(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "apply_bonus", code: bonusCode.trim() }),
    });
    const d = await res.json();
    if (!res.ok || !d.success) {
      showToast(d.message || "Invalid bonus code", "error");
      return;
    }
    if (user) setUser({ ...user, activeBonusCode: d.code, bonusDiscount: d.discount });
    setBonusCode("");
    setActiveModal(null);
    showToast(d.message, "success");
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (loading || !user) {
    return <div className="h-56 rounded-xl bg-slate-200 animate-pulse max-w-2xl" />;
  }

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-4 wp-animate-in">
      {/* Blue Gradient Profile Header Banner (matching Reference) */}
      <div className="-mx-4 -mt-4 wp-fintech-card px-5 pt-6 pb-16 rounded-b-[26px] text-white">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploadingAvatar}
              aria-label="Upload profile picture"
              className="w-15 h-15 rounded-full bg-white flex items-center justify-center text-[#092D70] font-bold text-lg shadow-sm overflow-hidden border-2 border-white/80 cursor-pointer active:scale-95 transition"
            >
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials || <UserIcon className="w-6 h-6" />
              )}
            </button>
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploadingAvatar}
              aria-label="Change profile photo"
              className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#0875D1] border-2 border-white text-white flex items-center justify-center shadow-xs cursor-pointer hover:bg-[#092D70] transition"
            >
              <Camera className="w-3 h-3" />
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-[17px] font-bold truncate leading-snug">{user.name}</h1>
              <button
                type="button"
                onClick={() => setActiveModal("edit")}
                aria-label="Edit Profile"
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white shrink-0 cursor-pointer active:scale-95 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-white/80 mt-0.5">{maskMobile(user.mobile)}</p>
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#16A34A] text-white text-[10px] font-semibold">
                <CheckCircle2 className="w-3 h-3" />
                Verified
              </span>
              {user.isPremium && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F97316] text-white text-[10px] font-semibold">
                  <Crown className="w-3 h-3" />
                  VIP 1
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(user.uid);
                showToast(`Ref Code ${user.uid} copied`, "success");
              }}
              className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#092D70]/50 border border-white/15 text-[11px] font-semibold text-white cursor-pointer active:scale-95 transition"
            >
              <span className="text-white/75 font-medium">Ref Code:</span>
              <span>{user.uid}</span>
              <Copy className="w-3 h-3 text-white/80" />
            </button>
          </div>
        </div>
      </div>

      {/* Overlapping White Financial Summary Card */}
      <div className="-mt-10 relative z-10 bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_4px_16px_rgba(9,45,112,0.06)] p-4 grid grid-cols-2 divide-x divide-[#ECEFF4] text-center">
        <div className="px-2">
          <p className="text-[11px] font-semibold text-[#7B8492] uppercase tracking-wide">
            Commission Wallet
          </p>
          <p className="text-lg font-bold text-[#092D70] tabular-nums mt-1">
            {formatINR(user.commissionWallet ?? user.availableBalance)}
          </p>
        </div>
        <div className="px-2">
          <p className="text-[11px] font-semibold text-[#7B8492] uppercase tracking-wide">
            Total Earnings
          </p>
          <p className="text-lg font-bold text-[#16A34A] tabular-nums mt-1">
            {formatINR(user.totalCommission)}
          </p>
        </div>
      </div>

      {/* 4-Column Feature Shortcuts Card (Generated Realistic Banking Icons) */}
      <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] p-4 grid grid-cols-4 gap-2 text-center">
        <Link
          href="/user/transactions"
          className="flex flex-col items-center gap-2 active:scale-95 transition"
        >
          <img
            src="/assets/img/icons/shortcut-deposit.jpg"
            alt="Deposit Record"
            className="w-12 h-12 rounded-2xl object-cover border border-[#ECEFF4] shadow-2xs"
          />
          <span className="text-[11px] font-semibold text-[#303B4D] leading-tight">
            Deposit<br />Record
          </span>
        </Link>

        <Link
          href="/user/withdraw"
          className="flex flex-col items-center gap-2 active:scale-95 transition"
        >
          <img
            src="/assets/img/icons/shortcut-withdraw.jpg"
            alt="Withdraw Record"
            className="w-12 h-12 rounded-2xl object-cover border border-[#ECEFF4] shadow-2xs"
          />
          <span className="text-[11px] font-semibold text-[#303B4D] leading-tight">
            Withdraw<br />Record
          </span>
        </Link>

        <Link
          href="/user/referral"
          className="flex flex-col items-center gap-2 active:scale-95 transition"
        >
          <img
            src="/assets/img/icons/shortcut-team.jpg"
            alt="My Team"
            className="w-12 h-12 rounded-2xl object-cover border border-[#ECEFF4] shadow-2xs"
          />
          <span className="text-[11px] font-semibold text-[#303B4D] leading-tight">
            My<br />Team
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setActiveModal("videos")}
          className="flex flex-col items-center gap-2 active:scale-95 transition cursor-pointer"
        >
          <img
            src="/assets/img/icons/shortcut-vip.jpg"
            alt="Activation Guide"
            className="w-12 h-12 rounded-2xl object-cover border border-[#ECEFF4] shadow-2xs"
          />
          <span className="text-[11px] font-semibold text-[#303B4D] leading-tight">
            Activation<br />Guide
          </span>
        </button>
      </div>

      {/* Settings & Feature Rows Card */}
      <div className="bg-white rounded-2xl border border-[#ECEFF4] shadow-[0_2px_10px_rgba(9,45,112,0.04)] divide-y divide-[#ECEFF4] overflow-hidden">
        <Link
          href="/user/withdraw"
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F5F6FA]/70 transition"
        >
          <span className="flex items-center gap-3.5 text-sm font-semibold text-[#303B4D]">
            <span className="w-10 h-10 rounded-xl bg-[#F4ECFF] text-[#6366F1] flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5" />
            </span>
            Withdrawal Bank
          </span>
          <ChevronRight className="w-4 h-4 text-[#B0B8C4]" />
        </Link>

        <Link
          href="/user/sms-forwarder"
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F5F6FA]/70 transition"
        >
          <span className="flex items-center gap-3.5 text-sm font-semibold text-[#303B4D]">
            <span className="w-10 h-10 rounded-xl bg-[#F5F6FA] text-[#475569] flex items-center justify-center shrink-0">
              <MessageSquareText className="w-5 h-5" />
            </span>
            SMS Forwarder
          </span>
          <ChevronRight className="w-4 h-4 text-[#B0B8C4]" />
        </Link>

        <Link
          href="/user/referral"
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F5F6FA]/70 transition"
        >
          <span className="flex items-center gap-3.5 text-sm font-semibold text-[#303B4D]">
            <span className="w-10 h-10 rounded-xl bg-[#FFF2E7] text-[#F97316] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </span>
            Refer &amp; Earn
          </span>
          <ChevronRight className="w-4 h-4 text-[#B0B8C4]" />
        </Link>

        <Link
          href="/user/support"
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F5F6FA]/70 transition"
        >
          <span className="flex items-center gap-3.5 text-sm font-semibold text-[#303B4D]">
            <span className="w-10 h-10 rounded-xl bg-[#E8FAFC] text-[#12B9D5] flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </span>
            Customer Support
          </span>
          <ChevronRight className="w-4 h-4 text-[#B0B8C4]" />
        </Link>

        <button
          type="button"
          onClick={() => setActiveModal("password")}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F5F6FA]/70 transition cursor-pointer"
        >
          <span className="flex items-center gap-3.5 text-sm font-semibold text-[#303B4D]">
            <span className="w-10 h-10 rounded-xl bg-[#F5F6FA] text-[#475569] flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </span>
            Change Password
          </span>
          <ChevronRight className="w-4 h-4 text-[#B0B8C4]" />
        </button>

        <button
          type="button"
          onClick={() => setActiveModal("bonus")}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F5F6FA]/70 transition cursor-pointer"
        >
          <span className="flex items-center gap-3.5 text-sm font-semibold text-[#303B4D]">
            <span className="w-10 h-10 rounded-xl bg-[#FFF9DF] text-[#D97706] flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5" />
            </span>
            Bonus Code
            {user.activeBonusCode && (
              <span className="px-2 py-0.5 rounded-md bg-[#EAF9F0] text-[#16A34A] text-[11px] font-semibold">
                {user.activeBonusCode} (-₹{user.bonusDiscount})
              </span>
            )}
          </span>
          <ChevronRight className="w-4 h-4 text-[#B0B8C4]" />
        </button>

        <a
          href="/user/accounts"
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F5F6FA]/70 transition"
        >
          <span className="flex items-center gap-3.5 text-sm font-semibold text-[#303B4D]">
            <span className="w-10 h-10 rounded-xl bg-[#EAF3FF] text-[#0875D1] flex items-center justify-center shrink-0">
              <Download className="w-5 h-5" />
            </span>
            Download App
          </span>
          <ChevronRight className="w-4 h-4 text-[#B0B8C4]" />
        </a>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-red-50/70 transition cursor-pointer"
        >
          <span className="flex items-center gap-3.5 text-sm font-semibold text-[#DC2626]">
            <span className="w-10 h-10 rounded-xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
              <LogOut className="w-5 h-5" />
            </span>
            Logout
          </span>
          <ChevronRight className="w-4 h-4 text-red-400" />
        </button>
      </div>

      {/* Modals (Portal centered, zero black shadow/blur, matching Fintech UI) */}
      {activeModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9997] bg-slate-900/20 flex items-center justify-center p-4">
            <div className="w-full max-w-[380px] rounded-3xl bg-white border border-[#ECEFF4] shadow-[0_12px_36px_rgba(9,45,112,0.14)] overflow-hidden">
              <div className="px-5 py-4 wp-fintech-card text-white flex items-center justify-between">
                <h3 className="text-base font-bold">
                  {activeModal === "edit" && "Edit Profile"}
                  {activeModal === "password" && "Change Password"}
                  {activeModal === "bonus" && "Bonus Code"}
                  {activeModal === "videos" && "How to Activate Account"}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5">
                {activeModal === "edit" && (
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                        Name
                      </label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        required
                        className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#ECEFF4] text-sm text-[#303B4D] focus:outline-none focus:border-[#0875D1]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#303B4D] mb-1.5">
                        Mobile Number
                      </label>
                      <input
                        type="text"
                        value={user.mobile}
                        disabled
                        className="w-full h-11 px-3.5 rounded-xl bg-[#F5F6FA] border border-[#ECEFF4] text-sm text-[#7B8492]"
                      />
                      <p className="text-[11px] text-[#7B8492] mt-1">
                        Mobile number cannot be changed
                      </p>
                    </div>
                    <button
                      type="submit"
                      className="w-full h-11 rounded-xl wp-fintech-card hover:opacity-95 text-white font-semibold text-sm active:scale-[0.98] transition cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </form>
                )}

                {activeModal === "password" && (
                  <form onSubmit={handleChangePassword} className="space-y-3">
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current Password"
                      required
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#ECEFF4] text-sm text-[#303B4D] focus:outline-none focus:border-[#0875D1]"
                    />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New Password"
                      required
                      minLength={6}
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#ECEFF4] text-sm text-[#303B4D] focus:outline-none focus:border-[#0875D1]"
                    />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm New Password"
                      required
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#ECEFF4] text-sm text-[#303B4D] focus:outline-none focus:border-[#0875D1]"
                    />
                    <div className="flex gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setActiveModal(null)}
                        className="flex-1 h-11 rounded-xl border border-[#ECEFF4] bg-[#F5F6FA] text-[#303B4D] text-sm font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex-1 h-11 rounded-xl wp-fintech-card text-white text-sm font-semibold cursor-pointer"
                      >
                        Update Password
                      </button>
                    </div>
                  </form>
                )}

                {activeModal === "bonus" && (
                  <form onSubmit={handleApplyBonus} className="space-y-4">
                    <p className="text-xs text-[#7B8492]">
                      Enter a bonus code to receive a discount on your activation fee.
                    </p>
                    <input
                      type="text"
                      value={bonusCode}
                      onChange={(e) => setBonusCode(e.target.value.toUpperCase())}
                      placeholder="e.g. WELCOME50"
                      required
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#ECEFF4] text-sm text-[#303B4D] uppercase focus:outline-none focus:border-[#0875D1]"
                    />
                    <div className="flex gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveModal(null)}
                        className="flex-1 h-11 rounded-xl border border-[#ECEFF4] bg-[#F5F6FA] text-[#303B4D] text-sm font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex-1 h-11 rounded-xl bg-[#16A34A] hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                      >
                        Apply Code
                      </button>
                    </div>
                  </form>
                )}

                {activeModal === "videos" && (
                  <div className="space-y-3">
                    {[
                      {
                        num: "01",
                        title: "1XPay Introduction",
                        desc: "Overview of dashboard, commission, and account status.",
                      },
                      {
                        num: "02",
                        title: "Account Activation Tutorial",
                        desc: "Step-by-step guide to linking your bank/UPI and completing security deposit.",
                      },
                    ].map((v) => (
                      <div
                        key={v.num}
                        className="p-3.5 rounded-2xl bg-[#F5F6FA] border border-[#ECEFF4] flex items-start gap-3"
                      >
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#EAF3FF] text-[#0875D1] text-xs font-bold">
                          {v.num}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-[#303B4D]">{v.title}</p>
                          <p className="text-[11px] text-[#7B8492] mt-0.5">{v.desc}</p>
                        </div>
                      </div>
                    ))}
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
