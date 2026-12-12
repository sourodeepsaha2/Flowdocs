"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FilterOption {
  label: string;
  value: string;
  count?: number;
}

interface FilterDropdownProps {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  icon?: React.ReactNode;
  className?: string;
}

export function FilterDropdown({
  label,
  value,
  options,
  onChange,
  icon,
  className,
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const selected = options.find((o) => o.value === value);
  const isActive = value !== "all" && value !== "";

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-control border px-3 text-sm font-medium transition-colors",
          isActive
            ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]"
            : "border-[#E2E8F0] bg-white text-[#334155] hover:bg-slate-50"
        )}
      >
        {icon && <span className="text-[#64748B]">{icon}</span>}
        <span className="text-[#64748B] font-normal">{label}:</span>
        <span className="truncate max-w-[130px]">{selected?.label ?? "All"}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 text-[#64748B] transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute left-0 z-40 mt-1.5 min-w-[200px] rounded-card border border-[#E2E8F0] bg-white p-1.5 shadow-dropdown">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                  isSelected
                    ? "bg-[#EFF6FF] font-medium text-[#1D4ED8]"
                    : "text-[#334155] hover:bg-slate-50"
                )}
              >
                <span className="truncate">{opt.label}</span>
                <span className="flex items-center gap-1.5">
                  {opt.count !== undefined && (
                    <span className="text-xs text-[#94A3B8] tabular-nums">{opt.count}</span>
                  )}
                  {isSelected && <Check className="h-3.5 w-3.5 text-[#2563EB]" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
