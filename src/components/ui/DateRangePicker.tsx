"use client";

import React, { useEffect, useRef, useState } from "react";
import { Calendar, Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DateRangePreset } from "@/types";

const PRESETS: { value: DateRangePreset; label: string; subtitle: string }[] = [
  { value: "7d", label: "Last 7 days", subtitle: "Dec 6 – Dec 12, 2026" },
  { value: "30d", label: "Last 30 days", subtitle: "Nov 13 – Dec 12, 2026" },
  { value: "90d", label: "Last 90 days", subtitle: "Sep 14 – Dec 12, 2026" },
  { value: "12m", label: "Last 12 months", subtitle: "Jan 1 – Dec 12, 2026" },
];

interface DateRangePickerProps {
  value: DateRangePreset;
  onChange: (value: DateRangePreset) => void;
  className?: string;
}

export function DateRangePicker({ value, onChange, className }: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const current = PRESETS.find((p) => p.value === value) ?? PRESETS[1];

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-9 items-center gap-2 rounded-control border border-[#E2E8F0] bg-white px-3 text-sm font-medium text-[#0F172A] shadow-sm transition-colors hover:bg-slate-50"
      >
        <Calendar className="h-4 w-4 text-[#2563EB]" />
        <span>{current.label}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 text-[#64748B] transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-1.5 w-60 rounded-card border border-[#E2E8F0] bg-white p-1.5 shadow-dropdown">
          {PRESETS.map((preset) => {
            const active = preset.value === value;
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => {
                  onChange(preset.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors",
                  active ? "bg-[#EFF6FF] text-[#1D4ED8]" : "text-[#0F172A] hover:bg-slate-50"
                )}
              >
                <div>
                  <p className="text-sm font-medium">{preset.label}</p>
                  <p className="text-xs text-[#64748B]">{preset.subtitle}</p>
                </div>
                {active && <Check className="h-4 w-4 text-[#2563EB]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
