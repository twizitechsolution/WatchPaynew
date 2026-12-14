import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";

export const metadata: Metadata = {
  metadataBase: new URL("https://1xpay.cc"),
  title: "1XPay",
  description: "1XPay Mobile Fintech & Automated Settlement App",
};

export const viewport: Viewport = {
  themeColor: "#0B132B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#E8EDF4] text-[#0F172A] antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
