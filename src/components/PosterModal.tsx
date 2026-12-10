"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ShieldCheck, CheckCircle2, X } from "lucide-react";

interface PopupSlide {
  id: number;
  badge: string;
  title: string;
  message: string;
  imageUrl?: string | null;
  buttonText?: string;
}

const FALLBACK_SLIDES: PopupSlide[] = [
  {
    id: 1,
    badge: "SECURITY NOTICE",
    title: "Protect Your Account & Earnings",
    message:
      "Never share your password, Account PIN, or OTP with anyone. All account activations and deposits happen exclusively inside WatchPay.",
    buttonText: "Confirm & Next",
  },
];

export function PosterModal() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [slides, setSlides] = useState<PopupSlide[]>(FALLBACK_SLIDES);
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    setMounted(true);
    const dismissed = sessionStorage.getItem("wp_poster_dismissed");
    if (!dismissed) {
      fetch("/api/popups", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (d.success && Array.isArray(d.popups) && d.popups.length > 0) {
            setSlides(d.popups);
          }
          setOpen(true);
        })
        .catch(() => {
          setOpen(true);
        });
    }
  }, []);

  if (!mounted || !open || slides.length === 0) return null;

  const current = slides[slideIdx] || slides[0];
  const isLast = slideIdx >= slides.length - 1;

  function handleNext() {
    if (!isLast) {
      setSlideIdx((i) => i + 1);
    } else {
      sessionStorage.setItem("wp_poster_dismissed", "1");
      setOpen(false);
    }
  }

  function handleClose() {
    sessionStorage.setItem("wp_poster_dismissed", "1");
    setOpen(false);
  }

  return createPortal(
    <div
      id="wpHomePosterOverlay"
      className="fixed inset-0 z-[9990] bg-slate-900/25 flex items-center justify-center p-4"
    >
      <div className="relative w-full max-w-[380px] rounded-3xl bg-white border border-[#ECEFF4] shadow-[0_12px_36px_rgba(9,45,112,0.14)] overflow-hidden">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close notice"
          className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-white/20 text-white hover:bg-white/30 flex items-center justify-center cursor-pointer transition"
        >
          <X className="w-4 h-4" />
        </button>

        {current.imageUrl ? (
          <div className="relative w-full bg-[#F5F6FA]">
            <img
              src={current.imageUrl}
              alt={current.title}
              className="w-full max-h-48 object-cover"
            />
            <div className="px-5 pt-4 pb-2 text-center">
              <span className="inline-block px-3 py-0.5 rounded-full bg-[#EAF3FF] text-[#0875D1] text-[10px] font-bold tracking-wider uppercase mb-1.5">
                {current.badge}
              </span>
              <h3 className="text-lg font-bold text-[#092D70] leading-snug">{current.title}</h3>
            </div>
          </div>
        ) : (
          <div className="p-6 wp-fintech-card text-white text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-white/15 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <span className="inline-block px-3 py-0.5 rounded-full bg-white/15 text-[10px] font-bold tracking-wider uppercase mb-2">
              {current.badge}
            </span>
            <h3 className="text-lg font-bold leading-snug">{current.title}</h3>
          </div>
        )}

        <div className="p-6 space-y-5">
          <p className="text-sm text-[#303B4D] leading-relaxed text-center">{current.message}</p>

          {slides.length > 1 && (
            <div className="flex items-center justify-center gap-1.5">
              {slides.map((s, idx) => (
                <span
                  key={s.id}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === slideIdx ? "w-6 bg-[#0875D1]" : "w-1.5 bg-[#CBD5E1]"
                  }`}
                />
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleNext}
            className="w-full py-3.5 rounded-2xl font-semibold text-white text-sm wp-fintech-card hover:brightness-110 active:scale-[0.98] flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {current.buttonText || (isLast ? "Confirm" : "Confirm & Next")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
