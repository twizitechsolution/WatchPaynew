"use client";

import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Search, X, Check } from "lucide-react";
import { INDIAN_BANKS, IndianBankItem } from "@/lib/indianBanks";

export function BankSelectorModal({
  open,
  selectedBankName,
  onSelect,
  onClose,
}: {
  open: boolean;
  selectedBankName: string;
  onSelect: (bank: IndianBankItem) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return INDIAN_BANKS;
    return INDIAN_BANKS.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.shortName.toLowerCase().includes(q) ||
        b.ifscPrefix.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[9997] bg-slate-900/20 flex items-center justify-center p-4">
      <div className="w-full max-w-[390px] rounded-3xl bg-white border border-[#ECEFF4] shadow-[0_12px_36px_rgba(9,45,112,0.16)] overflow-hidden flex flex-col max-h-[82vh]">
        <div className="px-5 py-4 wp-fintech-card text-white flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-base font-bold">Select Bank</h3>
            <p className="text-[11px] text-white/80">Choose from Indian banks</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bank selector"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 border-b border-[#ECEFF4] shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-[#7B8492] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search bank name or IFSC..."
              autoFocus
              className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-[#F5F6FA] border border-[#ECEFF4] text-sm text-[#303B4D] placeholder-[#7B8492] focus:outline-none focus:bg-white focus:border-[#0875D1]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#ECEFF4]">
          {filtered.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <p className="text-xs text-[#7B8492]">No matching bank found.</p>
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    onSelect({
                      name: query.trim(),
                      shortName: query.trim(),
                      ifscPrefix: "",
                      logo: "/assets/img/banks/default-bank.svg",
                    });
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl wp-fintech-card text-white text-xs font-semibold cursor-pointer"
                >
                  Use &ldquo;{query.trim()}&rdquo;
                </button>
              )}
            </div>
          ) : (
            filtered.map((bank) => {
              const isSelected = selectedBankName.toLowerCase() === bank.name.toLowerCase();
              return (
                <button
                  key={bank.name}
                  type="button"
                  onClick={() => {
                    onSelect(bank);
                    onClose();
                  }}
                  className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                    isSelected ? "bg-[#EAF3FF]/70" : "hover:bg-[#F5F6FA]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={bank.logo}
                      alt={bank.name}
                      className="w-9 h-9 rounded-xl bg-white p-1 object-contain border border-[#ECEFF4] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#303B4D] truncate">{bank.name}</p>
                      <p className="text-[10px] text-[#7B8492] font-mono">
                        IFSC: {bank.ifscPrefix}••••
                      </p>
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-[#0875D1] shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
