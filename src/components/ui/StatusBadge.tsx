"use client";

import React from "react";
import { cn } from "@/lib/utils";
import type {
  AuditEventType,
  DocumentStatus,
  MemberStatus,
  PriorityLevel,
  RoleType,
  ValidationSeverity,
} from "@/types";

type BadgeTone = "blue" | "green" | "amber" | "red" | "slate" | "indigo";

const TONE_STYLES: Record<BadgeTone, string> = {
  blue: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
  green: "bg-emerald-50 text-[#16A34A] border-emerald-200",
  amber: "bg-amber-50 text-[#B45309] border-amber-200",
  red: "bg-red-50 text-[#DC2626] border-red-200",
  slate: "bg-slate-100 text-[#475569] border-slate-200",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
};

const DOT_STYLES: Record<BadgeTone, string> = {
  blue: "bg-[#2563EB]",
  green: "bg-[#16A34A]",
  amber: "bg-[#F59E0B]",
  red: "bg-[#EF4444]",
  slate: "bg-slate-400",
  indigo: "bg-indigo-500",
};

function resolveTone(value: string): BadgeTone {
  switch (value) {
    case "Approved":
    case "Active":
    case "pass":
    case "Document Approved":
    case "Validation Completed":
    case "Workflow Published":
      return "green";
    case "Pending Approval":
    case "Pending":
    case "warning":
    case "High":
    case "Invited":
    case "Approval Requested":
    case "Changes Requested":
      return "amber";
    case "Rejected":
    case "fail":
    case "Critical":
    case "Document Rejected":
    case "Document Deleted":
      return "red";
    case "Processing":
    case "Medium":
    case "Administrator":
    case "Document Uploaded":
    case "Reviewer Assigned":
    case "Workflow Updated":
      return "blue";
    case "Manager":
    case "Member Invited":
    case "Role Updated":
      return "indigo";
    default:
      return "slate";
  }
}

interface StatusBadgeProps {
  status:
    | DocumentStatus
    | PriorityLevel
    | RoleType
    | MemberStatus
    | ValidationSeverity
    | AuditEventType
    | "Active"
    | "Inactive"
    | "Pending"
    | "Changes Requested"
    | string;
  tone?: BadgeTone;
  showDot?: boolean;
  size?: "sm" | "md";
  className?: string;
}

export function StatusBadge({
  status,
  tone,
  showDot = true,
  size = "sm",
  className,
}: StatusBadgeProps) {
  const resolved = tone ?? resolveTone(status);
  const label =
    status === "pass"
      ? "Passed"
      : status === "warning"
      ? "Warning"
      : status === "fail"
      ? "Failed"
      : status;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap",
        size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-xs",
        TONE_STYLES[resolved],
        className
      )}
    >
      {showDot && <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", DOT_STYLES[resolved])} />}
      {label}
    </span>
  );
}
