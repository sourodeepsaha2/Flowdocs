"use client";

import React from "react";
import { cn } from "@/lib/utils";

export function LoadingSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-slate-200/75",
        className
      )}
    />
  );
}

export function PageLoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <LoadingSkeleton className="h-7 w-56" />
          <LoadingSkeleton className="h-4 w-80" />
        </div>
        <LoadingSkeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <LoadingSkeleton key={n} className="h-32 w-full rounded-card" />
        ))}
      </div>
      <LoadingSkeleton className="h-80 w-full rounded-card" />
    </div>
  );
}
