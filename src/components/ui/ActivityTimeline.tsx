"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Code2, FileText, Workflow } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { formatDateTime, formatRelativeTime } from "@/lib/utils";
import type { AuditLogEntry } from "@/types";

interface ActivityTimelineProps {
  entries: AuditLogEntry[];
  compact?: boolean;
  showMetadata?: boolean;
}

export function ActivityTimeline({
  entries,
  compact = false,
  showMetadata = false,
}: ActivityTimelineProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-[#E2E8F0]">
      {entries.map((entry) => {
        const isExpanded = expandedId === entry.id;
        return (
        <li key={entry.id} className="relative flex items-start gap-3.5 pl-0">
          <div className="relative z-10 mt-0.5 shrink-0">
            <UserAvatar name={entry.actorName} initials={entry.actorInitials} size="sm" />
          </div>
          <div
            className={
              compact
                ? "min-w-0 flex-1 pb-1"
                : "min-w-0 flex-1 rounded-card border border-[#E2E8F0] bg-white p-4 shadow-card transition-colors hover:border-[#CBD5E1]"
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-[#0F172A]">{entry.actorName}</span>
                <StatusBadge status={entry.eventType} />
              </div>
              <span
                className="text-xs text-[#64748B] tabular-nums"
                title={formatDateTime(entry.timestamp)}
              >
                {compact ? formatRelativeTime(entry.timestamp) : formatDateTime(entry.timestamp)}
              </span>
            </div>

            <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{entry.description}</p>

            {(entry.documentId || entry.workflowName || showMetadata) && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {entry.documentId && entry.documentName && (
                  <Link
                    href={`/documents/${entry.documentId}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#2563EB] transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {entry.documentName}
                    <span className="text-[#64748B]">({entry.documentId})</span>
                  </Link>
                )}
                {entry.workflowName && (
                  <Link
                    href={entry.workflowId ? `/workflows/builder?id=${entry.workflowId}` : "/workflows"}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#334155] transition-colors hover:bg-slate-100"
                  >
                    <Workflow className="h-3.5 w-3.5 text-[#2563EB]" />
                    {entry.workflowName}
                  </Link>
                )}
                {showMetadata &&
                  entry.metadata &&
                  Object.entries(entry.metadata).map(([k, v]) => (
                    <span
                      key={k}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-[#475569]"
                    >
                      <span className="font-medium text-[#64748B]">{k}:</span> {v}
                    </span>
                  ))}
                {showMetadata && (
                  <div className="ml-auto flex items-center gap-2.5">
                    <span className="text-[11px] font-mono text-[#94A3B8]">
                      {entry.id} · IP {entry.ipAddress}
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569] transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                    >
                      <Code2 className="h-3 w-3" />
                      {isExpanded ? "Hide JSON" : "JSON"}
                    </button>
                  </div>
                )}
              </div>
            )}

            {showMetadata && isExpanded && (
              <pre className="mt-3 overflow-x-auto rounded-lg border border-[#E2E8F0] bg-[#0F172A] p-3 font-mono text-[11px] leading-relaxed text-slate-200">
                {JSON.stringify(
                  {
                    eventId: entry.id,
                    eventType: entry.eventType,
                    timestamp: entry.timestamp,
                    actor: {
                      id: entry.actorId,
                      name: entry.actorName,
                      role: entry.actorRole,
                      ipAddress: entry.ipAddress,
                    },
                    resource: {
                      documentId: entry.documentId ?? null,
                      documentName: entry.documentName ?? null,
                      workflowId: entry.workflowId ?? null,
                      workflowName: entry.workflowName ?? null,
                    },
                    metadata: entry.metadata ?? {},
                  },
                  null,
                  2
                )}
              </pre>
            )}
          </div>
        </li>
        );
      })}
    </ol>
  );
}
