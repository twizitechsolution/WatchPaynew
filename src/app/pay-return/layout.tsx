import React from "react";
import Script from "next/script";

export const dynamic = "force-dynamic";

export default function PayReturnLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Script id="watchpay-iframe-breakout" strategy="beforeInteractive">
        {`if (window.top && window.top !== window.self) {
          try { window.top.location.replace(window.location.href); }
          catch (e) { try { window.top.location.href = window.location.href; } catch (_e) {} }
        }`}
      </Script>
      {children}
    </>
  );
}
