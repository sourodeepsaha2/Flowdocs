"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { cn } from "@/lib/utils";
import type { ToastVariant } from "@/types";

const ICON_MAP: Record<ToastVariant, React.ReactNode> = {
  success: <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />,
  error: <AlertCircle className="h-4 w-4 text-[#EF4444]" />,
  warning: <TriangleAlert className="h-4 w-4 text-[#F59E0B]" />,
  info: <Info className="h-4 w-4 text-[#2563EB]" />,
};

const BORDER_MAP: Record<ToastVariant, string> = {
  success: "border-l-[#16A34A]",
  error: "border-l-[#EF4444]",
  warning: "border-l-[#F59E0B]",
  info: "border-l-[#2563EB]",
};

export function ToastContainer() {
  const toasts = useFlowDocsStore((s) => s.toasts);
  const removeToast = useFlowDocsStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-full max-w-sm flex-col gap-2.5"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "pointer-events-auto flex items-start gap-3 rounded-card border border-[#E2E8F0] border-l-4 bg-white p-3.5 shadow-dropdown transition-all",
            BORDER_MAP[toast.variant]
          )}
        >
          <div className="mt-0.5 shrink-0">{ICON_MAP[toast.variant]}</div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#0F172A]">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => removeToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-1 text-[#94A3B8] hover:bg-slate-100 hover:text-[#475569]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
