"use client";

import React from "react";
import { cn, getInitials } from "@/lib/utils";

interface UserAvatarProps {
  name: string;
  initials?: string;
  color?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-7 w-7 text-[11px]",
  md: "h-8 w-8 text-xs",
  lg: "h-10 w-10 text-sm",
};

const PALETTE = ["#2563EB", "#0F172A", "#1D4ED8", "#0284C7", "#3B82F6", "#4F46E5", "#0369A1"];

function hashColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export function UserAvatar({ name, initials, color, size = "md", className }: UserAvatarProps) {
  const displayInitials = initials || getInitials(name);
  const bg = color || hashColor(name);

  return (
    <span
      style={{ backgroundColor: bg }}
      title={name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white select-none",
        SIZE_MAP[size],
        className
      )}
    >
      {displayInitials}
    </span>
  );
}
