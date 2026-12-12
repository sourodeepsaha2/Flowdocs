"use client";

import React from "react";
import Link from "next/link";
import { Download, Eye, FileText, ShieldCheck, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { cn, formatDate, formatFileSize } from "@/lib/utils";
import type { DocumentItem } from "@/types";

interface DocumentCardProps {
  document: DocumentItem;
  selected?: boolean;
  onToggleSelect?: () => void;
  onDownload: () => void;
  onDelete?: () => void;
  dateFormat?: "MMM DD, YYYY" | "YYYY-MM-DD" | "DD/MM/YYYY";
}

export function DocumentCard({
  document: doc,
  selected = false,
  onToggleSelect,
  onDownload,
  onDelete,
  dateFormat = "MMM DD, YYYY",
}: DocumentCardProps) {
  return (
    <div
      className={cn(
        "group flex flex-col justify-between rounded-card border bg-white p-4 shadow-card transition-all duration-200 hover:shadow-card-hover",
        selected ? "border-[#2563EB] ring-2 ring-[#2563EB]/15" : "border-[#E2E8F0] hover:border-[#CBD5E1]"
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {onToggleSelect && (
              <input
                type="checkbox"
                checked={selected}
                onChange={onToggleSelect}
                aria-label={`Select ${doc.name}`}
                className="h-4 w-4 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
              />
            )}
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#EFF6FF] text-[#2563EB]">
              <FileText className="h-5 w-5" />
            </div>
          </div>
          <StatusBadge status={doc.status} />
        </div>

        <Link href={`/documents/${doc.id}`} className="mt-3.5 block">
          <h3 className="truncate text-sm font-semibold text-[#0F172A] transition-colors group-hover:text-[#2563EB]">
            {doc.name}
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {doc.id} · {doc.type}
          </p>
        </Link>

        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#64748B]">{doc.summary}</p>

        <div className="mt-3.5 flex items-center justify-between rounded-lg bg-[#F8FAFC] px-3 py-2 text-xs">
          <span className="flex items-center gap-1.5 font-medium text-[#334155]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB]" />
            Validation {doc.validationScore}%
          </span>
          <span className="text-[#64748B] tabular-nums">{formatFileSize(doc.fileSizeBytes)}</span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3">
        <div className="flex items-center gap-2 min-w-0">
          <UserAvatar name={doc.ownerName} size="xs" />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-[#0F172A]">{doc.ownerName}</p>
            <p className="text-[11px] text-[#64748B]">{formatDate(doc.createdAt, dateFormat)}</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Link
            href={`/documents/${doc.id}`}
            title="Inspect document"
            className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-[#EFF6FF] hover:text-[#2563EB]"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={onDownload}
            title="Download file"
            className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <Download className="h-4 w-4" />
          </button>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              title="Delete document"
              className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-red-50 hover:text-[#EF4444]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
