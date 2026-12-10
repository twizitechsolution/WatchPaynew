"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";

export interface CustomSelectOption {
  value: string;
  label: string;
}

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = "Select an option",
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`w-full h-11 px-3.5 rounded-xl bg-white border text-left text-sm flex items-center justify-between gap-2 transition cursor-pointer ${
          open
            ? "border-[#0875D1] ring-2 ring-[#0875D1]/15"
            : "border-[#ECEFF4] hover:border-[#CBD5E1]"
        }`}
      >
        <span className={selected ? "font-semibold text-[#303B4D] truncate" : "text-[#7B8492]"}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#7B8492] shrink-0 transition-transform duration-150 ${
            open ? "rotate-180 text-[#0875D1]" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute z-40 mt-1.5 w-full rounded-2xl bg-white border border-[#ECEFF4] shadow-[0_12px_30px_rgba(9,45,112,0.12)] py-1.5 overflow-hidden">
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between transition cursor-pointer ${
                  active
                    ? "bg-[#EAF3FF] text-[#092D70] font-bold"
                    : "text-[#303B4D] font-medium hover:bg-[#F5F6FA]"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {active && <Check className="w-3.5 h-3.5 text-[#0875D1] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
