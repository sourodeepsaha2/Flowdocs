"use client";

import React from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  change: string;
  comparison?: string;
  trend?: "up" | "down" | "neutral";
  /** If true, a downward trend is visually positive (e.g. lower rejection rate or faster turnaround). */
  invertTrendColor?: boolean;
  icon: React.ReactNode;
  iconBgClassName?: string;
  className?: string;
}

export function StatCard({
  title,
  value,
  change,
  comparison = "vs. previous month",
  trend = "up",
  invertTrendColor = false,
  icon,
  iconBgClassName,
  className,
}: StatCardProps) {
  const isPositive =
    trend === "neutral" ? null : invertTrendColor ? trend === "down" : trend === "up";

  return (
    <div
      className={cn(
        "group relative rounded-card border border-[#E2E8F0] bg-white p-5 shadow-card transition-all duration-200 hover:border-[#CBD5E1] hover:shadow-card-hover",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[13px] font-medium text-[#64748B]">{title}</p>
          <p className="text-[26px] font-semibold tracking-tight text-[#0F172A] tabular-nums">
            {typeof value === "number" ? value.toLocaleString() : value}
          </p>
        </div>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] text-[#2563EB] transition-colors group-hover:bg-[#DBEAFE]",
            iconBgClassName
          )}
        >
          {icon}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs">
        <span
          className={cn(
            "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold tabular-nums",
            isPositive === true && "bg-emerald-50 text-[#16A34A]",
            isPositive === false && "bg-red-50 text-[#EF4444]",
            isPositive === null && "bg-slate-100 text-[#64748B]"
          )}
        >
          {trend === "up" && <ArrowUpRight className="h-3.5 w-3.5" />}
          {trend === "down" && <ArrowDownRight className="h-3.5 w-3.5" />}
          {change}
        </span>
        <span className="text-[#64748B] truncate">{comparison}</span>
      </div>
    </div>
  );
}
