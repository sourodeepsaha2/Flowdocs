"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { UploadDocumentModal } from "@/components/layout/UploadDocumentModal";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { PageLoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const collapsed = useFlowDocsStore((s) => s.sidebarCollapsed);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isBuilder = pathname === "/workflows/builder";

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Sidebar />

      <div
        className={cn(
          "flex min-h-screen flex-col transition-all duration-200",
          collapsed ? "lg:pl-[72px]" : "lg:pl-[252px]"
        )}
      >
        <Topbar />

        <main
          className={cn(
            "flex-1",
            isBuilder ? "p-0 overflow-hidden" : "mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8"
          )}
        >
          {mounted ? children : <PageLoadingSkeleton />}
        </main>
      </div>

      {mounted && (
        <>
          <UploadDocumentModal />
          <ToastContainer />
        </>
      )}
    </div>
  );
}
