import React from "react";
import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
        <FileQuestion className="h-7 w-7" />
      </div>
      <h1 className="mt-4 text-xl font-semibold text-[#0F172A]">Page not found</h1>
      <p className="mt-1.5 max-w-md text-sm text-[#64748B]">
        The workspace resource you requested does not exist or may have been moved.
      </p>
      <Link
        href="/dashboard"
        className="mt-5 rounded-control bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#1D4ED8]"
      >
        Back to Overview
      </Link>
    </div>
  );
}
