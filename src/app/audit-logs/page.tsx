"use client";

import React, { useMemo, useState } from "react";
import { Calendar, Download, Filter, Lock, ScrollText, User } from "lucide-react";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { FilterDropdown } from "@/components/ui/FilterDropdown";
import { ActivityTimeline } from "@/components/ui/ActivityTimeline";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn, exportToCsv, formatDateTime } from "@/lib/utils";
import type { AuditEventType } from "@/types";

type AuditCategory = "all" | "approvals" | "documents" | "workflows" | "governance";

const CATEGORY_EVENTS: Record<Exclude<AuditCategory, "all">, AuditEventType[]> = {
  approvals: ["Approval Requested", "Reviewer Assigned", "Document Approved", "Document Rejected", "Changes Requested"],
  documents: ["Document Uploaded", "Validation Completed", "Comment Added", "Document Deleted"],
  workflows: ["Workflow Published", "Workflow Updated"],
  governance: ["Member Invited", "Role Updated", "Settings Updated"],
};

const EVENT_TYPES: AuditEventType[] = [
  "Document Uploaded",
  "Validation Completed",
  "Approval Requested",
  "Reviewer Assigned",
  "Document Approved",
  "Document Rejected",
  "Changes Requested",
  "Comment Added",
  "Workflow Published",
  "Workflow Updated",
  "Member Invited",
  "Role Updated",
  "Settings Updated",
  "Document Deleted",
];

type AuditDateFilter = "all" | "today" | "7d" | "30d";

export default function AuditLogsPage() {
  const auditLogs = useFlowDocsStore((s) => s.auditLogs);
  const addToast = useFlowDocsStore((s) => s.addToast);

  const [search, setSearch] = useState("");
  const [actorFilter, setActorFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<AuditDateFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<AuditCategory>("all");

  const actors = useMemo(
    () => Array.from(new Set(auditLogs.map((l) => l.actorName))).sort(),
    [auditLogs]
  );

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const refNow = new Date("2026-12-12T23:59:59+05:30").getTime();

    return auditLogs.filter((entry) => {
      if (categoryFilter !== "all" && !CATEGORY_EVENTS[categoryFilter].includes(entry.eventType)) {
        return false;
      }
      if (actorFilter !== "all" && entry.actorName !== actorFilter) return false;
      if (actionFilter !== "all" && entry.eventType !== actionFilter) return false;

      if (dateFilter !== "all") {
        const ts = new Date(entry.timestamp).getTime();
        const ageDays = Math.abs(refNow - ts) / (1000 * 60 * 60 * 24);
        if (dateFilter === "today" && ageDays > 1.2) return false;
        if (dateFilter === "7d" && ageDays > 7) return false;
        if (dateFilter === "30d" && ageDays > 30) return false;
      }

      if (!q) return true;
      return (
        entry.description.toLowerCase().includes(q) ||
        entry.actorName.toLowerCase().includes(q) ||
        entry.eventType.toLowerCase().includes(q) ||
        (entry.documentName?.toLowerCase().includes(q) ?? false) ||
        (entry.documentId?.toLowerCase().includes(q) ?? false) ||
        (entry.workflowName?.toLowerCase().includes(q) ?? false) ||
        entry.id.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, search, actorFilter, actionFilter, dateFilter, categoryFilter]);

  const handleExportCsv = () => {
    exportToCsv(
      "flowdocs-audit-trail.csv",
      ["Audit ID", "Timestamp", "Event Type", "Actor", "Role", "Document", "Workflow", "Description", "IP"],
      filteredLogs.map((l) => [
        l.id,
        formatDateTime(l.timestamp),
        l.eventType,
        l.actorName,
        l.actorRole,
        l.documentName ? `${l.documentName} (${l.documentId})` : "",
        l.workflowName ?? "",
        l.description,
        l.ipAddress,
      ])
    );
    addToast("Audit log exported", `Exported ${filteredLogs.length} immutable events to CSV.`, "success");
  };

  const hasFilters =
    search !== "" ||
    actorFilter !== "all" ||
    actionFilter !== "all" ||
    dateFilter !== "all" ||
    categoryFilter !== "all";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        subtitle="Chronological, append-only compliance ledger tracking all document, workflow, and team events."
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#1D4ED8]">
            <Lock className="h-3 w-3" />
            Append-Only Ledger · {auditLogs.length} events
          </span>
        }
        actions={
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-9 items-center gap-2 rounded-control border border-[#E2E8F0] bg-white px-3.5 text-sm font-medium text-[#0F172A] shadow-sm transition-colors hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-[#2563EB]" />
            Export CSV
          </button>
        }
      />

      {/* Filters Toolbar */}
      <div className="space-y-3 rounded-card border border-[#E2E8F0] bg-white p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: "All Events" },
              { id: "approvals", label: "Approvals" },
              { id: "documents", label: "Documents" },
              { id: "workflows", label: "Workflows" },
              { id: "governance", label: "Governance" },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                categoryFilter === cat.id
                  ? "bg-[#2563EB] text-white shadow-sm"
                  : "bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] hover:bg-slate-100 hover:text-[#0F172A]"
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search events, document IDs, users, or descriptions..."
          className="w-full sm:w-80"
        />

        <FilterDropdown
          label="Action"
          value={actionFilter}
          icon={<Filter className="h-3.5 w-3.5" />}
          onChange={setActionFilter}
          options={[
            { label: "All Events", value: "all", count: auditLogs.length },
            ...EVENT_TYPES.map((type) => ({
              label: type,
              value: type,
              count: auditLogs.filter((l) => l.eventType === type).length,
            })).filter((o) => o.count > 0),
          ]}
        />

        <FilterDropdown
          label="User"
          value={actorFilter}
          icon={<User className="h-3.5 w-3.5" />}
          onChange={setActorFilter}
          options={[
            { label: "All Users", value: "all" },
            ...actors.map((a) => ({
              label: a,
              value: a,
              count: auditLogs.filter((l) => l.actorName === a).length,
            })),
          ]}
        />

        <FilterDropdown
          label="Date"
          value={dateFilter}
          icon={<Calendar className="h-3.5 w-3.5" />}
          onChange={(v) => setDateFilter(v as AuditDateFilter)}
          options={[
            { label: "All time", value: "all" },
            { label: "Today", value: "today" },
            { label: "Last 7 days", value: "7d" },
            { label: "Last 30 days", value: "30d" },
          ]}
        />

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setActorFilter("all");
              setActionFilter("all");
              setDateFilter("all");
              setCategoryFilter("all");
            }}
            className="px-2 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
          >
            Reset filters
          </button>
        )}
        </div>
      </div>

      {/* Timeline Content */}
      {filteredLogs.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="h-6 w-6" />}
          title="No matching audit events"
          description="No audit entries match your current filter selection. Try broadening the date range or clearing filters."
        />
      ) : (
        <ActivityTimeline entries={filteredLogs} showMetadata />
      )}
    </div>
  );
}
