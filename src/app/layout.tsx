import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FlowDocs — Enterprise Document Orchestration Platform",
  description:
    "Intelligent document orchestration, automated validation, visual workflow creation, approvals, and enterprise audit tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased bg-[#F8FAFC] text-[#0F172A]">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
